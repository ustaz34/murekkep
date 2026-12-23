// Gravürün eskizi: fırça darbeleri, arkadan öne doğru. Çalıştırılınca darbeleri tek bir dizgiye
// çevirip gravur.mjs dosyasındaki ÇİZİM değişkenine yazar:  node veri/gravur/eskiz.mjs
//
// Darbe = [malzeme, noktalar, ayna mı]. Noktalar x, y, yarı genişlik üçlüleridir (birim: göze;
// tuval 703 × 927, sol üst köşe 0,0). Eğri her noktanın üstünden geçer. Aynalı darbe, dikey
// eksenin (x = 351) öbür yanına da çizilir.

import { readFileSync, writeFileSync } from 'node:fs';

const BOŞ = 0, DÜZ = 1, KUBBE = 2, GÖZ = 3, KOL = 4, KOLSOL = 5, KOLSAĞ = 6, YÜZGEÇ = 7, MANTO = 8, UÇ = 9, YAPRAK = 10, KAPAK = 11, TÜY = 12;
const darbeler = [];
const çek = (malzeme, noktalar, ayna = 0) => darbeler.push([malzeme, noktalar, ayna]);
const taşı = (x, y, p, ö = 1) => p.map((v, i) => i % 3 === 2 ? v * ö : v * ö + (i % 3 ? y : x));

// ---- yüzgeçler: mantonun iki yanında dalgalanan saçak
const gövde = p => p.map((v, i) => i % 3 === 0 ? 351 + (v - 351) * .9 : i % 3 === 1 ? 345 + (v - 340) * .9 : v * .9);
çek(YÜZGEÇ, gövde([343, 38, 14, 302, 32, 37, 244, 64, 44, 205, 119, 46, 187, 190, 48, 185, 256, 46, 202, 316, 37, 232, 352, 15]), 1);

// ---- iki uzun dokunaç: biri yazı ucu, öteki yaprak tutar
çek(UÇ, [110, 268, 9, 111, 246, 15, 108, 215, 23, 100, 178, 23, 86, 142, 13, 76, 118, 5, 68, 100, 0]);
çek(YAPRAK, [591, 268, 5, 592, 250, 8, 594, 230, 19, 602, 194, 30, 614, 156, 25, 626, 122, 12, 634, 94, 0]);
çek(KOL, [262, 462, 9, 206, 504, 11, 132, 500, 12, 76, 454, 11, 58, 390, 10, 76, 330, 10, 104, 290, 12, 110, 262, 14, 110, 252, 11, 110, 246, 0], 1);

// ---- hilal
{
  const p = [];
  for (const a of [-115, -78, -38, 0, 38, 78, 115]) {
    const w = 7.6 * Math.cos(a * Math.PI / 230), t = (a + 22) * Math.PI / 180;
    p.push(135 + (28 - w) * Math.cos(t), 62 + (28 - w) * Math.sin(t), w);
  }
  çek(BOŞ, p);
}

