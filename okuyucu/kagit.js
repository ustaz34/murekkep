// Kâğıt: bilgisayarın basılı hâli.
//
// Kapaktaki kâğıt bir resim değildir: gömülü bilgisayar yapraklara dizilir, her gözesine
// gravürün o yerdeki koyuluğu kadar iri bir damla konur. Yani bu sayfadaki noktalar da okunabilir.
// Damlalar bir haritada tutulur: her göze için damlanın çapı (1/100 mm), boşsa 0.
//
// biçim, matbaanın kâğıdı nasıl dizdiğidir (kaynak/matbaa.kalem): { m, n, p, göze, ara, sol, üst };
// sol ve üst, ilk gözenin ortasının kâğıttaki yeridir. Birim hep 1/100 mm.
import { kapasite, izgara, kunyeSozcugu, yaprakla, damlala } from '../js/yaprak-yaz.js';
import { gravür, EN as GRAVÜR_ENİ } from '../veri/gravur/gravur.mjs';
import { dikdörtgen } from './izdusum.js';

export const KÂĞIT_ENİ = 21000, KÂĞIT_BOYU = 29700;

export const haritaBoyu = ({ m, n, ara }) => ({ en: 2 * (28 * m + 5) + ara, boy: 2 * (28 * n + 5) + ara });

// Yaprağın haritadaki yeri (göze)
export const yaprakYeri = ({ m, n, ara }, no) => [(no & 1) * (28 * m + 5 + ara), (no >> 1) * (28 * n + 5 + ara)];

// Bir yaprağın kâğıttaki dört köşesi, kâğıdın enine ve boyuna oranla
export function yaprakKöşeleri(biçim, no) {
  const { m, n, göze, sol, üst } = biçim, [x, y] = yaprakYeri(biçim, no), S = 28 * m + 5, T = 28 * n + 5;
  return dikdörtgen(S, T).map(([a, b]) => ({ x: (sol + (x + a - 0.5) * göze) / KÂĞIT_ENİ, y: (üst + (y + b - 0.5) * göze) / KÂĞIT_BOYU }));
}

// Matbaa bilgisayarı hep üç veri yaprağıyla bir eşliğe böler; yaprakla() ise ancak gerektiği
// kadarına. Boş yer 0 ile doldurulur, künyelere verinin kendi boyu ile özeti konur.
function kâğıdaBöl(veri, { m, n, p }) {
  const dolu = new Uint8Array(3 * kapasite(m, n, p).yuk);
  // Geliştirirken gömülen ham görüntü kâğıda sığmaz; bir parçası onun yerini tutar.
  if (veri.length > dolu.length) veri = veri.slice(veri.length - dolu.length);
  dolu.set(veri);
  const [{ kunye: { uzunluk, crc } }] = yaprakla(veri, { m, n, p, eslik: 0 }), { kunyeYeri } = izgara(m, n);
  return yaprakla(dolu, { m, n, p }).map((yaprak) => {
    const künye = kunyeSozcugu(Object.assign(yaprak.kunye, { uzunluk, crc }));
    kunyeYeri.forEach((göze, i) => { yaprak.gozeler[göze] = künye[i >> 3] >> (i & 7) & 1; });
    return yaprak;
  });
}

// Dört yaprağın kâğıttaki damlaları: yaprak başına bir [x, y, çap, …] dizisi. Bunlar matbaanın
// bastığı damlaların ta kendisidir. Yavaştır.
export function yapraklarıDiz(veri, biçim) {
  const { göze, sol, üst } = biçim, { en, boy } = haritaBoyu(biçim), koyuluk = new Uint8Array(en * boy);
  gravür(koyuluk, en, boy, Math.floor(en * 256 / GRAVÜR_ENİ));
  return kâğıdaBöl(veri, biçim).map((yaprak) => {
    const [x0, y0] = yaprakYeri(biçim, yaprak.no), kenar = (baş, g) => baş + g * göze - (göze >> 1);
    return damlala(yaprak, { adim: göze, ox: kenar(sol, x0), oy: kenar(üst, y0), koyuluk: (x, y) => koyuluk[(y0 + y) * en + x0 + x] });
  });
}

// veri → { çap: harita, adet: damla sayısı }. İşçide çağrılır.
export function kâğıdıDiz(veri, biçim) {
  const { göze, sol, üst } = biçim, { en, boy } = haritaBoyu(biçim), çap = new Uint8Array(en * boy);
  let adet = 0;
  for (const d of yapraklarıDiz(veri, biçim)) {
    adet += d.length / 3;
    // İlk 12 damla köşelerdeki gözlerdir; onlar ayrıca çizilir.
    for (let i = 36; i < d.length; i += 3) çap[(d[i + 1] - üst) / göze * en + (d[i] - sol) / göze] = d[i + 2];
  }
  return { çap, adet };
}

const doğrusal = (v) => (v / 255) ** 2.2;

// Kâğıdın bir bölümünü çizer. üstlük: yaprakların dışındaki damlalar (x, y, çap üçlüleri).
// ölçek: 1/100 mm başına aygıt noktası; (x0, y0): çizilen resmin sol üst köşesi (aygıt noktası).
// Küçük boylarda damlalar gözün gördüğü gibi griye karışır.
export function kâğıdıÇiz({ çap, üstlük = [] }, biçim, { en, boy, ölçek, x0 = 0, y0 = 0, kâğıt, mürekkep }) {
  const { m, n, göze, sol, üst } = biçim, harita = haritaBoyu(biçim), örtü = new Float32Array(en * boy);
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
  const yer = (g, baş) => (baş + g * göze) * ölçek;
  const ilk = (v, baş) => Math.max(0, Math.floor((v / ölçek - baş) / göze) - 1);
  const x1 = ilk(x0, sol), x2 = Math.min(harita.en, ilk(x0 + en, sol) + 4);
  const y1 = ilk(y0, üst), y2 = Math.min(harita.boy, ilk(y0 + boy, üst) + 4);
  for (let y = y1; y < y2; y++) {
    for (let x = x1, p = y * harita.en + x1; x < x2; x++, p++) {
      if (çap[p]) koy(yer(x, sol) - x0, yer(y, üst) - y0, çap[p] * ölçek / 2, true);
    }
  }
  for (let i = 0; i < üstlük.length; i += 3) koy(üstlük[i] * ölçek - x0, üstlük[i + 1] * ölçek - y0, Math.abs(üstlük[i + 2]) * ölçek / 2, üstlük[i + 2] > 0);
  for (let no = 0; no < 4; no++) {
    const [x, y] = yaprakYeri(biçim, no);
    for (const b of [7, 28 * n - 3]) for (const a of [7, 28 * m - 3]) {
      for (const ç of [15, -75 / 7, 45 / 7]) koy(yer(x + a, sol) - x0, yer(y + b, üst) - y0, Math.abs(ç) * göze * ölçek / 2, ç > 0);
    }
  }

  // Işık miktarları karıştırılır, sonra ekranın diline çevrilir.
  const renk = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let v = 0xff000000;
    for (let b = 0; b < 24; b += 8) {
      const k = doğrusal(kâğıt >> b & 255), s = doğrusal(mürekkep >> b & 255);
      v |= Math.round(255 * (k + (s - k) * i / 255) ** (1 / 2.2)) << b;
    }
    renk[i] = v >>> 0;
  }
  const resim = new ImageData(en, boy), nokta = new Uint32Array(resim.data.buffer);
  for (let i = 0; i < örtü.length; i++) nokta[i] = renk[örtü[i] >= 1 ? 255 : örtü[i] * 255 | 0];
  return resim;
}
