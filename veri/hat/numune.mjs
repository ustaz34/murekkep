#!/usr/bin/env node
// Hattın numuneleri: her boyda örnek yazılar, logo, yazılışın kareleri ve iskeletler (PNG).
//
//   node veri/hat/numune.mjs [dizin]                        hepsi (olağan dizin: veri/hat/numune)
//   node veri/hat/numune.mjs yaz "metin" boyut a.png [kat]  istenen söz
//   node veri/hat/numune.mjs iskelet "harfler" a.png [taslak.txt]   ızgara ve denetim noktaları
//
// Sözün içinde ^1 ... ^8 süslerin yerini tutar.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hatYukle, hatCiz, hatOlc, hatUcu, IZGARA } from './hat.mjs';
import { HAT_TXT, harfiOku, kapat } from './cevir.mjs';

// ---------------------------------------------------------------- 1 bitlik tuval

const tuvalAc = (en, boy) => ({ en, boy, satir: (en + 7) >> 3, veri: new Uint8Array(((en + 7) >> 3) * boy) });
const dolu = (t, x, y) => t.veri[y * t.satir + (x >> 3)] >> (x & 7) & 1;

function nokta(t, x, y, renk = 1) {
  if (x < 0 || y < 0 || x >= t.en || y >= t.boy) return;
  const p = y * t.satir + (x >> 3), m = 1 << (x & 7);
  if (renk) t.veri[p] |= m; else t.veri[p] &= ~m;
}

function cizgi(t, xa, ya, xb, yb, renk = 1, aralik = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
  for (let i = 0; i <= n; i += aralik) nokta(t, Math.round(xa + (xb - xa) * i / n), Math.round(ya + (yb - ya) * i / n), renk);
}

function cokgen(t, noktalar, renk) {      // içi dolu; kenarları çift-tek kuralıyla sayar
  const ys = noktalar.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    noktalar.forEach(([xb, yb], i) => {
      const [xa, ya] = noktalar.at(i - 1), c = y + 0.5;
      if (ya <= c !== yb <= c) xs.push(xa + (c - ya) * (xb - xa) / (yb - ya));
    });
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) nokta(t, x, y, renk);
  }
}

function yapistir(hedef, t, x, y) {
  for (let j = 0; j < t.boy; j++) for (let i = 0; i < t.en; i++) if (dolu(t, i, j)) nokta(hedef, x + i, y + j);
}

// ---------------------------------------------------------------- PNG (1 bit, gri)

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c; };

function parca(tur, veri) {
  const b = Buffer.alloc(12 + veri.length);
  b.writeUInt32BE(veri.length, 0); b.write(tur, 4, 'latin1'); b.set(veri, 8);
  b.writeInt32BE(crc(b.subarray(4, 8 + veri.length)), 8 + veri.length);
  return b;
}