// ---- sekiz kol, sekiz harf: her kol "mürekkep"in bir harfini yazar
const K = 7.5, İ = 1.6;                    // harflerin kalın ve ince yarı genişliği
const HARF = {
  m: [0, -66, İ, 1, -44, K, 0, -4, K, 0, 0, 0, 2, -14, İ, 8, -42, İ, 20, -60, 4, 33, -54, K, 35, -30, K, 34, -4, K, 34, 0, 0, 36, -14, İ, 42, -42, İ, 55, -60, 4, 68, -54, K, 70, -28, K, 70, -10, K, 78, 0, 5, 92, -10, İ],
  u: [0, -62, 3, 2, -40, K, 1, -18, K, 8, -2, 6, 22, -2, 3, 36, -22, İ, 44, -60, İ, 44, -40, K, 43, -14, K, 51, 0, 5, 66, -12, İ],
  r: [0, -64, 3, 2, -40, K, 1, -4, K, 1, 0, 0, 3, -16, İ, 10, -44, İ, 22, -61, 4, 34, -58, 7, 36, -50, 5],
  e: [-8, -72, İ, -6, -44, İ, 2, -30, İ, 18, -36, İ, 27, -50, 3, 20, -61, 4, 6, -54, 6, -3, -30, K, 3, -7, K, 18, 0, 5, 36, -12, İ],
  k: [0, -88, K, 0, -44, K, 0, -4, K, 0, 0, 0, 2, -18, İ, 12, -46, İ, 28, -61, 4, 36, -52, 6, 26, -37, 4, 10, -32, İ, 22, -25, 5, 30, -8, K, 40, 0, 5, 54, -10, İ],
  p: [2, -70, 3, 2, -40, K, 0, 4, K, -1, 48, K, -1, 52, 0, 2, 10, İ, 8, -36, İ, 24, -61, 4, 42, -54, K, 48, -30, K, 40, -6, 6, 24, 1, 4, 10, -6, İ],
};
const TABAN = 846;
const harf = (h, x) => HARF[h].map((v, i) => i % 3 === 0 ? x + v - HARF[h][i + 1] * .14 : i % 3 === 1 ? TABAN + v : v);
const kol = (malzeme, p, h, x) => çek(malzeme, [...p, ...harf(h, x)]);
kol(KOLSOL, [284, 446, 10, 222, 476, 26, 140, 506, 27, 74, 562, 23, 50, 638, 16, 68, 696, 10, 102, 704, 7, 118, 680, 5, 102, 658, 3, 76, 672, 2, 58, 718, 2, 53, 752, 2], 'm', 55);
kol(KOLSAĞ, [418, 446, 10, 480, 476, 26, 562, 506, 27, 630, 562, 23, 653, 636, 16, 636, 692, 10, 602, 700, 7, 586, 676, 5, 602, 655, 3, 626, 670, 2, 634, 712, 2, 612, 752, 2], 'p', 589);
kol(KOL, [300, 412, 10, 264, 486, 27, 228, 570, 24, 208, 650, 15, 207, 704, 7, 203, 734, 3, 193, 764, 2], 'u', 163);
kol(KOL, [402, 412, 10, 438, 486, 27, 474, 570, 24, 492, 650, 15, 490, 704, 7, 516, 744, 2], 'e', 533);
kol(KOL, [322, 380, 9, 298, 444, 25, 276, 540, 25, 266, 630, 18, 276, 696, 9, 278, 736, 3], 'r', 241);
kol(KOL, [380, 380, 9, 404, 444, 25, 426, 540, 25, 440, 630, 18, 454, 690, 9], 'k', 457);
kol(KOL, [345, 338, 4, 335, 404, 20, 324, 506, 24, 318, 607, 20, 326, 690, 9, 320, 740, 3], 'e', 301);
kol(KOL, [357, 338, 4, 367, 404, 20, 378, 506, 24, 384, 607, 20, 386, 690, 9], 'k', 388);
for (const x of [176, 218]) çek(DÜZ, [x, 745, 0, x - 2, 753, 5, x - 3, 760, 7, x - 4, 766, 0]);

// ---- sol kolun altında Galata Kulesi, sağ kolun altında Kız Kulesi
const kule = (malzeme, p) => çek(malzeme, taşı(146, 684, p, .93));
kule(DÜZ, [0, -132, 1, 0, -120, 1]);
kule(KUBBE, [0, -124, 0, 0, -92, 16, 0, -88, 18]);
kule(DÜZ, [0, -88, 13, 0, -76, 13]);
kule(DÜZ, [0, -76, 18, 0, -72, 18]);
kule(DÜZ, [0, -72, 14, 0, -56, 14]);
kule(DÜZ, [0, -56, 17, 0, -52, 17]);
kule(DÜZ, [0, -52, 15, 0, -20, 15, 0, 0, 17]);
for (const a of [-8, 0, 8]) { kule(BOŞ, [a, -86, 1, a, -84, 2, a, -78, 2]); kule(BOŞ, [a, -69, 1, a, -67, 2.6, a, -58, 2.6]); }
kule(BOŞ, [-5, -40, 1.2, -5, -34, 1.2]); kule(BOŞ, [6, -26, 1.2, 6, -20, 1.2]);
const kız = (malzeme, p) => çek(malzeme, taşı(548, 704, p));
kız(DÜZ, [0, -52, 1, 0, -40, 1]);
kız(DÜZ, [0, -42, 0, 0, -38, 4, 0, -34, 5, 0, -27, 4]);
kız(DÜZ, [0, -27, 9, 0, -25, 9]);
kız(DÜZ, [0, -25, 6, 0, -10, 6]);
kız(DÜZ, [0, -11, 19, 0, -9, 17, 0, 0, 17]);
for (const a of [-12, -4, 4, 12]) kız(BOŞ, [a, -6, 1.2, a, -2, 1.2]);
const su = (x, y, r) => çek(DÜZ, [x - r, y, 0, x, y + 2, 3, x + r, y, 0]);
su(146, 688, 34); su(150, 698, 26); su(142, 707, 15);
su(548, 709, 30); su(545, 717, 20); su(550, 725, 10);

