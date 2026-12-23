#!/usr/bin/env node
// Okuyucunun adresini kâğıda koyar: kaynak/matbaa.kalem içindeki Adres ve Karekod metinlerini
// yeniden yazar. Depoyu başka bir yerde yayımlayan yalnızca bunu çalıştırıp kâğıdı yeniden basar.
//
//   node araclar/adres.mjs https://kullanici.github.io/murekkep/
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rsKodla } from '../js/gf.js';

const SAYISAL = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
// Sürüm 2 (25 × 25), L düzeyi: 34 veri + 10 onarım baytı. Sürüm 3 (29 × 29): 55 + 15.
const SÜRÜMLER = [null, null, { en: 25, veri: 34, onarım: 10, hiza: 18 }, { en: 29, veri: 55, onarım: 15, hiza: 22 }];

// Adresi iki parçada kodlar: alan adı büyük harfe çevrilebilir (sık kod), yol çevrilemez.
function bitler(adres) {
  const [, baş, son] = adres.match(/^(https?:\/\/[^/]+\/?)(.*)$/);
  const b = []; const koy = (v, n) => { for (let i = n - 1; i >= 0; i--) b.push(v >> i & 1); };
  const s = [...baş.toUpperCase()].map((h) => SAYISAL.indexOf(h));
  koy(2, 4); koy(s.length, 9);
  for (let i = 0; i + 1 < s.length; i += 2) koy(s[i] * 45 + s[i + 1], 11);
  if (s.length & 1) koy(s.at(-1), 6);
  if (son) { const y = Buffer.from(son); koy(4, 4); koy(y.length, 8); for (const x of y) koy(x, 8); }
  return b;
}

// Karekodun noktaları: satır satır 0/1.
export function karekod(adres) {
  const b = bitler(adres), no = SÜRÜMLER.findIndex((s) => s && s.veri * 8 >= b.length);
  if (no < 0) throw new Error('adres karekoda sığmıyor: ' + adres);
  const { en, veri, onarım, hiza } = SÜRÜMLER[no];
  for (let i = 0; i < 4 && b.length < veri * 8; i++) b.push(0);
  while (b.length & 7) b.push(0);
  for (let d = 0xec; b.length < veri * 8; d ^= 0xec ^ 0x11) for (let i = 7; i >= 0; i--) b.push(d >> i & 1);
  const bayt = new Uint8Array(veri); b.forEach((x, i) => { bayt[i >> 3] |= x << (7 - (i & 7)); });
  const hepsi = [...bayt, ...rsKodla(bayt, onarım)];

  const kare = Array.from({ length: en }, () => new Array(en).fill(null));
  const göz = (x, y) => { for (let j = -1; j < 8; j++) for (let i = -1; i < 8; i++) if (kare[y + j]?.[x + i] !== undefined) { const u = Math.max(Math.abs(i - 3), Math.abs(j - 3)); kare[y + j][x + i] = +(u !== 2 && u < 4); } };
  göz(0, 0); göz(en - 7, 0); göz(0, en - 7);
  for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) kare[hiza + j][hiza + i] = +(Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < en - 8; i++) kare[6][i] = kare[i][6] = +!(i & 1);
  const biçimYeri = [];                                      // 15 bitlik biçim bilgisi, iki kez
  for (let i = 0; i < 15; i++) {
    const a = i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8], c = i < 8 ? [en - 1 - i, 8] : [8, en - 15 + i];
    biçimYeri.push([a, c]); kare[a[1]][a[0]] = kare[c[1]][c[0]] = 0;
  }
  kare[en - 8][8] = 1;
  const boş = [];
  for (let x = en - 1, yukarı = true; x > 0; x -= 2, yukarı = !yukarı) {
    if (x === 6) x--;
    for (let k = 0; k < en; k++) for (const i of [x, x - 1]) { const y = yukarı ? en - 1 - k : k; if (kare[y][i] === null) boş.push([i, y]); }
  }
  const maskeler = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + (x / 3 | 0)) % 2,
    (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  let en_iyi = null;
  maskeler.forEach((maske, no) => {
    const k = kare.map((s) => s.slice());
    boş.forEach(([x, y], i) => { k[y][x] = (hepsi[i >> 3] >> (7 - (i & 7)) & 1) ^ +!maske(x, y); });
    let f = 1 << 3 | no, d = f << 10;                        // L düzeyi = 01; BCH(15, 5)
    for (let i = 14; i > 9; i--) if (d >> i & 1) d ^= 0x537 << (i - 10);
    f = (f << 10 | d) ^ 0x5412;
    biçimYeri.forEach(([a, c], i) => { k[a[1]][a[0]] = k[c[1]][c[0]] = f >> i & 1; });
    const ceza = cezası(k);
    if (!en_iyi || ceza < en_iyi.ceza) en_iyi = { k, ceza };
  });
  return en_iyi.k;
}

function cezası(k) {
  const n = k.length; let c = 0, koyu = 0;
  for (const al of [(i, j) => k[i][j], (i, j) => k[j][i]]) for (let i = 0; i < n; i++) {
    let s = '';
    for (let j = 0; j < n; j++) s += al(i, j);
    for (const r of s.match(/0+|1+/g)) if (r.length > 4) c += r.length - 2;
    for (const d of ['10111010000', '00001011101']) for (let j = s.indexOf(d); j >= 0; j = s.indexOf(d, j + 1)) c += 40;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    koyu += k[y][x];
    if (x && y && k[y][x] === k[y - 1][x] && k[y][x] === k[y][x - 1] && k[y][x] === k[y - 1][x - 1]) c += 3;
  }
  return c + 10 * Math.floor(Math.abs(koyu * 100 / n / n - 50) / 5);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const adres = process.argv[2];
  if (!/^https?:\/\/./.test(adres ?? '')) { console.error('kullanım: node araclar/adres.mjs https://…'); process.exit(1); }
  const kare = karekod(adres), b = kare.flat();
  // Her harf beş nokta: "0" + 0..31
  let m = ''; for (let i = 0; i < b.length; i += 5) m += String.fromCharCode(48 + b.slice(i, i + 5).reduce((a, x, k) => a | x << k, 0));
  const yol = new URL('../kaynak/matbaa.kalem', import.meta.url), eski = readFileSync(yol, 'utf8');
  const yeni = eski.replace(/^Adres = ".*"$/m, () => `Adres = "${adres.replace(/^https?:\/\//, '').replace(/\/$/, '')}"`)
    .replace(/^Karekod = ".*"$/m, () => `Karekod = "${m}"`).replace(/KAREKOD_ENİ = \d+/, `KAREKOD_ENİ = ${kare.length}`);
  writeFileSync(yol, yeni);
  console.log(kare.map((s) => s.map((x) => x ? '██' : '  ').join('')).join('\n'));
  console.log(yeni === eski ? 'değişiklik yok' : 'kaynak/matbaa.kalem yenilendi');
}
