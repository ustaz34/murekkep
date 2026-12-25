#!/usr/bin/env node
// Hurufat önizleyicisi: defter.txt ile daktilo.txt dosyalarını okur, denetler ve örnek
// sayfaları PNG olarak basar. Dış kütüphane gerekmez.
//
//   node veri/hurufat/onizle.mjs [dizin]              örnek sayfalar (olağan dizin: ornek/)
//   node veri/hurufat/onizle.mjs --yaz "metin" a.png  denemek istediğin metin, iki yazıyla

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- karakter kümesi

// Windows-1254'ün 128–159 arasındaki işaretlerinden kullandıklarımız ve Latin-1'den ayrılan
// altı Türkçe harf. Geri kalan bütün kodlar Unicode ile aynıdır.
const WINDOWS_1254 = new Map([
  ['…', 133], ['‘', 145], ['’', 146], ['“', 147], ['”', 148], ['•', 149], ['–', 150], ['—', 151],
  ['Ğ', 208], ['İ', 221], ['Ş', 222], ['ğ', 240], ['ı', 253], ['ş', 254],
]);

export function koda(harf) {
  const kod = WINDOWS_1254.get(harf) ?? harf.codePointAt(0);
  if (kod > 255) throw new Error(`hurufatta olmayan harf: ${harf}`);
  return kod;
}
export const kodlara = (metin) => (typeof metin === 'string' ? [...metin].map(koda) : metin);

// Her yazıda bulunması gereken kodlar.
const GEREKLİ = [
  ...Array.from({ length: 126 }, (_, i) => i + 1).filter((k) => k !== 10 && k !== 13),
  ...kodlara('…‘’“”•–—§«°·»½×÷ÂÇĞÎİÖŞÛÜâçğıîöşûü'),
];

// ---------------------------------------------------------------- hurufat dosyası

