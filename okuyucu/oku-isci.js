// Okuma işçisi: ağır işleri sayfadan ayrı bir iş parçacığında yapar.
//
//   { iş: 'diz', veri, biçim }        → { çap, adet }       kapaktaki kâğıdın damlaları
//   { iş: 'çiz', görünüş }            → { resim }           o kâğıdın istenen boydaki resmi
//   { iş: 'izle', resim, en, boy }    → { dörtlüler, göze } gözleri bulur, hızlıdır: canlı çerçeve
//   { iş: 'baştan', tür }             → {}                  yeni bir okumaya başlar
//   { iş: 'oku', resim, en, boy, canlı } → { yapraklar, ilerleme, veri }  yaprakları çözer, biriktirir
//
// resim bir ImageBitmap ya da RGBA baytlarıdır. İletideki "no" yanıtta geri döner.
import { yapraklariBul, Toplayici, _ic } from '../js/yaprak-oku.js';
import { izgara, kapasite, maske, kunyeYaz, yaprakPiksel } from '../js/yaprak-yaz.js';
import { rsKodla } from '../js/gf.js';
import { kâğıdıDiz, kâğıdıÇiz } from './kagit.js';
import { izdüşüm, uygula, dikdörtgen } from './izdusum.js';

let tuval = null, çizer = null;

function griyeÇevir(resim, en, boy) {
  if (typeof ImageBitmap !== 'undefined' && resim instanceof ImageBitmap) {
    tuval ??= new OffscreenCanvas(en, boy);
    if (tuval.width !== en || tuval.height !== boy || !çizer) {
      tuval.width = en;
      tuval.height = boy;
      çizer = tuval.getContext('2d', { willReadFrequently: true, alpha: false });
    }
    çizer.drawImage(resim, 0, 0, en, boy);
    resim.close();
    resim = çizer.getImageData(0, 0, en, boy).data;
  }
  const r = new Uint8Array(resim.buffer ?? resim), gri = new Uint8Array(en * boy);
  for (let i = 0, p = 0; i < gri.length; i++, p += 4) gri[i] = r[p] + 2 * r[p + 1] + r[p + 2] + 2 >> 2;
  return gri;
}

// ---------------------------------------------------------------- izleme

// Yaprağın dört gözünün merkezlerinden, köşelerini kestirir.
function köşeler(gözler, m, n) {
  const S = 28 * m + 5, T = 28 * n + 5;
  const H = izdüşüm([[7.5, 7.5], [S - 7.5, 7.5], [S - 7.5, T - 7.5], [7.5, T - 7.5]], gözler);
  return dikdörtgen(S, T).map(([x, y]) => uygula(H, x, y));
}

function izle(gri, en, boy) {
  const gözler = _ic.gozleriBul(_ic.piramitKur(gri, en, boy), 0);
  const kullanılan = new Set(), dörtlüler = [];
  for (const t of _ic.taslaklariBul(gözler, {})) {
    if (t.puan > 5 || t.koseler.some((k) => k < 0 || kullanılan.has(k))) continue;
    t.koseler.forEach((k) => kullanılan.add(k));
    const [a, b, c, d] = t.koseler.map((k) => gözler[k]);
    dörtlüler.push({ köşeler: köşeler([a, b, d, c], t.m, t.n), m: t.m, n: t.n });
  }
  // Bir göze kaç piksel: uzaklığın ölçüsü (bir modül 15/7 gözedir)
  const ö = gözler.map((g) => g.u * 7 / 15).sort((a, b) => a - b);
  return { dörtlüler, gözSayısı: gözler.length, göze: ö[ö.length >> 1] ?? 0 };
}

// ---------------------------------------------------------------- okuma

let toplayıcı = null, yapraklar = null, tür = 0;

// Çözülen öbeklerin gözelerini açar: 0 bilinmiyor, 1 kâğıt, 2 mürekkep
function gözeleriAç(y, obekler) {
  const { m, n, kunye } = y, { S, T, harita, govdeYeri, kunyeYeri } = izgara(m, n), { B, k } = kapasite(m, n, kunye.p);
  if (!y.gözeler) {
    y.gözeler = new Uint8Array(S * T);
    y.açılan = new Uint8Array(B);
    const kb = new Uint8Array(64);
    kb.set(kunyeYaz(kunye));
    kb.set(rsKodla(kb.subarray(0, 16), 48), 16);
    kunyeYeri.forEach((g, i) => { y.gözeler[g] = 1 + (kb[i >> 3] >> (i & 7) & 1); });
    const işaretler = yaprakPiksel({ S, T, gozeler: harita });       // köşe gözleri ve pullar
    for (let g = 0; g < harita.length; g++) if (harita[g]) y.gözeler[g] = 1 + işaretler[g];
    y.örtü = maske(Math.ceil(govdeYeri.length / 8));
    for (let i = 255 * B * 8; i < govdeYeri.length; i++) y.gözeler[govdeYeri[i]] = 1 + (y.örtü[i >> 3] >> (i & 7) & 1);
  }
  let yeni = false;
  for (let b = 0; b < B; b++) {
    if (!obekler[b] || y.açılan[b]) continue;
    y.açılan[b] = 1;
    yeni = true;
    const söz = new Uint8Array(255);
    söz.set(obekler[b]);
    söz.set(rsKodla(obekler[b], kunye.p), k);
    for (let i = 0; i < 255; i++) {
      const j = b + B * i, bayt = söz[i] ^ y.örtü[j];
      for (let t = 0; t < 8; t++) y.gözeler[govdeYeri[8 * j + t]] = 1 + (bayt >> t & 1);
    }
  }
  return yeni;
}

