// Yaprak yazıcı: baytları basılacak noktalara çevirir. Kuralın tamamı belgeler/yaprak.md'dedir.
//
//   yaprakla(veri)      baytlar  → yapraklar (her gözesi 0, 1, GOZ ya da PUL olan ızgaralar)
//   damlala(yaprak)     yaprak   → damla listesi (x, y, çap; 1/100 mm), baskı için
//   yaprakPiksel(yaprak) yaprak  → 1 göze = 1 piksel resim, ekranda göstermek için
//
// Buradaki her hesap tam sayılarladır; Mürekkep'in kendi matbaası aynı sonucu üretir.

import { US, LOG, rsKodla, crc32 } from './gf.js';

export const SURUM = 1;
/** Izgarada veri taşımayan gözelerin işaretleri. */
export const GOZ = 2;
export const PUL = 3;

/** Boyları (m, n) ve onarım baytı p olan bir yaprağın sayıları. */
export function kapasite(m = 12, n = 16, p = 64) {
  const S = 28 * m + 5;
  const T = 28 * n + 5;
  const N = S * T - 4 * 256 - ((m + 1) * (n + 1) - 4) * 25; // veri gözesi
  const C = Math.floor((N - 512) / 8); // gövde baytı
  const B = Math.floor(C / 255); // öbek sayısı
  const k = 255 - p;
  return { S, T, N, C, B, k, yuk: k * B };
}

const izgaralar = new Map();

/**
 * Izgaranın haritası: hangi göze göz, pul, künye ya da gövde? Dönen dizilerdeki yerler
 * `y·S + x` biçimindedir. Sonuç saklanır; değiştirilmemelidir.
 */
export function izgara(m = 12, n = 16) {
  const ad = m * 1000 + n;
  let g = izgaralar.get(ad);
  if (g) return g;
  const { S, T, N } = kapasite(m, n);
  const harita = new Uint8Array(S * T);
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      for (let y = 28 * j; y < 28 * j + 5; y++) harita.fill(PUL, y * S + 28 * i, y * S + 28 * i + 5);
    }
  }
  for (const y0 of [0, T - 16]) {
    for (const x0 of [0, S - 16]) {
      for (let y = y0; y < y0 + 16; y++) harita.fill(GOZ, y * S + x0, y * S + x0 + 16);
    }
  }
  const q = Math.floor(N / 512);
  const kunyeYeri = new Int32Array(512);
  const govdeYeri = new Int32Array(N - 512);
  let sira = 0;
  let g1 = 0;
  for (let yer = 0; yer < S * T; yer++) {
    if (harita[yer]) continue;
    if (sira % q === 0 && sira < 512 * q) kunyeYeri[sira / q] = yer;
    else govdeYeri[g1++] = yer;
    sira++;
  }
  g = { m, n, S, T, N, harita, kunyeYeri, govdeYeri };
  izgaralar.set(ad, g);
  return g;
}

/** Gövde maskesinin ilk `uzunluk` baytı. */
export function maske(uzunluk) {
  const cikti = new Uint8Array(uzunluk);
  let s = 1206;
  for (let i = 0; i < uzunluk; i++) {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    cikti[i] = s >> 16;
  }
  return cikti;
}

/** Künyenin 16 baytı. */
export function kunyeYaz({ tur, no, D, E, p, uzunluk, crc }) {
  const b = new Uint8Array(16);
  b.set([0x4d, 0xdc, SURUM, tur, no, D, E, p]);
  for (let i = 0; i < 4; i++) {
    b[8 + i] = uzunluk >>> (8 * i);
    b[12 + i] = crc >>> (8 * i);
  }
  return b;
}

/** Yaprağa basılan 64 baytlık künye: 16 bayt bilgi, 48 bayt onarım. */
export function kunyeSozcugu(kunye) {
  const b = new Uint8Array(64);
  b.set(kunyeYaz(kunye));
  b.set(rsKodla(b.subarray(0, 16), 48), 16);
  return b;
}