export function hurufatOku(yol) {
  const hurufat = { harfler: new Map() };
  let harf = null;
  readFileSync(yol, 'utf8').split(/\r?\n/).forEach((ham, no) => {
    const satır = ham.trimEnd();
    const hata = (ileti) => new Error(`${yol}:${no + 1}: ${ileti}`);
    if (satır === '' || satır.startsWith(';')) return;
    if (/^[.#]+$/.test(satır)) {
      if (!harf) throw hata('"harf" satırından önce resim var');
      harf.satırlar.push(satır);
      return;
    }
    const [sözcük, ...gerisi] = satır.split(/ +/);
    if (sözcük === 'harf') {
      const [kod, ad, ilerleme, sol = '0'] = gerisi;
      harf = { kod: Number(kod), ad, ilerleme: Number(ilerleme), sol: Number(sol), satırlar: [] };
      if (![harf.kod, harf.ilerleme, harf.sol].every(Number.isInteger)) throw hata('sayı bekleniyordu');
      if (hurufat.harfler.has(harf.kod)) throw hata(`${kod} kodu ikinci kez çiziliyor`);
      hurufat.harfler.set(harf.kod, harf);
    } else if (!harf) {
      hurufat[sözcük] = /^\d+$/.test(gerisi[0]) ? Number(gerisi[0]) : gerisi.join(' ');
    } else {
      throw hata(`anlaşılmadı: ${satır}`);
    }
  });
  return hurufat;
}

function harfiBul(hurufat, kod) {
  const h = hurufat.harfler.get(kod);
  if (!h) throw new Error(`${hurufat.ad} yazısında ${kod} kodlu harf yok`);
  return h;
}

// Bir yazının kurallara uymayan yanlarını listeler (liste boşsa yazı sağlamdır).
export function denetle(hurufat) {
  const sorunlar = GEREKLİ.filter((k) => !hurufat.harfler.has(k)).map((k) => `${k} kodu eksik`);
  for (const h of hurufat.harfler.values()) {
    const kim = `${h.kod} (${h.ad})`;
    if (h.satırlar.length !== hurufat.yükseklik) sorunlar.push(`${kim}: ${h.satırlar.length} satır`);
    const ilk = h.sol + Math.min(...h.satırlar.map((s) => s.indexOf('#')).filter((x) => x >= 0));
    const son = h.sol + Math.max(...h.satırlar.map((s) => s.lastIndexOf('#')));
    if (ilk < 0 || son >= h.ilerleme) sorunlar.push(`${kim}: gözesinden taşıyor`);
    else if (harfMi(h.kod) && son === h.ilerleme - 1) sorunlar.push(`${kim}: sağındaki harfe yapışıyor`);
    if (hurufat.sabit && h.ilerleme !== hurufat.sabit) sorunlar.push(`${kim}: eni ${h.ilerleme}`);
  }
  if (new Set(kodlara('0123456789').map((k) => hurufat.harfler.get(k)?.ilerleme)).size > 1) sorunlar.push('rakamların eni farklı');
  return sorunlar;
}

// ---------------------------------------------------------------- bir bitlik sayfa

export class Sayfa {
  constructor(en, boy) {
    this.en = en;
    this.boy = boy;
    this.noktalar = new Uint8Array(en * boy);
  }

  koy(x, y, mürekkep = 1) {
    if (x >= 0 && y >= 0 && x < this.en && y < this.boy) this.noktalar[y * this.en + x] = mürekkep;
  }

  al(x, y) {
    return x >= 0 && y >= 0 && x < this.en && y < this.boy ? this.noktalar[y * this.en + x] : 0;
  }

  kutu(x, y, en, boy, mürekkep = 1) {
    for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) this.koy(x + i, y + j, mürekkep);
  }

  yapıştır(resim, x, y) {
    for (let j = 0; j < resim.boy; j++) {
      for (let i = 0; i < resim.en; i++) if (resim.al(i, j)) this.koy(x + i, y + j);
    }
  }

  // Bir harf basar, kalemin yeni yerini döndürür. (x, y) harf gözesinin sol üst köşesidir.
  // Kalın yazı bir nokta sağa bulaştırarak, eğik yazı satırları kademe kademe kaydırarak elde edilir.
  harf(hurufat, kod, x, y, { kalın = false, eğik = false, mürekkep = 1 } = {}) {
    const h = harfiBul(hurufat, kod);
    h.satırlar.forEach((satır, j) => {
      const kayma = eğik ? (j < 5) + (j < 9) + (j < 12) - 1 : 0;
      for (let i = 0; i < satır.length; i++) {
        if (satır[i] !== '#') continue;
        this.koy(x + h.sol + kayma + i, y + j, mürekkep);
        if (kalın) this.koy(x + h.sol + kayma + i + 1, y + j, mürekkep);
      }
    });
    return x + h.ilerleme + (kalın ? 1 : 0);
  }

  yaz(hurufat, metin, x, y, { aralık = 0, ...ayar } = {}) {
    for (const kod of kodlara(metin)) x = this.harf(hurufat, kod, x, y, ayar) + aralık;
    return x;
  }

  ortala(hurufat, metin, y, { orta = this.en / 2, ...ayar } = {}) {
    const en = ölç(hurufat, metin, ayar) - (ayar.aralık ?? 0);
    return this.yaz(hurufat, metin, Math.round(orta - en / 2), y, ayar);
  }

  // Scale2x (EPX): iki kat büyütürken köşegenleri yumuşatır.
  ikiKat() {
    const s = new Sayfa(this.en * 2, this.boy * 2);
    for (let y = 0; y < this.boy; y++) {
      for (let x = 0; x < this.en; x++) {
        const orta = this.al(x, y);
        const üst = this.al(x, y - 1), alt = this.al(x, y + 1);
        const sol = this.al(x - 1, y), sağ = this.al(x + 1, y);
        const yumuşat = üst !== alt && sol !== sağ;
        s.koy(2 * x, 2 * y, yumuşat && sol === üst ? üst : orta);
        s.koy(2 * x + 1, 2 * y, yumuşat && sağ === üst ? üst : orta);
        s.koy(2 * x, 2 * y + 1, yumuşat && sol === alt ? alt : orta);
        s.koy(2 * x + 1, 2 * y + 1, yumuşat && sağ === alt ? alt : orta);
      }
    }
    return s;
  }

  png(yol, ölçek = 1) {
    writeFileSync(yol, pngYap(this, ölçek));
  }
}

