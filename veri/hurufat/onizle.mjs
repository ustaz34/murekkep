#!/usr/bin/env node
// Hurufat önizleyicisi: defter.txt ile daktilo.txt dosyalarını okur, denetler, örnek
// sayfaları PNG olarak basar. Dış kütüphane gerekmez.
//
//   node veri/hurufat/onizle.mjs [çıktı dizini]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- karakter kümesi

// Windows-1254'ün 128–159 arasında kullandığımız işaretler; gerisi Latin-1 ile aynıdır.
const WINDOWS_1254 = {
  '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151,
  'Ğ': 208, 'İ': 221, 'Ş': 222, 'ğ': 240, 'ı': 253, 'ş': 254,
};
const KODDAN_HARFE = new Map(Object.entries(WINDOWS_1254).map(([h, k]) => [k, h]));

export function koda(harf) {
  const kod = WINDOWS_1254[harf] ?? harf.codePointAt(0);
  if (kod > 255 || (kod !== WINDOWS_1254[harf] && KODDAN_HARFE.has(kod))) {
    throw new Error(`Windows-1254'te yok: ${harf}`);
  }
  return kod;
}

export function harfe(kod) {
  return KODDAN_HARFE.get(kod) ?? String.fromCodePoint(kod);
}

// ---------------------------------------------------------------- hurufat dosyası

export function hurufatOku(yol) {
  const hurufat = { harfler: new Map() };
  let harf = null;
  const satirlar = readFileSync(yol, 'utf8').split(/\r?\n/);
  satirlar.forEach((ham, no) => {
    const satir = ham.trimEnd();
    const hata = (ileti) => new Error(`${yol}:${no + 1}: ${ileti}`);
    if (satir === '' || satir.startsWith(';')) return;
    if (/^[.#]+$/.test(satir)) {
      if (!harf) throw hata('harf satırından önce resim');
      harf.satirlar.push(satir);
      return;
    }
    const [sozcuk, ...gerisi] = satir.split(/ +/);
    if (sozcuk !== 'harf') {
      if (harf) throw hata(`anlaşılmadı: ${satir}`);
      hurufat[sozcuk] = /^-?\d+$/.test(gerisi[0]) ? Number(gerisi[0]) : gerisi.join(' ');
      return;
    }
    const [kod, ad, ilerleme, sol = '0'] = gerisi;
    harf = { kod: Number(kod), ad, ilerleme: Number(ilerleme), sol: Number(sol), satirlar: [] };
    if (![harf.kod, harf.ilerleme, harf.sol].every(Number.isInteger)) throw hata('sayı bekleniyordu');
    if (hurufat.harfler.has(harf.kod)) throw hata(`${kod} ikinci kez tanımlanıyor`);
    hurufat.harfler.set(harf.kod, harf);
  });
  return hurufat;
}

// ---------------------------------------------------------------- bir bitlik sayfa

export class Sayfa {
  constructor(en, boy) {
    this.en = en;
    this.boy = boy;
    this.noktalar = new Uint8Array(en * boy);
  }

  koy(x, y, murekkep = 1) {
    if (x >= 0 && y >= 0 && x < this.en && y < this.boy) this.noktalar[y * this.en + x] = murekkep;
  }

  al(x, y) {
    return x >= 0 && y >= 0 && x < this.en && y < this.boy ? this.noktalar[y * this.en + x] : 0;
  }

  dikdortgen(x, y, en, boy, murekkep = 1) {
    for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) this.koy(x + i, y + j, murekkep);
  }

  // Tek harf basar, kalemin yeni yerini döndürür. (x, y) harf gözesinin sol üst köşesidir.
  // Kalın yazı bir nokta sağa bulaştırılarak, eğik yazı satırlar kaydırılarak elde edilir.
  harf(hurufat, kod, x, y, { kalin = false, egik = false, murekkep = 1 } = {}) {
    const h = hurufat.harfler.get(kod);
    if (!h) throw new Error(`${hurufat.ad}: ${kod} kodlu harf yok`);
    h.satirlar.forEach((satir, j) => {
      const kayma = egik ? ((hurufat.yukseklik - j) >> 2) - 1 : 0;
      for (let i = 0; i < satir.length; i++) {
        if (satir[i] !== '#') continue;
        this.koy(x + h.sol + kayma + i, y + j, murekkep);
        if (kalin) this.koy(x + h.sol + kayma + i + 1, y + j, murekkep);
      }
    });
    return x + h.ilerleme + (kalin ? 1 : 0);
  }

  yaz(hurufat, metin, x, y, { aralik = 0, ...ayar } = {}) {
    for (const m of metin) x = this.harf(hurufat, typeof m === 'number' ? m : koda(m), x, y, ayar) + aralik;
    return x;
  }

  yapistir(baska, x, y) {
    for (let j = 0; j < baska.boy; j++) {
      for (let i = 0; i < baska.en; i++) if (baska.al(i, j)) this.koy(x + i, y + j);
    }
  }

  // Scale2x (EPX): iki kat büyütürken köşegenleri yumuşatır.
  ikiKat() {
    const s = new Sayfa(this.en * 2, this.boy * 2);
    for (let y = 0; y < this.boy; y++) {
      for (let x = 0; x < this.en; x++) {
        const p = this.al(x, y);
        const ust = this.al(x, y - 1), sag = this.al(x + 1, y);
        const sol = this.al(x - 1, y), alt = this.al(x, y + 1);
        const degisir = ust !== alt && sol !== sag;
        s.koy(2 * x, 2 * y, degisir && sol === ust ? ust : p);
        s.koy(2 * x + 1, 2 * y, degisir && ust === sag ? sag : p);
        s.koy(2 * x, 2 * y + 1, degisir && alt === sol ? sol : p);
        s.koy(2 * x + 1, 2 * y + 1, degisir && sag === alt ? alt : p);
      }
    }
    return s;
  }

  png(yol, olcek = 1) {
    writeFileSync(yol, pngYap(this, olcek));
  }
}

