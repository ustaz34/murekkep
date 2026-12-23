// Gravürün önizlemeleri: resmin kendisi, kâğıttaki hâli, uzaktan görünüşü, ekran ve simge boyları.
//
//   node veri/gravur/onizle.mjs [dizin]       (olağan dizin: veri/gravur/onizleme)
//
// Kâğıt, gerçek yapraklarla benzetilir: içlerinde sözde rastgele baytlar vardır, damlaların yeri
// js/yaprak-yaz.js'ten, çapı gravürden gelir. Kâğıt 10 nokta/mm çözünürlükle boyanır.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gravür, koyuluk, ÇİZİM, EN, BOY } from './gravur.mjs';
import { SİMGE_96, SİMGE_48, SİMGE_24, eni, svg } from './simge.mjs';
import { yaprakla, damlala, kapasite } from '../../js/yaprak-yaz.js';

const DİZİN = process.argv[2] ?? fileURLToPath(new URL('./onizleme', import.meta.url));
mkdirSync(DİZİN, { recursive: true });

// ---- PNG: gri tonlu (nokta başına 8 bit) ya da iki renkli (1 bit); 0 siyah, 255 beyaz
function png(ad, { en, boy, gri }, bit = 8) {
  const satır = Math.ceil(en * bit / 8), ham = Buffer.alloc((satır + 1) * boy);
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) {
    const v = gri[y * en + x], p = y * (satır + 1) + 1;
    if (bit === 8) ham[p + x] = v; else if (v > 127) ham[p + (x >> 3)] |= 128 >> (x & 7);
  }
  const parça = (tür, veri) => {
    const b = Buffer.alloc(12 + veri.length);
    b.writeUInt32BE(veri.length, 0); b.write(tür, 4, 'latin1'); veri.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + veri.length)), 8 + veri.length);
    return b;
  };
  const baş = Buffer.alloc(13);
  baş.writeUInt32BE(en, 0); baş.writeUInt32BE(boy, 4); baş[8] = bit;
  const imza = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  writeFileSync(join(DİZİN, ad), Buffer.concat([imza, parça('IHDR', baş), parça('IDAT', deflateSync(ham, { level: 9 })), parça('IEND', Buffer.alloc(0))]));
  console.log(ad.padEnd(24), `${en} × ${boy}`);
}

const kes = ({ en, gri }, x0, y0, g, b) => {
  const c = new Uint8Array(g * b);
  for (let y = 0; y < b; y++) c.set(gri.subarray((y0 + y) * en + x0, (y0 + y) * en + x0 + g), y * g);
  return { en: g, boy: b, gri: c };
};

// ---- resmin kendisi; kat = 2: iki kat büyük, kenarları yumuşatılmış
function resim(ölçek, kat = 1, çizim = ÇİZİM) {
  const en = Math.round(EN * ölçek / 256) * kat, boy = Math.round(BOY * ölçek / 256) * kat, t = new Uint8Array(en * boy);
  gravür(t, en, boy, ölçek * kat, çizim);
  const W = en / kat | 0, H = boy / kat | 0, gri = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let j = 0; j < kat; j++) for (let i = 0; i < kat; i++) v += t[(y * kat + j) * en + x * kat + i];
    gri[y * W + x] = 255 - Math.round(v / kat / kat);
  }
  return { en: W, boy: H, gri };
}