function pngYaz(yol, t, kat = 1) {        // her nokta kat × kat büyür
  const en = t.en * kat, boy = t.boy * kat, s = ((en + 7) >> 3) + 1, ham = Buffer.alloc(s * boy, 255);
  for (let y = 0; y < boy; y++) {
    ham[y * s] = 0;
    for (let x = 0; x < en; x++) if (dolu(t, x / kat | 0, y / kat | 0)) ham[y * s + 1 + (x >> 3)] &= ~(128 >> (x & 7));
  }
  const bas = Buffer.alloc(13); bas.writeUInt32BE(en, 0); bas.writeUInt32BE(boy, 4); bas[8] = 1;
  writeFileSync(yol, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', bas), parca('IDAT', deflateSync(ham, { level: 9 })), parca('IEND', Buffer.alloc(0))]));
  console.log(`${yol}  ${en} × ${boy}`);
}

// ---------------------------------------------------------------- numuneler

const susle = (soz) => soz.replace(/\^([1-8])/g, (_, k) => String.fromCharCode(+k));

function soz(metin, boyut) {
  const kenar = Math.ceil(boyut * 0.8), t = tuvalAc(hatOlc(metin, boyut).en + 2 * kenar, Math.ceil(boyut * 3.9));
  hatCiz(t, metin, kenar, Math.round(boyut * 2.3), boyut);
  return t;
}

// Adın altına, aynı kalemle, bir çırpıda çekilmiş bir düğüm.
function logo(boyut) {
  const uc = hatUcu(boyut), ad = 'Mürekkep', { en } = hatOlc(ad, boyut), sus = Math.round(boyut * 1.45);
  const t = tuvalAc(Math.round(en + boyut * 1.5), Math.round(boyut * 4.6)), taban = Math.round(boyut * 2.35), x = Math.round(boyut * 0.8);
  hatCiz(t, ad, x, taban, boyut);
  hatCiz(t, '\x01', x + (en - hatOlc('\x01', sus, uc).en >> 1) - Math.round(boyut * 0.25), taban + Math.round(boyut * 1.6), sus, uc);
  return t;
}

// Makinenin ekranı büyüklüğünde bir kapak: süslerin nasıl kullanılacağına örnek.
function kapak() {
  const t = tuvalAc(360, 512), ortala = (soz, y, boyut, uc = 0) => hatCiz(t, soz, 360 - hatOlc(soz, boyut, uc).en >> 1, y, boyut, uc);
  hatCiz(t, '\x02', 14, 14 + 36 * 2, 36, 1150);              // köşe: mürekkebi (x, y - 2 · boyut)'tan başlar
  hatCiz(t, '\x02', 346, 498 - 36 * 2, -36, 1150);          // eksi boyut: yarım tur dönük
  ortala('Mürekkep', 196, 40);
  ortala('\x01', 265, 54, hatUcu(40));
  ortala('Bir kâğıt, bir bilgisayar.', 322, 16);
  ortala('\x07', 434, 44);
  return t;
}

const SOZLER = ['Mürekkep İçindekiler Kâtip Hattat Hezarfen Sazende Mangala Meddah Matbaa Önsöz Kalem~ İstanbul~',
  'Yağız şoför çabucak güvendi', 'Bir kâğıt, bir bilgisayar.'];
const HARFLER = ['A B C Ç D E F G Ğ H I İ J K L M N O Ö P R S Ş T U Ü V Y Z Q W X Â',
  'a b c ç d e f g ğ h ı i j k l m n o ö p r s ş t u ü v y z q w x â î û',
  '0 1 2 3 4 5 6 7 8 9 . , : ; ! ? \' " ( ) - — …'];

function boyNumunesi(boyut) {
  const en = boyut * 36, kenar = boyut * 1.3 | 0, satirBoyu = Math.round(boyut * 3.3), satirlar = [];
  const akit = (ogeler, aralik) => {      // öğeleri satırlara dizer
    let satir = [], x = kenar;
    for (const o of ogeler) {
      const g = hatOlc(o, boyut).en;
      if (x + g > en - kenar) { satirlar.push(satir); satir = []; x = kenar; }
      satir.push([o, x]);
      x += g + aralik;
    }
    satirlar.push(satir);
  };
  akit(SOZLER[0].split(' '), boyut * 1.4 | 0);
  akit(SOZLER.slice(1), boyut * 2);
  HARFLER.forEach((s) => akit(s.split(' '), boyut * 0.55 | 0));
  const t = tuvalAc(en, satirlar.length * satirBoyu + Math.round(boyut * 4.6));
  satirlar.forEach((s, i) => s.forEach(([o, x]) => hatCiz(t, o, x, Math.round(boyut * 2.6) + i * satirBoyu, boyut)));
  for (let k = 0; k < 8; k++) {
    const h = String.fromCharCode(k + 1), g = (en - 2 * kenar) / 8;
    hatCiz(t, h, Math.round(kenar + g * (k + 0.5) - hatOlc(h, boyut).en / 2), t.boy - Math.round(boyut * 1.8), boyut);
  }
  return t;
}

// Kamış kalem: ucu (x, y)'de, gövdesi sağ yukarıda.
function kamis(t, x, y, uc) {
  const n = uc / 512, u = [0.77, -0.64], a = [0.5, -0.87], p = [0.87, 0.5];
  const yer = (boy, yan, uca = 0) => [x + a[0] * boy + p[0] * yan + u[0] * uca, y + a[1] * boy + p[1] * yan + u[1] * uca];
  const govde = [yer(0, 0, -n), yer(20, -5), yer(34, -8), yer(104, -8), yer(108, 0), yer(104, 8), yer(30, 8), yer(16, 5.5), yer(0, 0, n)];
  cokgen(t, govde, 0);
  govde.forEach((q, i) => cizgi(t, ...govde.at(i - 1), ...q));
  cizgi(t, ...yer(1, 0), ...yer(24, 0));                      // ucun yarığı
  cizgi(t, ...yer(34, -8), ...yer(30, 8));                    // yontulan yer
  for (const b of [66, 69]) cizgi(t, ...yer(b, -8), ...yer(b, 8));      // boğum
  for (const yan of [3, 5, 6, 7]) cizgi(t, ...yer(36, yan), ...yer(103, yan), 1, yan < 6 ? 3 : 2);      // gölge
}

function canlandirma() {
  const EN = 360, BOY = 190, boyut = 44, ad = 'Mürekkep', { sure, en } = hatOlc(ad, boyut), t = tuvalAc(EN * 2 + 1, BOY * 3 + 2);
  const x = (EN - en >> 1) + 4, yazi = tuvalAc(EN, BOY);
  for (let i = 0; i < 6; i++) {
    const kare = tuvalAc(EN, BOY), an = (k) => Math.ceil(sure * k / 6);
    const o = hatCiz(yazi, ad, x, 128, boyut, 0, 0, an(i + 1), an(i));  // yalnızca yeni mürekkep sürülür
    kare.veri.set(yazi.veri);
    if (i === 5) { o.x += 14; o.hava = 26; }                            // bitti: kalem kalkar
    kamis(kare, o.x, o.y - o.hava, hatUcu(boyut));
    yapistir(t, kare, (i & 1) * (EN + 1), (i >> 1) * (BOY + 1));
  }
  cizgi(t, EN, 0, EN, t.boy);
  for (const j of [1, 2]) cizgi(t, 0, j * (BOY + 1) - 1, t.en, j * (BOY + 1) - 1);
  return t;
}

// Harfi düzenleyecek olana: soluk harf, kalemin yolu, denetim noktaları (içi dolu olan, kalemin
// kâğıda değdiği yerdir). Yatay çizgiler y = -28, 0, 24, 40, 52; dikeyler x = 0 ve harfin enidir.
function iskelet(harfler, taslak) {
  const kalip = new Map(taslak.split('\n').map(harfiOku).filter(Boolean).map((h) => [susle(h.ad), h]));
  // çizicinin yaptığı gibi: uç tabana ve sol kenara dayalı başlar
  const boyut = 160, taban = 400, w = hatUcu(boyut) / 256, c = 0.766, s = 0.643, k = Math.floor((Math.round(boyut / 7) + 2) / 5) * c;
  const birim = (boyut - w * s - k * c) / IZGARA.XBOY, oy = taban - (w * s + k * c) / 2;
  // harfin soldan ve sağdan taştığı yerler
  const xler = (h) => kalip.get(h).cizgiler.flatMap((c) => (c.parca ? xler(c.parca).map((x) => x + c.x) : c.map(([x, y]) => x + y * IZGARA.EGIM / 64)));
  const uclar = [...harfler].map((h) => { const x = [...xler(h), 0, kalip.get(h).en]; return [Math.min(...x), Math.max(...x)].map((v) => v * birim); });
  const t = tuvalAc(Math.ceil(uclar.reduce((a, [sol, sag]) => a + sag - sol + 60, 40)), 600);
  let bas = 50;
  [...harfler].forEach((h, sira) => {
    bas -= Math.round(uclar[sira][0]);
    const harf = tuvalAc(t.en, t.boy), en = hatCiz(harf, h, bas, taban, boyut).en, ox = bas + (w * c + k * s) / 2;
    const X = (x, y) => ox + (x + y * IZGARA.EGIM / 64) * birim, Y = (y) => oy - y * birim;
    for (let y = 0; y < t.boy; y++) for (let x = 0; x < t.en; x++) if (dolu(harf, x, y) && (x + y) % 4 === 0 && (x - y) % 4 === 0) nokta(t, x, y);
    for (const y of [-28, 0, 24, 40, 52]) cizgi(t, bas + uclar[sira][0] - 20, Y(y), bas + uclar[sira][1] + 20, Y(y), 1, y % 24 ? 6 : 2);
    for (const x of [0, kalip.get(h).en]) cizgi(t, X(x, -28), Y(-28), X(x, 52), Y(52), 1, 6);
    const ciz = ({ cizgiler }, dx, dy) => cizgiler.forEach((c) => {
      if (c.parca) { ciz(kalip.get(c.parca), dx + c.x, dy + c.y); return; }
      const p = c.map(([x, y]) => [X(x + dx, y + dy), Y(y + dy)]), orta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const egri = p.length === 2 ? [p[0], orta(...p), p[1]] : p;
      let a = p[0];
      for (let i = 1; i < egri.length - 1; i++) {
        const b = egri[i], son = i === egri.length - 2 ? egri[i + 1] : orta(b, egri[i + 1]);
        let q = a;
        for (let j = 1; j <= 24; j++) {
          const v = j / 24, r = [0, 1].map((e) => a[e] * (1 - v) ** 2 + 2 * b[e] * v * (1 - v) + son[e] * v * v);
          for (const [i2, j2] of [[0, 0], [1, 0], [0, 1]]) cizgi(t, q[0] + i2, q[1] + j2, r[0] + i2, r[1] + j2);
          q = r;
        }
        a = son;
      }
      p.forEach((q, i) => { if (i) cizgi(t, ...p[i - 1], ...q, 1, 3); });
      p.forEach(([x, y], i) => {
        const kutu = (r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]].map((n) => n.map(Math.round));
        cokgen(t, kutu(4), 1);
        if (i) cokgen(t, kutu(3), 0);
      });
    });
    ciz(kalip.get(h), 0, 0);
    bas += Math.round(uclar[sira][1]) + 60;
  });
  return t;
}