export function ölç(hurufat, metin, { aralık = 0, kalın = false } = {}) {
  return kodlara(metin).reduce((en, kod) => en + harfiBul(hurufat, kod).ilerleme + aralık + (kalın ? 1 : 0), 0);
}

// Metni 2, 4… kat büyütülmüş küçük bir sayfa olarak verir.
export function büyük(hurufat, metin, kat, ayar = {}) {
  let s = new Sayfa(ölç(hurufat, metin, ayar), hurufat.yükseklik);
  s.yaz(hurufat, metin, 0, 0, ayar);
  for (; kat > 1; kat /= 2) s = s.ikiKat();
  return s;
}

// ---------------------------------------------------------------- PNG

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

function parça(tur, veri) {
  const p = Buffer.alloc(veri.length + 12);
  p.writeUInt32BE(veri.length, 0);
  p.write(tur, 4, 'latin1');
  veri.copy(p, 8);
  let c = 0xFFFFFFFF;
  for (let i = 4; i < veri.length + 8; i++) c = CRC[(c ^ p[i]) & 255] ^ (c >>> 8);
  p.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, veri.length + 8);
  return p;
}

// Paletinde iki renk (kâğıt ve mürekkep) olan 1 bitlik PNG.
function pngYap(sayfa, ölçek) {
  const en = sayfa.en * ölçek, boy = sayfa.boy * ölçek;
  const enine = 1 + ((en + 7) >> 3); // her satırın başında bir süzgeç baytı (0) vardır
  const ham = Buffer.alloc(enine * boy);
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      if (sayfa.al(Math.floor(x / ölçek), Math.floor(y / ölçek))) ham[y * enine + 1 + (x >> 3)] |= 128 >> (x & 7);
    }
  }
  const başlık = Buffer.alloc(13);
  başlık.writeUInt32BE(en, 0);
  başlık.writeUInt32BE(boy, 4);
  başlık.set([1, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    parça('IHDR', başlık),
    parça('PLTE', Buffer.from([0xFB, 0xF8, 0xF0, 0x16, 0x14, 0x12])),
    parça('IDAT', deflateSync(ham, { level: 9 })),
    parça('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- dizgi

const ÜNLÜ = new Set(kodlara('aeıioöuüâîûAEIİOÖUÜÂÎÛ'));
const harfMi = (kod) => /[a-z]/i.test(String.fromCharCode(kod)) || (kod >= 192 && kod !== 215 && kod !== 247);

// Sözcüğün satır sonunda bölünebileceği yerler. Türkçede her hecede tek ünlü vardır ve hece,
// ünlüden hemen önceki ünsüzle başlar. Satırın iki ucunda da tek harf bırakılmaz.
export function heceYerleri(kodlar) {
  const yerler = [];
  let harf = 0, ünlüVar = false; // sözcüğün buraya kadarki kısmında
  kodlar.forEach((kod, i) => {
    if (!harfMi(kod)) { harf = 0; ünlüVar = false; return; }
    const ünlü = ÜNLÜ.has(kod);
    if (ünlüVar && harf > 1 && harfMi(kodlar[i + 1]) && ÜNLÜ.has(kodlar[ünlü ? i - 1 : i + 1])) yerler.push(i);
    harf++;
    ünlüVar ||= ünlü;
  });
  return yerler;
}

// İki yana yaslı, heceleyen paragraf; altında kalan y'yi döndürür. Metindeki "*" eğik, "_" kalın
// yazıyı açıp kapar. İlk `kaç` satır `içerlek` kadar içeriden başlar (büyük ilk harfe yer açar).
export function paragraf(sayfa, hurufat, metin, x, y, en, { girinti = 0, içerlek = 0, kaç = 0, yasla = true } = {}) {
  const boşluk = hurufat.harfler.get(32).ilerleme;
  const genişlik = (sözcük) => sözcük.reduce((t, h) => t + h.en, 0);
  let sözcükler = [[]];
  let kalın = false, eğik = false;
  for (const m of metin) {
    if (m === '*') eğik = !eğik;
    else if (m === '_') kalın = !kalın;
    else if (m === ' ') sözcükler.push([]);
    else {
      const kod = koda(m);
      sözcükler.at(-1).push({ kod, kalın, eğik, en: harfiBul(hurufat, kod).ilerleme + (kalın ? 1 : 0) });
    }
  }
  sözcükler = sözcükler.filter((sözcük) => sözcük.length); // art arda boşluklar birdir
  for (let no = 0; sözcükler.length; no++) {
    const bas = x + (no === 0 ? girinti : 0) + (no < kaç ? içerlek : 0);
    const satır = [];
    let kalan = x + en - bas;
    while (sözcükler.length) {
      const sözcük = sözcükler[0], ara = satır.length ? boşluk : 0;
      if (ara + genişlik(sözcük) <= kalan) {
        kalan -= ara + genişlik(sözcük);
        satır.push(sözcükler.shift());
        continue;
      }
      const tire = { ...sözcük[0], kod: 45, en: hurufat.harfler.get(45).ilerleme + (sözcük[0].kalın ? 1 : 0) };
      const yer = heceYerleri(sözcük.map((h) => h.kod)).findLast((i) => ara + genişlik(sözcük.slice(0, i)) + tire.en <= kalan);
      if (yer) {
        satır.push([...sözcük.slice(0, yer), tire]);
        kalan -= ara + genişlik(satır.at(-1));
        sözcükler[0] = sözcük.slice(yer);
      } else if (!satır.length) satır.push(sözcükler.shift());
      break;
    }
    const ek = yasla && sözcükler.length ? kalan : 0, araSayısı = Math.max(1, satır.length - 1);
    let k = bas;
    satır.forEach((sözcük, i) => {
      for (const h of sözcük) k = sayfa.harf(hurufat, h.kod, k, y, h);
      k += boşluk + Math.floor((ek * (i + 1)) / araSayısı) - Math.floor((ek * i) / araSayısı);
    });
    y += hurufat.yükseklik;
  }
  return y;
}

// Süslü çizgi: sol uç, `kaç` orta parça, sağ uç.
const süs = (kaç) => [28, ...Array(kaç).fill(29), 30];

// ---------------------------------------------------------------- örnek sayfalar

const EN = 360, BOY = 512; // Mürekkep'in ekranı

function yapıştırOrtala(sayfa, resim, y, orta = sayfa.en / 2) {
  sayfa.yapıştır(resim, Math.round(orta - resim.en / 2), y);
}

function defterSayfası(defter) {
  const s = new Sayfa(EN, BOY);
  s.ortala(defter, 'MÜREKKEP HURUFATI', 8, { aralık: 2 });
  s.kutu(24, 27, 312, 2);
  s.kutu(24, 30, 312, 1);
  yapıştırOrtala(s, büyük(defter, 'Defter', 4), 34);
  s.ortala(defter, 'on altı noktalık kitap yazısı', 98, { eğik: true });
  s.ortala(defter, süs(9), 118);
  s.ortala(defter, 'abcçdefgğhıijklmn', 144, { aralık: 5 });
  s.ortala(defter, 'oöpqrsştuüvwxyzâîû', 162, { aralık: 5 });
  s.ortala(defter, 'ABCÇDEFGĞHIİJKLMNOÖ', 184, { aralık: 4 });
  s.ortala(defter, 'PQRSŞTUÜVWXYZÂÎÛ', 204, { aralık: 4 });
  yapıştırOrtala(s, büyük(defter, '1234567890', 2), 224);
  s.ortala(defter, '.,:;!?…‘’“”«»\'"()[]{}-–—/\\|_~^`', 262, { aralık: 3 });
  s.ortala(defter, '&@#$%§°½·•*+×÷=<>', 280, { aralık: 6 });
  s.ortala(defter, [9, 17, 11, 12, 18, 19, 20, 21, 26, 27, 22, 23, 24, 25], 303, { aralık: 6 });
  s.ortala(defter, [1, 2, 3, 4, 5, 6, 7, 8, 14, 15, 16, 31], 324, { aralık: 7 });
  s.kutu(24, 347, 312, 1);
  ['Pijamalı hasta yağız', 'şoföre çabucak', 'güvendi.'].forEach((m, i) => yapıştırOrtala(s, büyük(defter, m, 2), 352 + i * 32));
  s.kutu(24, 456, 312, 1);
  const biçimler = [['düz', {}], ['eğik', { eğik: true }], ['kalın', { kalın: true }], ['kalın eğik', { kalın: true, eğik: true }], ['ARALIKLI', { aralık: 2 }]];
  let x = biçimler.reduce((kalan, [m, ayar]) => kalan - ölç(defter, m, ayar), EN - 15 * 4) >> 1;
  for (const [m, ayar] of biçimler) x = s.yaz(defter, m, x, 464, ayar) + 15;
  s.ortala(defter, süs(1), 488);
  return s;
}

// Ömer Seyfettin (1884–1920), "Kaşağı". Kaynak: https://tr.wikisource.org/wiki/Kaşağı
const KAŞAĞI = [
  'HIRIN avlusunda oynarken aşağıda, gümüş söğütler altında görünmeyen derenin hazin şırıltısını işitirdik. Evimiz iç çitin büyük kestane ağaçları arkasında kaybolmuş gibiydi. Annem, İstanbul’a gittiği için benden bir yaş küçük olan kardeşim Hasan’la artık Dadaruh’un yanından hiç ayrılmıyorduk. Bu, babamın seyisi, ihtiyar bir adamdı. Sabahleyin erkenden ahıra koşuyorduk. En sevdiğimiz şey atlardı. Dadaruh’la beraber onları suya götürmek, çıplak sırtlarına binmek, ne doyulmaz bir zevkti. Hasan korkar, yalnız binemezdi. Dadaruh onu kendi önüne alırdı. Torbalara arpa koymak, yemliklere ot doldurmak, gübreleri kaldırmak eğlenceli bir oyundan ziyade, bizim hoşumuza gidiyordu. Hele _tımar…_ Bu en zevkli şeydi. Dadaruh eline kaşağıyı alıp işe başladı mı, *tıpkı… tık… tık… tık… tıpkı bir saat gibi…* yerimde duramaz:',
  '— Ben de yapacağım! diye tuttururdum.',
  'O vakit Dadaruh, beni Tosun’un sırtına koyar, elime kaşağıyı verir,',
  '— Hadi yap! derdi.',
];

function metinSayfası(defter) {
  const s = new Sayfa(EN, BOY);
  s.yaz(defter, 'Ömer Seyfettin', 24, 8, { eğik: true });
  s.yaz(defter, '47', 336 - ölç(defter, '47'), 8);
  s.kutu(24, 27, 312, 1);
  yapıştırOrtala(s, büyük(defter, 'Kaşağı', 2), 36);
  s.ortala(defter, süs(1), 70);
  s.yapıştır(büyük(defter, 'A', 4), 23, 91);
  let y = 95;
  KAŞAĞI.forEach((m, i) => {
    y = paragraf(s, defter, m, 24, y, 312, i ? { girinti: 14 } : { içerlek: 42, kaç: 3 });
  });
  s.kutu(24, y + 14, 72, 1);
  paragraf(s, defter, '*Kaşağı:* atların tozunu, kirini, dökülen kılını almaya yarayan dişli demir tarak.', 24, y + 18, 312);
  return s;
}

const YAĞMUR = String.raw`# Yağmur: göle düşen damlaların büyüyen halkaları.
sabit KAÇ = 0x18, GENİŞ = 60
Damla = yer(KAÇ * 12)            # her damla: x, y, yarıçap

iş düşür(d)
    d[0] = rastgele(EN)
    d[1] = 26 + rastgele(BOY - 26)
    d[2] = 1 + rastgele(GENİŞ)

iş yağmur()
    sayfa("Yağmur")
    döngü i = 0 .. KAÇ: düşür(Damla + i * 12)
    döngü kare()
        ton(0); kutu(0, 26, EN, BOY - 26)
        döngü i = 0 .. KAÇ
            d = Damla + i * 12
            eğer d[2] < GENİŞ: d[2] += 1
            yoksa: düşür(d); d[2] = 1
            ton(64 - d[2]); çember(d[0], d[1], d[2])
        ton(64); konum(12, 488)
        yaz "{KAÇ} damla: \"şıp, şıp!\""`;

function daktiloSayfası(defter, daktilo) {
  const s = new Sayfa(EN, BOY);
  yapıştırOrtala(s, büyük(daktilo, 'Daktilo', 4), 2);
  s.ortala(defter, 'altıya on iki noktalık kod yazısı', 48, { eğik: true });
  s.kutu(0, 68, EN, 13);
  s.yaz(daktilo, 'yağmur.kalem', 3, 69, { mürekkep: 0 });
  s.yaz(daktilo, '21 satır', 309, 69, { mürekkep: 0 });
  YAĞMUR.split('\n').forEach((satır, i) => s.yaz(daktilo, satır, 1, 87 + i * 12));
  s.kutu(0, 346, EN, 1);
  const harfler = GEREKLİ.filter((k) => k > 32);
  harfler.forEach((k, i) => s.harf(daktilo, k, 9 + (i % 26) * 13, 354 + Math.floor(i / 26) * 17));
  GEREKLİ.filter((k) => k < 28 || k === 31).forEach((k, i) => s.harf(daktilo, k, 9 + i * 13, 441));
  s.kutu(0, 460, EN, 1);
  s.ortala(daktilo, '0 O o   1 l I ı i İ   { ( [ ] ) }   8 B   5 S   2 Z   ü ö', 467);
  s.ortala(daktilo, 'Pijamalı hasta yağız şoföre çabucak güvendi.', 482);
  s.ortala(daktilo, süs(12), 497);
  return s;
}

function boylarSayfası(defter, daktilo) {
  const s = new Sayfa(EN, BOY);
  s.ortala(defter, 'BİRİNCİ BÖLÜM', 10, { aralık: 3 });
  yapıştırOrtala(s, büyük(defter, 'Kâğıttan Bilgisayar', 2), 28);
  s.ortala(defter, süs(3), 62);
  s.ortala(defter, 'İÇİNDEKİLER', 88, { kalın: true, aralık: 2 });
  [['Giriş', 'I'], ['Makine: otuz iki komut', '9'], ['Kalem, dil ve derleyici', '24'], ['Yaprak: noktadan bayta', '58'], ['Matbaa', '103']].forEach(([m, sayfa], i) => {
    const y = 108 + i * 18, son = 320 - ölç(defter, sayfa);
    const x = s.yaz(defter, m, 40, y, { eğik: i === 2, kalın: i === 4 }) + 6;
    for (let k = son - 8; k >= x; k -= 5) s.koy(k, y + 11);
    s.yaz(defter, sayfa, son, y);
  });
  s.kutu(24, 206, 312, 1);
  // Aynı satır: önce noktalar iki katına çıkarılarak, sonra EPX ile yumuşatılarak.
  const tek = büyük(defter, 'Defter, iki kat: 1923', 1);
  for (let y = 0; y < 32; y++) for (let x = 0; x < tek.en * 2; x++) if (tek.al(x >> 1, y >> 1)) s.koy(24 + x, 212 + y);
  s.yapıştır(tek.ikiKat(), 24, 246);
  s.yapıştır(büyük(defter, 'Kalın başlık 1923', 2, { kalın: true }), 24, 280);
  s.yapıştır(büyük(defter, 'Eğik başlık, §12', 2, { eğik: true }), 24, 314);
  s.kutu(24, 350, 312, 1);
  s.yapıştır(büyük(defter, 'Göğe', 4), 22, 353);
  s.yapıştır(büyük(daktilo, 'iş', 4, { kalın: true }), 172, 365);
  s.yapıştır(büyük(defter, [9], 4), 250, 356);
  s.kutu(0, 430, EN, 24);
  s.ortala(defter, [...kodlara('Kâğıt beyazı, mürekkep karası  '), 18], 434, { mürekkep: 0 });
  s.ortala(defter, 'ŞİMDİ OKU', 464, { orta: 90, aralık: 1 });
  s.ortala(defter, 'ŞİMDİ OKU', 464, { orta: 270, aralık: 1, kalın: true });
  s.ortala(defter, 'Kemal, Ayşe’ye “Ağzından çıkanı kulağın duysun!” dedi.', 486);
  return s;
}

// 16 × 16 kod çizelgesi: her gözede harf ve kodu.
function çizelge(hurufat, daktilo) {
  const s = new Sayfa(EN, BOY);
  for (const h of hurufat.harfler.values()) {
    const x = 15 + (h.kod & 15) * 22, y = 2 + (h.kod >> 4) * 32;
    s.ortala(hurufat, [h.kod], y + ((18 - hurufat.yükseklik) >> 1), { orta: x });
    s.ortala(daktilo, String(h.kod), y + 19, { orta: x });
  }
  return s;
}

function denemeSayfası(metin, defter, daktilo) {
  const s = new Sayfa(EN, BOY);
  let y = 12;
  for (const ayar of ['', '*', '_']) y = paragraf(s, defter, ayar + metin, 24, y, 312) + 10;
  y = paragraf(s, daktilo, metin, 24, y, 312, { yasla: false }) + 10;
  yapıştırOrtala(s, büyük(defter, metin.split(' ').slice(0, 2).join(' '), 2), y);
  return s;
}

// ---------------------------------------------------------------- komut satırı

function başla([ilk, metin, yol = 'deneme.png']) {
  const defter = hurufatOku(join(BURASI, 'defter.txt'));
  const daktilo = hurufatOku(join(BURASI, 'daktilo.txt'));
  for (const h of [defter, daktilo]) {
    const sorunlar = denetle(h);
    console.log(`${h.ad}: ${h.harfler.size} harf, ${sorunlar.length ? 'sorunlar:' : 'sağlam'}`);
    for (const sorun of sorunlar) console.log(`  ${sorun}`);
    if (sorunlar.length) process.exitCode = 1;
  }
  if (ilk === '--yaz') {
    if (!metin) throw new Error('kullanım: node onizle.mjs --yaz "metin" [resim.png]');
    denemeSayfası(metin, defter, daktilo).png(yol, 3);
    return;
  }
  const dizin = ilk ?? join(BURASI, 'ornek');
  const sayfalar = {
    defter: defterSayfası(defter),
    metin: metinSayfası(defter),
    daktilo: daktiloSayfası(defter, daktilo),
    boylar: boylarSayfası(defter, daktilo),
    'cizelge-defter': çizelge(defter, daktilo),
    'cizelge-daktilo': çizelge(daktilo, daktilo),
  };
  mkdirSync(dizin, { recursive: true });
  for (const [ad, sayfa] of Object.entries(sayfalar)) {
    for (const ölçek of [1, 3]) sayfa.png(join(dizin, `${ad}-${ölçek}x.png`), ölçek);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    başla(process.argv.slice(2));
  } catch (hata) {
    console.error(hata.message);
    process.exitCode = 1;
  }
}