// Yaprağın fotoğraftaki hâlinin küçük, düzeltilmiş resmi: 3 × 3 gözeye bir nokta, 0 … 255 koyuluk.
function küçült(gri, en, boy, y) {
  const S = 28 * y.m + 5, T = 28 * y.n + 5, w = Math.floor(S / 3), h = Math.floor(T / 3);
  const H = izdüşüm(dikdörtgen(S, T), y.koseler), v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let t = 0;
    for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) {
      const { x, y: yy } = uygula(H, 3 * i + a / 2 + 0.25, 3 * j + b / 2 + 0.25);
      t += gri[Math.max(0, Math.min(boy - 1, Math.round(yy))) * en + Math.max(0, Math.min(en - 1, Math.round(x)))];
    }
    v[j * w + i] = t / 36;
  }
  const sıralı = Float32Array.from(v).sort(), ak = sıralı[sıralı.length * 0.97 | 0], kara = sıralı[sıralı.length * 0.02 | 0];
  return { en: w, boy: h, koyu: Uint8Array.from(v, (p) => Math.max(0, Math.min(255, 255 * (ak - p) / Math.max(8, ak - kara)))) };
}

function oku(gri, en, boy, canlı) {
  // Canlı görüntüde hız, fotoğrafta titizlik: bir sonraki kare zaten gelecek.
  const biten = new Set(toplayıcı.ilerleme().yapraklar.filter((y) => y.oran === 1).map((y) => y.no));
  const bulunan = yapraklariBul(gri, en, boy, { hizli: canlı, biten }), çıktı = [];
  for (const y of bulunan) {
    if (!y.kunye) { çıktı.push({ köşeler: y.koseler, m: y.m, n: y.n }); continue; }
    const uygun = y.kunye.tur === tür;
    const no = y.kunye.no, ad = `${y.kunye.crc}/${no}`;
    let k = null;
    if (uygun) {
      toplayıcı.ekle(y);
      k = yapraklar.get(ad);
      if (!k) yapraklar.set(ad, k = { m: y.m, n: y.n, kunye: y.kunye });
      if (gözeleriAç(k, y.obekler) || !k.küçük) k.küçük = küçült(gri, en, boy, y);
    }
    çıktı.push({
      köşeler: y.koseler, m: y.m, n: y.n, no, uygun, künye: y.kunye, B: y.B, çözülen: k ? k.açılan.reduce((a, b) => a + b, 0) : 0,
      gözeler: k && k.gözeler.slice(), küçük: k?.küçük, istatistik: y.istatistik,
    });
  }
  return { yapraklar: çıktı, ilerleme: toplayıcı.ilerleme(), veri: toplayıcı.bitti() };
}

let kâğıt = null, biçim = null;

self.onmessage = ({ data: d }) => {
  let yanıt = {};
  try {
    if (d.iş === 'diz') {
      ({ biçim } = d);
      kâğıt = { ...kâğıdıDiz(d.veri, biçim), üstlük: d.üstlük };
      yanıt = { çap: kâğıt.çap, adet: kâğıt.adet };
    } else if (d.iş === 'çiz') yanıt = { resim: kâğıdıÇiz(kâğıt, biçim, d.görünüş) };
    else if (d.iş === 'baştan') { toplayıcı = new Toplayici(); yapraklar = new Map(); tür = d.tür; }
    else {
      const gri = griyeÇevir(d.resim, d.en, d.boy);
      yanıt = d.iş === 'izle' ? izle(gri, d.en, d.boy) : oku(gri, d.en, d.boy, d.canlı);
    }
  } catch (e) {
    yanıt = { hata: String(e?.stack ?? e) };
  }
  self.postMessage({ no: d.no, ...yanıt }, yanıt.resim ? [yanıt.resim.data.buffer] : []);
};