// ---------------------------------------------------------------- komut satırı

function taslakOku(yol) {
  try { return kapat(readFileSync(yol, 'utf8')); } catch (h) { console.error(h.message); return process.exit(1); }
}

const [, , is, ...ek] = process.argv, veri = readFileSync(HAT_TXT, 'utf8');
hatYukle(veri);
if (is === 'yaz' && ek.length >= 3) {
  const [metin, boyut, yol, kat = 1] = ek;
  pngYaz(yol, soz(susle(metin), +boyut), +kat);
} else if (is === 'iskelet' && ek.length >= 2) {
  const [harfler, yol, taslak] = ek, metin = taslak ? taslakOku(taslak) : veri;
  hatYukle(metin);
  pngYaz(yol, iskelet(susle(harfler), metin));
} else if (is === 'yaz' || is === 'iskelet') {
  console.error('kullanım: numune.mjs yaz "metin" boyut a.png [kat]  ya da  numune.mjs iskelet "harfler" a.png [taslak.txt]');
  process.exit(1);
} else {
  const dizin = is ?? fileURLToPath(new URL('numune', import.meta.url)), yaz = (ad, t, kat) => pngYaz(join(dizin, ad), t, kat);
  mkdirSync(dizin, { recursive: true });
  yaz('logo.png', logo(150));
  yaz('logo-ekran.png', logo(42), 3);
  for (const [boyut, kat] of [[14, 3], [20, 2], [32, 1], [60, 1]]) yaz(`boy-${boyut}.png`, boyNumunesi(boyut), kat);
  yaz('kapak.png', kapak(), 2);
  yaz('yazilis.png', canlandirma(), 2);
  yaz('iskelet.png', iskelet('Mağ\x07', veri));
}