/** 16 bayttan künye; tanınmayan ya da tutarsız künye için null. */
export function kunyeOku(b) {
  if (b[0] !== 0x4d || b[1] !== 0xdc || b[2] !== SURUM) return null;
  const sayi = (i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
  const [tur, no, D, E, p] = b.subarray(3, 8);
  if (D < 1 || E > 2 || no >= D + E || p < 2 || p > 254) return null;
  return { surum: SURUM, tur, no, D, E, p, uzunluk: sayi(8), crc: sayi(12) };
}

function bitleriYaz(gozeler, yerler, baytlar) {
  for (let i = 0; i < yerler.length; i++) gozeler[yerler[i]] = (baytlar[i >> 3] >> (i & 7)) & 1;
}

/** Bir parçayı (k·B bayt) künyesiyle birlikte ızgaraya döker. */
function yaprakKur(parca, kunye, m, n, p) {
  const { S, T, harita, kunyeYeri, govdeYeri } = izgara(m, n);
  const { B, k } = kapasite(m, n, p);
  const gozeler = harita.slice();

  bitleriYaz(gozeler, kunyeYeri, kunyeSozcugu(kunye));

  // Gövdenin j. baytı, (j mod B). öbeğin ⌊j/B⌋. baytıdır.
  const govde = new Uint8Array(Math.ceil(govdeYeri.length / 8));
  govde.set(parca);
  const obek = new Uint8Array(k);
  for (let b = 0; b < B; b++) {
    for (let i = 0; i < k; i++) obek[i] = parca[b + B * i];
    const onarim = rsKodla(obek, p);
    for (let i = 0; i < p; i++) govde[b + B * (k + i)] = onarim[i];
  }
  const ortu = maske(govde.length);
  for (let j = 0; j < govde.length; j++) govde[j] ^= ortu[j];
  bitleriYaz(gozeler, govdeYeri, govde);
  return { no: kunye.no, S, T, gozeler, kunye, m, n };
}

/**
 * Veriyi yapraklara böler. `eslik` kadar (0, 1, 2) eşlik yaprağı sona eklenir; o kadar yaprak
 * yitse bile veri geri gelir.
 */
export function yaprakla(veri, { tur = 0, m = 12, n = 16, eslik = 1, p = 64 } = {}) {
  const { B, yuk } = kapasite(m, n, p);
  if (B < 1) throw new RangeError(`${m} × ${n} boyunda yaprak veri taşıyamaz`);
  if (![0, 1, 2].includes(eslik)) throw new RangeError('eşlik yaprağı sayısı 0, 1 ya da 2 olabilir');
  const D = Math.max(1, Math.ceil(veri.length / yuk));
  if (D + eslik > 255) throw new RangeError('veri 255 yaprağa sığmıyor');

  const parcalar = [];
  for (let i = 0; i < D; i++) {
    const parca = new Uint8Array(yuk);
    parca.set(veri.subarray(i * yuk, (i + 1) * yuk));
    parcalar.push(parca);
  }
  for (let e = 0; e < eslik; e++) {
    // e = 0: XOR (katsayı hep 1), e = 1: Σ α^i · parça_i
    const parca = new Uint8Array(yuk);
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < yuk; j++) if (parcalar[i][j]) parca[j] ^= US[LOG[parcalar[i][j]] + e * i];
    }
    parcalar.push(parca);
  }
  const ortak = { surum: SURUM, tur, D, E: eslik, p, uzunluk: veri.length, crc: crc32(veri) };
  return parcalar.map((parca, no) => yaprakKur(parca, { ...ortak, no }, m, n, p));
}

/**
 * Yaprağın basılacak damlaları: x, y, çap üçlüleri (1/100 mm). Eksi çap, kâğıt renginde
 * (beyaz) damladır; damlalar listedeki sırayla üst üste basılır. Sıra: dört göz (sol üst, sağ
 * üst, sol alt, sağ alt; her biri siyah, beyaz, siyah), pullar (satır satır), veri gözeleri
 * (satır satır).
 *
 * `koyuluk(x, y)`: (x, y) gözesinde resmin koyuluğu, 0 (kâğıt) … 255 (en koyu).
 * `ox, oy`: yaprağın sol üst köşesinin sayfadaki yeri.
 */
export function damlala(yaprak, { adim = 28, koyuluk = () => 128, ox = 0, oy = 0 } = {}) {
  const { S, T, gozeler } = yaprak;
  const { m, n } = boylar(S, T);
  const yarim = adim >> 1;
  let bir = 0;
  for (let i = 0; i < gozeler.length; i++) if (gozeler[i] === 1) bir++;
  const cikti = new Int32Array(3 * (12 + (m + 1) * (n + 1) - 4 + bir));
  let u = 0;
  const damla = (x, y, cap) => {
    cikti[u++] = ox + x * adim + yarim;
    cikti[u++] = oy + y * adim + yarim;
    cikti[u++] = cap;
  };
  for (const y of [7, T - 8]) {
    for (const x of [7, S - 8]) {
      damla(x, y, 15 * adim);
      damla(x, y, -Math.floor((75 * adim) / 7));
      damla(x, y, Math.floor((45 * adim) / 7));
    }
  }
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      if ((i === 0 || i === m) && (j === 0 || j === n)) continue;
      damla(2 + 28 * i, 2 + 28 * j, 3 * adim);
    }
  }
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < S; x++) {
      if (gozeler[y * S + x] !== 1) continue;
      const cap = 18 + Math.floor((13 * koyuluk(x, y)) / 255);
      damla(x, y, Math.floor((cap * adim) / 28));
    }
  }
  return cikti;
}

const boylar = (S, T) => ({ m: (S - 5) / 28, n: (T - 5) / 28 });

/**
 * Yaprağın S × T piksellik resmi: 1 = mürekkep, 0 = kâğıt. Göz ve pul daireleri, merkezi daire
 * içinde kalan pikseller boyanarak çizilir.
 */
export function yaprakPiksel(yaprak) {
  const { S, T, gozeler } = yaprak;
  const resim = new Uint8Array(S * T);
  for (let i = 0; i < resim.length; i++) resim[i] = gozeler[i] === 1 ? 1 : 0;
  // Göz: merkeze uzaklığın karesi d; 196·d, yarıçapı 7,5 / 75/14 / 45/14 olan dairelerle karşılaştırılır.
  for (const y0 of [7, T - 8]) {
    for (const x0 of [7, S - 8]) {
      for (let y = -7; y <= 7; y++) {
        for (let x = -7; x <= 7; x++) {
          const d = 196 * (x * x + y * y);
          resim[(y0 + y) * S + x0 + x] = d <= 2025 || (d > 5625 && d <= 11025) ? 1 : 0;
        }
      }
    }
  }
  const { m, n } = boylar(S, T);
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      if ((i === 0 || i === m) && (j === 0 || j === n)) continue;
      for (let y = 1; y <= 3; y++) resim.fill(1, (28 * j + y) * S + 28 * i + 1, (28 * j + y) * S + 28 * i + 4);
    }
  }
  return resim;
}