// ---- ikisinin arasında uçan adam: Hezarfen
const uçan = (malzeme, p) => {
  const c = Math.cos(-.27), s = Math.sin(-.27), q = [];
  for (let i = 0; i < p.length; i += 3) q.push(560 + (p[i] * c - p[i + 1] * s) * .73, 604 + (p[i] * s + p[i + 1] * c) * .73, p[i + 2] * .73);
  çek(malzeme, q);
};
uçan(TÜY, [5, -10, 3, 16, -14, 8, 32, -20, 14, 50, -20, 14, 68, -8, 2]);
uçan(TÜY, [-68, -8, 2, -50, -20, 14, -32, -20, 14, -16, -14, 8, -5, -10, 3]);
uçan(DÜZ, [-3, 12, 4.5, -7, 24, 4, -5, 37, 3, -9, 51, 2]);
uçan(DÜZ, [4, 12, 4.5, 9, 23, 4, 12, 35, 3, 9, 46, 2]);
uçan(DÜZ, [0, -17, 3, 0, -13, 8, 0, -7, 8, 0, 3, 5, 0, 10, 7, 0, 15, 6]);
uçan(DÜZ, [0, -32, 1, 0, -29, 5, 0, -25, 6, 0, -21, 4, 0, -17, 3]);

// ---- gözler: alt torba, üst kıvrım, ak, W biçimli gözbebeği, kapak, parıltı
const göz = (malzeme, p) => çek(malzeme, taşı(229, 394, p), 1);
göz(KAPAK, [-76, 6, 0, -58, 35, 12, -20, 54, 19, 22, 52, 18, 58, 29, 10, 74, 2, 0]);
göz(KAPAK, [-80, 12, 0, -64, -21, 12, -28, -48, 21, 14, -52, 22, 54, -33, 14, 78, 6, 0]);
göz(GÖZ, [-64, 6, 0, -53, 3, 18, -24, 0, 35, 6, 0, 38, 37, 0, 28, 55, 2, 14, 66, 4, 0]);
göz(DÜZ, [-45, -31, 9, -43, -6, 9, -33, 15, 9, -18, 17, 9, -2, -7, 8, 14, 17, 9, 31, 15, 9, 41, -6, 9, 43, -29, 9]);
göz(DÜZ, [-68, 8, 1, -52, -21, 7, -23, -35, 10, 10, -37, 10, 41, -26, 8, 68, 6, 1]);
göz(BOŞ, [-42, -8, 0, -39, 2, 3, -33, 10, 1]);

// ---- manto
çek(MANTO, gövde([351, 34, 2, 351, 42, 40, 351, 62, 72, 351, 100, 104, 351, 160, 130, 351, 230, 139, 351, 290, 134, 351, 350, 118, 351, 380, 110]));

// ==== dizgiye çevirme ====
// Her sayı bir harftir (0..90; harf kodu 35'ten başlar, 92 atlanır). Darbe: malzeme + 13·ayna,
// nokta sayısı, başlangıç x ve y (yarım göze; ikişer harf), ilk genişlik; sonra her nokta için
// dx, dy, genişlik. Harfler küçük sayılarda ince, büyüklerde kaba ölçer: v harfi yolda
// (v-45)·(|v-45|+14)·10 / 256 göze, genişlikte 4·v² / 256 göze demektir.
const yaz = v => {
  if (!Number.isInteger(v) || v < 0 || v > 90) throw new Error(`sayı harfe sığmıyor: ${v}`);
  return String.fromCharCode(v + 35 + (v > 56 ? 1 : 0));
};
const adım = v => v * (Math.abs(v) + 14) * 10;
function enYakın(uzaklık) {
  let iyi = 0;
  for (let v = -45; v <= 45; v++) if (Math.abs(adım(v) - uzaklık) < Math.abs(adım(iyi) - uzaklık)) iyi = v;
  if (Math.abs(adım(iyi) - uzaklık) > 512) throw new Error(`adım çok uzun: ${uzaklık / 256} göze`);
  return iyi;
}
function çevir([malzeme, p, ayna]) {
  const n = p.length / 3, X = Math.round(p[0] * 2), Y = Math.round(p[1] * 2);
  const w = i => yaz(Math.min(90, Math.round(8 * Math.sqrt(Math.max(0, p[i * 3 + 2])))));
  let d = yaz(malzeme + 13 * ayna) + yaz(n) + yaz(X / 91 | 0) + yaz(X % 91) + yaz(Y / 91 | 0) + yaz(Y % 91) + w(0);
  let x = X * 128, y = Y * 128;
  for (let i = 1; i < n; i++) {
    const dx = enYakın(p[i * 3] * 256 - x), dy = enYakın(p[i * 3 + 1] * 256 - y);
    d += yaz(dx + 45) + yaz(dy + 45) + w(i);
    x += adım(dx); y += adım(dy);
  }
  return d;
}

const dizgi = darbeler.map(çevir).join('');
const yol = new URL('./gravur.mjs', import.meta.url);
const metin = readFileSync(yol, 'utf8');
const yeni = metin.replace(/(\/\/<ÇİZİM\nconst ÇİZİM = ")[^\n]*(";\n\/\/ÇİZİM>)/, (_, a, b) => a + dizgi + b);
if (yeni !== metin) writeFileSync(yol, yeni);
console.log(`${darbeler.length} darbe, ${darbeler.reduce((t, d) => t + d[1].length / 3, 0)} nokta, ${dizgi.length} harf`);