// ---- kâğıt: 210 × 297 mm; her noktada mürekkebin örttüğü alan, 0 … 1
function kâğıt(ppm) {
  const en = 210 * ppm, boy = 297 * ppm, alan = new Float32Array(en * boy), ALT = 4;
  const damla = (mx, my, çap) => {                                       // 1/100 mm; eksi çap kâğıt rengi
    const x = mx * ppm / 100, y = my * ppm / 100, r = Math.abs(çap) * ppm / 200;
    for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) {
      let n = 0;
      for (let k = 0; k < ALT * ALT; k++) n += Math.hypot(i + (k % ALT + .5) / ALT - x, j + ((k / ALT | 0) + .5) / ALT - y) < r;
      const p = j * en + i, a = n / ALT / ALT;
      alan[p] = çap > 0 ? 1 - (1 - alan[p]) * (1 - a) : alan[p] * (1 - a);
    }
  };
  let s = 703927;                                                        // örnek veri (yaprağın maskesinden başka bir dizi)
  const veri = Uint8Array.from({ length: kapasite().yuk * 3 }, () => (s = Math.imul(s, 1103515245) + 12345 & 0x7fffffff) >> 16);
  const sol = (21000 - EN * 28) / 2, üst = (29700 - BOY * 28) / 2;
  yaprakla(veri).forEach((yaprak, no) => {
    const gx = (no & 1) * 362, gy = (no >> 1) * 474;                      // 341 + 21, 453 + 21 göze
    const d = damlala(yaprak, { koyuluk: (x, y) => koyuluk(gx + x, gy + y), ox: sol + gx * 28, oy: üst + gy * 28 });
    for (let i = 0; i < d.length; i += 3) damla(d[i], d[i + 1], d[i + 2]);
  });
  return { en, boy, alan };
}

// Gözün uzaktan gördüğü: ışık doğrusal ortalanır, sonra ekranın eğrisine çevrilir.
function uzaktan({ en, boy, alan }, W) {
  const H = Math.round(boy * W / en), top = new Float64Array(W * H), n = new Float64Array(W * H);
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) {
    const p = Math.floor((y + .5) * H / boy) * W + Math.floor((x + .5) * W / en);
    top[p] += alan[y * en + x]; n[p]++;
  }
  const gri = Uint8Array.from(top, (v, p) => {
    const ışık = 1 - .94 * v / n[p];
    return Math.round(255 * (ışık <= .0031308 ? 12.92 * ışık : 1.055 * ışık ** (1 / 2.4) - .055));
  });
  return { en: W, boy: H, gri };
}

// (a) resmin kendisi
png('gravur.png', resim(256));
png('gravur-buyuk.png', resim(512, 2));

// (b) kâğıttaki hâli: bütün A4 ve bire bir parçalar (10 nokta/mm)
const A4 = kâğıt(10), düz = { en: A4.en, boy: A4.boy, gri: Uint8Array.from(A4.alan, v => 255 - Math.round(v * 255)) };
png('kagit.png', uzaktan(A4, 1050));
png('kagit-goz.png', kes(düz, 430, 1080, 900, 900));
png('kagit-manto.png', kes(düz, 500, 180, 900, 900));
png('kagit-kule.png', kes(düz, 120, 1500, 900, 900));
png('kagit-yazi.png', kes(düz, 1000, 1950, 900, 900));

// (c) üç metreden: A4'ün eni 4 derece tutar, göz bir derecede 60 nokta ayırır
png('kagit-uzaktan.png', uzaktan(A4, 240));

// (d) ekran ve simge boyları, 1 bit
const eşik = r => ({ ...r, gri: r.gri.map(v => v > 127 ? 255 : 0) });
png('ekran-360x474.png', eşik(resim(131)), 1);
// Yalnızca üst bölüm: kuleler ve uçan adam yarım kalacağına hiç çizilmez.
const üstte = ÇİZİM.split('\n').filter(s => (s.charCodeAt(3) - 35) * 91 + s.charCodeAt(4) - 35 < 1080).join('\n');
png('ekran-360x300.png', kes(eşik(resim(131, 1, üstte)), 0, 0, 360, 300), 1);
for (const s of [SİMGE_96, SİMGE_48, SİMGE_24]) {
  png(`simge-${eni(s)}.png`, { en: eni(s), boy: s.length, gri: Uint8Array.from(s.join(''), h => h === '#' ? 0 : 255) }, 1);
}
writeFileSync(join(DİZİN, 'simge.svg'), svg(SİMGE_96, 3));
