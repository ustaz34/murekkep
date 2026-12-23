// Kâğıt: bilgisayarın basılı hâli.
//
// Kapaktaki kâğıt bir resim değildir: gömülü bilgisayar yapraklara dizilir, her gözesine
// gravürün o yerdeki koyuluğu kadar iri bir damla konur. Yani bu sayfadaki noktalar da okunabilir.
// Damlalar bir haritada tutulur: her göze için damlanın çapı (1/100 mm), boşsa 0.
import { yaprakla, damlala } from '../js/yaprak-yaz.js';
import { koyuluk } from '../veri/gravur/gravur.mjs';

export const ADIM = 28;                       // bir göze, 1/100 mm
export const KÂĞIT_ENİ = 21000, KÂĞIT_BOYU = 29700;
export const ARA = 21;                        // yaprakların arası, göze
export const HARİTA_ENİ = 2 * 341 + ARA, HARİTA_BOYU = 2 * 453 + ARA;
export const SOL = (KÂĞIT_ENİ - HARİTA_ENİ * ADIM) / 2, ÜST = 1870;
const GÖZ_ÇAPLARI = [[420, 1], [300, 0], [180, 1]];

// Yaprağın haritadaki yeri (göze)
export const yaprakYeri = (no) => [(no & 1) * (341 + ARA), (no >> 1) * (453 + ARA)];

// veri → { çap: harita, adet: damla sayısı }. Yavaştır; işçide çağrılır.
export function kâğıdıDiz(veri) {
  const çap = new Uint8Array(HARİTA_ENİ * HARİTA_BOYU);
  let adet = 0;
  yaprakla(veri).slice(0, 4).forEach((yaprak, no) => {
    const [x0, y0] = yaprakYeri(no);
    const d = damlala(yaprak, { adim: ADIM, koyuluk: (x, y) => koyuluk(x0 + x, y0 + y) });
    adet += d.length / 3;
    for (let i = 36; i < d.length; i += 3) {                 // ilk 12 damla köşelerdeki gözlerdir
      çap[(y0 + Math.floor(d[i + 1] / ADIM)) * HARİTA_ENİ + x0 + Math.floor(d[i] / ADIM)] = d[i + 2];
    }
  });
  return { çap, adet };
}

// Köşe gözlerinin haritadaki gözeleri: [x, y, …]
export const GÖZLER = [0, 1, 2, 3].flatMap((no) => {
  const [x, y] = yaprakYeri(no);
  return [[7, 7], [333, 7], [7, 445], [333, 445]].map(([a, b]) => [x + a, y + b]);
});

const doğrusal = (v) => (v / 255) ** 2.2;

// Kâğıdın bir bölümünü çizer. ölçek: 1/100 mm başına aygıt noktası; (x0, y0): çizilen resmin sol
// üst köşesi (aygıt noktası). Küçük boylarda damlalar gözün gördüğü gibi griye karışır.
export function kâğıdıÇiz({ çap }, { en, boy, ölçek, x0 = 0, y0 = 0, kâğıt, mürekkep }) {
  const örtü = new Float32Array(en * boy);
  const koy = (x, y, r, siyah) => {
    if (x < -r - 1 || y < -r - 1 || x > en + r + 1 || y > boy + r + 1) return;
    if (r < 1.3 && siyah) {
      // Damla bir iki noktadan küçük: alanı komşu dört noktaya bölüştürülür.
      const alan = Math.PI * r * r, X = Math.floor(x - 0.5), Y = Math.floor(y - 0.5), u = x - 0.5 - X, v = y - 0.5 - Y, p = Y * en + X;
      if (X < 0 || Y < 0 || X >= en - 1 || Y >= boy - 1) return;
      örtü[p] += alan * (1 - u) * (1 - v); örtü[p + 1] += alan * u * (1 - v);
      örtü[p + en] += alan * (1 - u) * v; örtü[p + en + 1] += alan * u * v;
      return;
    }
    const xa = Math.max(0, Math.floor(x - r - 1)), xb = Math.min(en - 1, Math.ceil(x + r + 1));
    for (let b = Math.max(0, Math.floor(y - r - 1)); b <= Math.min(boy - 1, Math.ceil(y + r + 1)); b++) {
      for (let a = xa, p = b * en + xa; a <= xb; a++, p++) {
        const k = r + 0.5 - Math.hypot(a + 0.5 - x, b + 0.5 - y);
        if (k <= 0) continue;
        if (!siyah) örtü[p] *= Math.max(0, 1 - k);
        else if (örtü[p] < k) örtü[p] = Math.min(1, k);
      }
    }
  };
  const yer = (g, baş) => (baş + g * ADIM + ADIM / 2) * ölçek;
  const ilk = (v, baş) => Math.max(0, Math.floor((v / ölçek - baş) / ADIM) - 1);
  const x1 = ilk(x0, SOL), x2 = Math.min(HARİTA_ENİ, ilk(x0 + en, SOL) + 3);
  const y1 = ilk(y0, ÜST), y2 = Math.min(HARİTA_BOYU, ilk(y0 + boy, ÜST) + 3);
  for (let y = y1; y < y2; y++) {
    for (let x = x1, p = y * HARİTA_ENİ + x1; x < x2; x++, p++) {
      if (çap[p]) koy(yer(x, SOL) - x0, yer(y, ÜST) - y0, çap[p] * ölçek / 2, 1);
    }
  }
  for (const [x, y] of GÖZLER) for (const [ç, siyah] of GÖZ_ÇAPLARI) koy(yer(x, SOL) - x0, yer(y, ÜST) - y0, ç * ölçek / 2, siyah);

  // Işık miktarları karıştırılır, sonra ekranın diline çevrilir.
  const renk = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let v = 0xff000000;
    for (let b = 0; b < 24; b += 8) {
      const k = doğrusal(kâğıt >> b & 255), m = doğrusal(mürekkep >> b & 255);
      v |= Math.round(255 * (k + (m - k) * i / 255) ** (1 / 2.2)) << b;
    }
    renk[i] = v >>> 0;
  }
  const resim = new ImageData(en, boy), nokta = new Uint32Array(resim.data.buffer);
  for (let i = 0; i < örtü.length; i++) nokta[i] = renk[örtü[i] >= 1 ? 255 : örtü[i] * 255 | 0];
  return resim;
}