export function olc(hurufat, metin, { aralik = 0, kalin = false } = {}) {
  let en = 0;
  for (const m of metin) {
    const kod = typeof m === 'number' ? m : koda(m);
    en += (hurufat.harfler.get(kod)?.ilerleme ?? 0) + aralik + (kalin ? 1 : 0);
  }
  return en;
}

// ---------------------------------------------------------------- PNG

const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function parca(tur, veri) {
  const p = Buffer.alloc(veri.length + 12);
  p.writeUInt32BE(veri.length, 0);
  p.write(tur, 4, 'latin1');
  veri.copy(p, 8);
  let c = 0xFFFFFFFF;
  for (let i = 4; i < veri.length + 8; i++) c = CRC[(c ^ p[i]) & 255] ^ (c >>> 8);
  p.writeUInt32BE((c ^ 0xFFFFFFFF) >>> 0, veri.length + 8);
  return p;
}

// İki renkli (kâğıt, mürekkep), paletli, 1 bitlik PNG.
function pngYap(sayfa, olcek) {
  const en = sayfa.en * olcek, boy = sayfa.boy * olcek;
  const adim = 1 + ((en + 7) >> 3);
  const ham = Buffer.alloc(adim * boy);
  for (let y = 0; y < boy; y++) {
    const kaynak = Math.floor(y / olcek) * sayfa.en;
    for (let x = 0; x < en; x++) {
      if (sayfa.noktalar[kaynak + Math.floor(x / olcek)]) ham[y * adim + 1 + (x >> 3)] |= 128 >> (x & 7);
    }
  }
  const baslik = Buffer.alloc(13);
  baslik.writeUInt32BE(en, 0);
  baslik.writeUInt32BE(boy, 4);
  baslik.set([1, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    parca('IHDR', baslik),
    parca('PLTE', Buffer.from([0xFB, 0xF8, 0xF0, 0x16, 0x14, 0x12])),
    parca('IDAT', deflateSync(ham, { level: 9 })),
    parca('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- dizgi

// Metindeki "*" eğik, "_" kalın yazıyı açıp kapar (Defter'in paragraf işi de böyle yapar).
function harflere(hurufat, metin) {
  let kalin = false, egik = false;
  const harfler = [];
  for (const m of metin) {
    if (m === '*') egik = !egik;
    else if (m === '_') kalin = !kalin;
    else {
      const kod = koda(m);
      harfler.push({ kod, kalin, egik, en: hurufat.harfler.get(kod).ilerleme + (kalin ? 1 : 0) });
    }
  }
  return harfler;
}

// İki yana yaslı paragraf; altında kalan y'yi döndürür. `kucuk` satır boyunca metin `icerlek`
// kadar içeriden başlar (büyük ilk harfe yer açmak için).
function paragraf(sayfa, hurufat, metin, x, y, en, { girinti = 0, icerlek = 0, kucuk = 0, yasla = true } = {}) {
  let satir = [], genislik = 0, kacinci = 0;
  const bosluk = hurufat.harfler.get(32).ilerleme;
  const bas = () => x + (kacinci === 0 ? girinti : 0) + (kacinci < kucuk ? icerlek : 0);
  const dok = (son) => {
    let k = bas();
    const ek = son || !yasla ? 0 : en - (k - x) - genislik;
    satir.forEach((sozcuk, i) => {
      for (const h of sozcuk) k = sayfa.harf(hurufat, h.kod, k, y, h);
      k += bosluk + Math.floor((ek * (i + 1)) / (satir.length - 1)) - Math.floor((ek * i) / (satir.length - 1));
    });
    y += hurufat.yukseklik;
    kacinci++;
    satir = [];
    genislik = 0;
  };
  const sozcukler = [[]];
  for (const h of harflere(hurufat, metin)) h.kod === 32 ? sozcukler.push([]) : sozcukler.at(-1).push(h);
  for (const sozcuk of sozcukler) {
    const w = sozcuk.reduce((t, h) => t + h.en, 0);
    if (satir.length && bas() - x + genislik + bosluk + w > en) dok(false);
    genislik += (satir.length ? bosluk : 0) + w;
    satir.push(sozcuk);
  }
  dok(true);
  return y;
}

function ortala(sayfa, hurufat, metin, y, { orta = sayfa.en / 2, ...ayar } = {}) {
  sayfa.yaz(hurufat, metin, Math.round(orta - (olc(hurufat, metin, ayar) - (ayar.aralik ?? 0)) / 2), y, ayar);
}

// Metni EPX ile 2, 4… kat büyütülmüş küçük bir sayfa olarak verir.
function buyuk(hurufat, metin, kat, ayar = {}) {
  let s = new Sayfa(olc(hurufat, metin, ayar), hurufat.yukseklik);
  s.yaz(hurufat, metin, 0, 0, ayar);
  for (; kat > 1; kat /= 2) s = s.ikiKat();
  return s;
}

// Süslü çizgi: sol uç, `kac` orta parça, sağ uç.
function sus(sayfa, hurufat, y, kac) {
  ortala(sayfa, hurufat, [28, ...Array(kac).fill(29), 30], y);
}

// ---------------------------------------------------------------- örnek sayfalar

const EN = 360, BOY = 512; // Mürekkep'in ekranı
const DUZ = Array.from({ length: 95 }, (_, i) => i + 32);
const TURKCE = 'ÂÇĞÎİÖŞÛÜâçğıîöşûü';

function defterSayfasi(defter) {
  const s = new Sayfa(EN, BOY);
  ortala(s, defter, 'MÜREKKEP HURUFATI', 8, { aralik: 2 });
  s.dikdortgen(24, 27, 312, 2);
  s.dikdortgen(24, 30, 312, 1);
  const ad = buyuk(defter, 'Defter', 4);
  s.yapistir(ad, (EN - ad.en) >> 1, 34);
  ortala(s, defter, 'on altı noktalık kitap yazısı', 98, { egik: true });
  sus(s, defter, 118, 9);
  ortala(s, defter, 'abcçdefgğhıijklmnoöpqrsştu', 144, { aralik: 3 });
  ortala(s, defter, 'üvwxyzâîû', 162, { aralik: 3 });
  ortala(s, defter, 'ABCÇDEFGĞHIİJKLMNOÖ', 184, { aralik: 4 });
  ortala(s, defter, 'PQRSŞTUÜVWXYZÂÎÛ', 204, { aralik: 4 });
  const rakam = buyuk(defter, '1234567890', 2);
  s.yapistir(rakam, (EN - rakam.en) >> 1, 224);
  ortala(s, defter, '.,:;!?…’‘”“«»\'"()[]{}-–—/\\|_~^`', 262, { aralik: 3 });
  ortala(s, defter, '&@#$%§°½·•*+×÷=<>', 280, { aralik: 6 });
  ortala(s, defter, [9, 32, 17, 32, 11, 32, 12, 32, 18, 32, 19, 32, 20, 32, 21, 32, 26, 32, 27, 32, 22, 23, 24, 25], 302, { aralik: 1 });
  ortala(s, defter, [1, 32, 2, 32, 3, 32, 4, 32, 5, 32, 6, 32, 7, 32, 8, 32, 14, 32, 15, 32, 16, 32, 31], 322, { aralik: 1 });
  s.dikdortgen(24, 346, 312, 1);
  ['Pijamalı hasta yağız', 'şoföre çabucak', 'güvendi.'].forEach((m, i) => {
    const b = buyuk(defter, m, 2);
    s.yapistir(b, (EN - b.en) >> 1, 352 + i * 32);
  });
  s.dikdortgen(24, 456, 312, 1);
  ortala(s, defter, 'düz yazı, 1884–1920', 464, { orta: 84 });
  ortala(s, defter, 'eğik yazı, 1884–1920', 464, { orta: 180, egik: true });
  ortala(s, defter, 'kalın yazı, 1884', 464, { orta: 282, kalin: true });
  sus(s, defter, 488, 1);
  return s;
}

const KASAGI = [
  'HIRIN avlusunda oynarken aşağıda, gümüş söğütler altında görünmeyen derenin hazin şırıltısını işitirdik. Evimiz iç çitin büyük kestane ağaçları arkasında kaybolmuş gibiydi. Annem, İstanbul’a gittiği için benden bir yaş küçük olan kardeşim Hasan’la artık Dadaruh’un yanından hiç ayrılmıyorduk. Bu, babamın seyisi, ihtiyar bir adamdı. Sabahleyin erkenden ahıra koşuyorduk. En sevdiğimiz şey atlardı.',
  'Dadaruh’la beraber onları suya götürmek, çıplak sırtlarına binmek, ne doyulmaz bir zevkti. Hasan korkar, yalnız binemezdi. Dadaruh onu kendi önüne alırdı. Torbalara arpa koymak, yemliklere ot doldurmak, gübreleri kaldırmak eğlenceli bir oyundan ziyade, bizim hoşumuza gidiyordu. Hele _tımar…_ Bu en zevkli şeydi. Dadaruh eline kaşağıyı alıp işe başladı mı, *tıpkı… tık… tık… tık… tıpkı bir saat gibi…* yerimde duramaz:',
  '— Ben de yapacağım! diye tuttururdum.',
];

function metinSayfasi(defter) {
  const s = new Sayfa(EN, BOY);
  s.yaz(defter, 'Ömer Seyfettin', 24, 8, { egik: true });
  s.yaz(defter, '47', 336 - olc(defter, '47'), 8);
  s.dikdortgen(24, 27, 312, 1);
  const baslik = buyuk(defter, 'Kaşağı', 2);
  s.yapistir(baslik, (EN - baslik.en) >> 1, 38);
  sus(s, defter, 74, 1);
  const ilk = buyuk(defter, 'A', 4);
  s.yapistir(ilk, 22, 92);
  let y = paragraf(s, defter, KASAGI[0], 24, 100, 312, { icerlek: 42, kucuk: 3 });
  y = paragraf(s, defter, KASAGI[1], 24, y, 312, { girinti: 14 });
  y = paragraf(s, defter, KASAGI[2], 24, y, 312, { girinti: 14 });
  s.dikdortgen(24, y + 12, 72, 1);
  paragraf(s, defter, 'Kaşağı: atları tımar etmeye yarayan, dişli demir alet.', 24, y + 16, 312, { yasla: false });
  return s;
}

const KALEM = `# Mürekkep damlası: sayfaya yağmur gibi halkalar çizer.
sabit KAÇ = 0x1F
Damla = yer(3 * KAÇ)          # x, y, yarıçap

iş halka(mx, my, r)
    x = r; y = 0; hata = 1 - r
    döngü x >= y
        nokta(mx + x, my - y); nokta(mx - y, my + x)
        y += 1
        eğer hata < 0: hata += 2 * y + 1
        yoksa: x -= 1; hata += 2 * (y - x) + 1

iş yağdır()
    döngü i = 0 .. KAÇ
        d = Damla + i * 12
        eğer d[2] > 40 veya d[2] == 0
            d[0] = rastgele(EN); d[1] = rastgele(BOY); d[2] = 1
        halka(d[0], d[1], d[2] *. 1.5)
        d[2] += 1

sayfa("Yağmur")
döngü kare(): sil(); yağdır()
yaz "{KAÇ} damla düştü, {süre():kesir} sn. \"İyi geceler!\"\n"`;

function daktiloSayfasi(defter, daktilo) {
  const s = new Sayfa(EN, BOY);
  const ad = buyuk(daktilo, 'Daktilo', 4);
  s.yapistir(ad, (EN - ad.en) >> 1, 2);
  ortala(s, defter, 'altıya on iki noktalık kod yazısı', 48, { egik: true });
  s.dikdortgen(0, 68, EN, 13);
  s.yaz(daktilo, 'yağmur.kalem', 3, 69, { murekkep: 0 });
  s.yaz(daktilo, '21 satır', 309, 69, { murekkep: 0 });
  KALEM.split('\n').forEach((satir, i) => s.yaz(daktilo, satir, 1, 86 + i * 12));
  s.dikdortgen(0, 372, EN, 1);
  const hepsi = [...DUZ.slice(1), ...[...'…‘’“”•–—§«°·»½×÷' + TURKCE].map(koda)];
  for (let i = 0; i < hepsi.length; i++) s.harf(daktilo, hepsi[i], 6 + (i % 29) * 12, 380 + Math.floor(i / 29) * 16);
  const simgeler = Array.from({ length: 31 }, (_, i) => i + 1).filter((k) => daktilo.harfler.has(k) && (k < 28 || k > 30));
  simgeler.forEach((k, i) => s.harf(daktilo, k, 6 + i * 12, 464));
  s.dikdortgen(0, 480, EN, 1);
  ortala(s, daktilo, '0 O o   1 l I ı i İ   { ( [ ] ) }   8 B   5 S   2 Z   u v', 486);
  ortala(s, daktilo, 'Pijamalı hasta yağız şoföre çabucak güvendi.', 499, { kalin: false });
  return s;
}

function boylarSayfasi(defter, daktilo) {
  const s = new Sayfa(EN, BOY);
  ortala(s, defter, 'BİRİNCİ BÖLÜM', 10, { aralik: 3 });
  const bas = buyuk(defter, 'Kâğıttan Bilgisayar', 2);
  s.yapistir(bas, (EN - bas.en) >> 1, 28);
  sus(s, defter, 62, 3);
  ortala(s, defter, 'İÇİNDEKİLER', 88, { kalin: true, aralik: 2 });
  [['Giriş', 'I'], ['Makine: otuz iki komut', '9'], ['Kalem, dil ve derleyici', '24'], ['Yaprak: noktadan bayta', '58'], ['Matbaa', '103']].forEach(([m, n], i) => {
    const y = 108 + i * 18;
    const x = s.yaz(defter, m, 40, y, { egik: i === 2, kalin: i === 4 }) + 6;
    const son = 320 - olc(defter, n);
    for (let k = son - 8; k >= x; k -= 5) s.koy(k, y + 11);
    s.yaz(defter, n, son, y);
  });
  s.dikdortgen(24, 206, 312, 1);
  [['Defter, düz iki kat', 0], ['Defter, EPX iki kat', 1]].forEach(([m, epx], i) => {
    const t = new Sayfa(170, 16);
    t.yaz(defter, m, 0, 0);
    if (epx) s.yapistir(t.ikiKat(), 24, 212 + i * 34);
    else for (let y = 0; y < 32; y++) for (let x = 0; x < 340; x++) if (t.al(x >> 1, y >> 1)) s.koy(24 + x, 212 + i * 34 + y);
  });
  const kalin = buyuk(defter, 'Kalın başlık 1923', 2, { kalin: true });
  s.yapistir(kalin, 24, 280);
  const egik = buyuk(defter, 'Eğik başlık, §12', 2, { egik: true });
  s.yapistir(egik, 24, 314);
  s.dikdortgen(24, 350, 312, 1);
  const dev = buyuk(defter, 'Ağaç', 4);
  s.yapistir(dev, 24, 350);
  const dev2 = buyuk(daktilo, 'iş', 4, { kalin: true });
  s.yapistir(dev2, 176, 362);
  const dev3 = buyuk(defter, [9], 4);
  s.yapistir(dev3, 250, 354);
  s.dikdortgen(0, 430, EN, 24);
  ortala(s, defter, [...'Kâğıt beyazı, mürekkep karası '].map(koda).concat(18), 434, { murekkep: 0 });
  ortala(s, defter, 'ŞİMDİ OKU', 464, { orta: 90, aralik: 1 });
  ortala(s, defter, 'ŞİMDİ OKU', 464, { orta: 270, aralik: 1, kalin: true });
  ortala(s, defter, 'Kemal, Ayşe’ye “Ağzından çıkanı kulağın duysun!” dedi.', 486);
  return s;
}

// 16 × 16 kod çizelgesi: her gözede harf ve kodu.
function cizelge(hurufat, daktilo) {
  const s = new Sayfa(EN, BOY);
  for (const h of hurufat.harfler.values()) {
    const x = 4 + (h.kod & 15) * 22, y = 2 + (h.kod >> 4) * 32;
    s.harf(hurufat, h.kod, x + ((20 - h.ilerleme) >> 1), y + ((18 - hurufat.yukseklik) >> 1));
    const no = String(h.kod);
    s.yaz(daktilo, no, x + 10 - no.length * 3, y + 19);
  }
  return s;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cikti = process.argv[2] ?? join(BURASI, 'ornek');
  mkdirSync(cikti, { recursive: true });
  const defter = hurufatOku(join(BURASI, 'defter.txt'));
  const daktilo = hurufatOku(join(BURASI, 'daktilo.txt'));
  const sayfalar = {
    defter: defterSayfasi(defter),
    metin: metinSayfasi(defter),
    daktilo: daktiloSayfasi(defter, daktilo),
    boylar: boylarSayfasi(defter, daktilo),
    'cizelge-defter': cizelge(defter, daktilo),
    'cizelge-daktilo': cizelge(daktilo, daktilo),
  };
  for (const [ad, sayfa] of Object.entries(sayfalar)) {
    sayfa.png(join(cikti, `${ad}-1x.png`), 1);
    sayfa.png(join(cikti, `${ad}-3x.png`), 3);
  }
}
