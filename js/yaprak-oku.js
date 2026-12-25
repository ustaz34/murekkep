// Yaprak okuyucu: fotoğraftaki yaprakları bulur, noktaları bayta çevirir, hataları onarır.
// Biçimin kuralı belgeler/yaprak.md'dedir; buradaki yöntem kuralın parçası değildir.
//
//   yapraklariBul(gri, en, boy)   gri fotoğraf → bulunan yapraklar ve çözülen öbekleri
//   new Toplayici()               birkaç fotoğrafın sonucunu birleştirip veriyi geri verir
//
// İşlevler saftır; tarayıcıda (Web Worker içinde de) ve Node'da çalışır.
//
// Yol: göz ara → gözleri dörtle → pulları bul, kâğıdın eğriliğini ölç → fotoğrafı göze başına
// 2 × 2 örneğe indir → bulanıklığı geri alan süzgeci fotoğrafın kendisiyle eğit → künyeyi,
// sonra öbekleri çöz → çözülen öbeklerin bitleriyle süzgeci yeniden eğit, kalanları çöz.

import { rsCoz, rsKodla, rsSendrom, crc32, US, LOG } from './gf.js';
import { izgara, kapasite, maske, kunyeSozcugu, kunyeOku, GOZ, PUL } from './yaprak-yaz.js';

// =============================================================================================
// 1. Piramit: her katı bir öncekinin yarısı
// =============================================================================================

// Büyük çalışma dizileri fotoğraftan fotoğrafa saklanır; dönen sonuçlar bunları hiç göstermez.
const havuzlar = new Map();
function havuz(ad, uzunluk, Tur) {
  let d = havuzlar.get(ad);
  if (!d || d.length < uzunluk) havuzlar.set(ad, (d = new Tur(uzunluk)));
  return d.length === uzunluk ? d : d.subarray(0, uzunluk);
}

// Piksel merkezleri tam sayı koordinattadır. l katındaki (x, y), 0. kattaki
// ((x + ½)·2^l − ½, (y + ½)·2^l − ½) noktasıdır.

function piramitKur(gri, en, boy) {
  const katlar = [{ v: gri, en, boy, l: 0 }];
  while (Math.min(en, boy) >= 40) {
    const w = en >> 1;
    const h = boy >> 1;
    const a = katlar[katlar.length - 1].v;
    const b = havuz(`kat${katlar.length}`, w * h, Uint8Array);
    for (let y = 0, q = 0; y < h; y++) {
      for (let x = 0, p = 2 * y * en; x < w; x++, p += 2, q++) {
        b[q] = (a[p] + a[p + 1] + a[p + en] + a[p + en + 1] + 2) >> 2;
      }
    }
    katlar.push({ v: b, en: w, boy: h, l: katlar.length });
    en = w;
    boy = h;
  }
  return katlar;
}

function ikiliOku(kat, x, y) {
  const { v, en, boy } = kat;
  let ix = Math.floor(x);
  let iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  if (ix < 0) { ix = 0; fx = 0; } else if (ix > en - 2) { ix = en - 2; fx = 1; }
  if (iy < 0) { iy = 0; fy = 0; } else if (iy > boy - 2) { iy = boy - 2; fy = 1; }
  const p = iy * en + ix;
  return (v[p] * (1 - fx) + v[p + 1] * fx) * (1 - fy) + (v[p + en] * (1 - fx) + v[p + en + 1] * fx) * fy;
}

// =============================================================================================
// 2. Gözler
// =============================================================================================

// Bir gözün merkezinden geçen her doğru 1:1:3:1:1 oranında kesilir; bu oran eğik bakışta da
// bozulmaz. Aday arama bu yüzden yatay ve düşey kesitlere birbirinden bağımsız ölçeklerle
// bakar. Ölçü birimi "modül"dür: gözün çapının yedide biri (15/7 göze).

// Her katta modülü 2,6 – 5,2 piksel olan gözler aranır; en alt katta daha küçükleri de.
const KESITLER = [1.85, 2.2, 2.6, 3.08, 3.65, 4.33, 5.13].map((u) => {
  const c = Math.max(1, Math.round(1.2 * u - 0.5));
  const w0 = Math.max(c + 1, Math.round(1.75 * u));
  const w1 = Math.max(w0, Math.round(2.25 * u));
  const k0 = Math.max(w1 + 1, Math.round(2.75 * u));
  const k1 = Math.max(k0, Math.round(3.25 * u));
  const h = Math.max(1, Math.round(0.62 * u - 0.3)); // kesit kuşağının yarı kalınlığı
  const alan = (uzunluk) => 1 / (uzunluk * (2 * h + 1));
  return { u, c, w0, w1, k0, k1, h, nc: alan(2 * c + 1), nb: alan(w1 - w0 + 1), nk: alan(k1 - k0 + 1) };
});

// Halka noktaları: her (yatay, düşey) ölçek çifti için 16 yönde siyah halkanın, beyaz halkanın ve
// merkez dairesinin kenarına yakın noktaların kaymaları.
const HALKA = 16;
const HALKALAR = KESITLER.map(({ u: ux }) => KESITLER.map(({ u: uy }) => {
  const k = new Float64Array(6 * HALKA);
  for (let i = 0; i < HALKA; i++) {
    const c = Math.cos((2 * Math.PI * (i + 0.5)) / HALKA);
    const s = Math.sin((2 * Math.PI * (i + 0.5)) / HALKA);
    const t = 1 / Math.hypot(c / ux, s / uy);
    [2, 3, 0.9].forEach((r, j) => { k[6 * i + 2 * j] = r * t * c; k[6 * i + 2 * j + 1] = r * t * s; });
  }
  return k;
}));

/** Beyaz halka ile siyah halka ve merkez arasındaki farkın, halkaların kendi içindeki dağılıma oranı. */
function halkaPuani(kat, x, y, sx, sy) {
  const pay = 3.1 * Math.max(KESITLER[sx].u, KESITLER[sy].u);
  if (x < pay || y < pay || x > kat.en - 1 - pay || y > kat.boy - 1 - pay) return 0;
  const o = HALKALAR[sx][sy];
  let w = 0, ww = 0, k = 0, kk = 0, c = 0, cc = 0;
  for (let i = 0; i < 6 * HALKA; i += 6) {
    const a = ikiliOku(kat, x + o[i], y + o[i + 1]);
    const b = ikiliOku(kat, x + o[i + 2], y + o[i + 3]);
    const e = ikiliOku(kat, x + o[i + 4], y + o[i + 5]);
    w += a; ww += a * a;
    k += b; kk += b * b;
    c += e; cc += e * e;
  }
  const fark = (w - Math.max(k, c)) / HALKA;
  if (fark <= 0.04 * (w / HALKA)) return 0;
  const dagilim = (ww + kk + cc - (w * w + k * k + c * c) / HALKA) / (3 * HALKA);
  return fark / Math.sqrt(dagilim + 2);
}

/**
 * Bir satırda, tek ölçekte yatay kesit taraması. D[x]: satır kuşağının x'e kadarki toplamı.
 * Puan: (en karanlık beyaz − en aydınlık siyah) / karşıtlık.
 */
function yatayTara(D, bas, son, { c, w0, w1, k0, k1, nc, nb, nk }, s, puan, olcek) {
  for (let x = bas; x < son; x++) {
    const o = (D[x + c + 1] - D[x - c]) * nc;
    const a = (D[x - w0 + 1] - D[x - w1]) * nb;
    if (a * 0.96 <= o) continue;
    const b = (D[x + w1 + 1] - D[x + w0]) * nb;
    if (b * 0.96 <= o) continue;
    const beyaz = a < b ? a : b;
    const d = (D[x - k0 + 1] - D[x - k1]) * nk;
    if (d >= beyaz) continue;
    const e = (D[x + k1 + 1] - D[x + k0]) * nk;
    if (e >= beyaz) continue;
    const siyah = d > e ? (d > o ? d : o) : e > o ? e : o;
    const r = (beyaz - siyah) / ((a + b) * 0.5 - o);
    if (r > puan[x]) { puan[x] = r; olcek[x] = s; }
  }
}

/** Tek noktada, tek ölçekte düşey kesitin puanı; I: toplam tablosu, w: tablonun satır boyu. */
function duseyBak(I, w, x, y, { c, w0, w1, k0, k1, h, nc, nb, nk }) {
  const sol = x - h;
  const sag = x + h + 1;
  const kutu = (ya, yb) => ((I[(yb + 1) * w + sag] - I[ya * w + sag] - I[(yb + 1) * w + sol] + I[ya * w + sol]) | 0);
  const o = kutu(y - c, y + c) * nc;
  const a = kutu(y - w1, y - w0) * nb;
  const b = kutu(y + w0, y + w1) * nb;
  if (a * 0.96 <= o || b * 0.96 <= o) return -1;
  const d = kutu(y - k1, y - k0) * nk;
  const e = kutu(y + k0, y + k1) * nk;
  return (Math.min(a, b) - Math.max(o, d, e)) / ((a + b) * 0.5 - o);
}

// Okunabilir yaprakların gözleri iki kesitte de 0,4'ün, halka sınavında 2,5'in altına düşmez.
const KESIT_ESIGI = 0.3;
const HALKA_ESIGI = 1.8;

function gozAdaylari(katlar, enAltKat, enCok = 120) {
  const adaylar = [];
  for (let l = enAltKat; l < katlar.length; l++) {
    const kat = katlar[l];
    const { v, en, boy } = kat;
    if (Math.min(en, boy) < 18) break;
    const w = en + 1;
    // I[y·w + x]: (x, y) noktasının sol üstündeki toplam. Taşma zararsızdır: farklar küçüktür.
    const I = havuz('tablo', w * (boy + 1), Int32Array);
    I.fill(0, 0, w);
    for (let y = 0, p = 0; y < boy; y++) {
      let s = 0;
      let q = (y + 1) * w;
      I[q++] = 0;
      for (let x = 0; x < en; x++, p++, q++) {
        s += v[p];
        I[q] = (s + I[q - w]) | 0;
      }
    }
    const ilk = l === enAltKat ? 0 : 2;
    const yukseklikler = [...new Set(KESITLER.slice(ilk).map((k) => k.h))];
    const kusaklar = new Map(yukseklikler.map((h) => [h, new Int32Array(w)]));
    const puan = new Float32Array(en);
    const olcek = new Uint8Array(en);
    for (let y = 8; y < boy - 8; y += 2) {
      puan.fill(KESIT_ESIGI);
      olcek.fill(255);
      for (const [h, D] of kusaklar) {
        if (y < h || y + h >= boy) continue;
        const ust = (y - h) * w;
        const alt = (y + h + 1) * w;
        for (let x = 0; x < w; x++) D[x] = (I[alt + x] - I[ust + x]) | 0;
      }
      for (let s = ilk; s < KESITLER.length; s++) {
        const k = KESITLER[s];
        if (y >= k.h && y + k.h < boy) yatayTara(kusaklar.get(k.h), k.k1, en - 1 - k.k1, k, s, puan, olcek);
      }
      for (let x = 8; x < en - 8; x++) {
        if (olcek[x] === 255 || puan[x] < puan[x - 1] || puan[x] <= puan[x + 1]) continue;
        // Düşey ölçek yatayınkinden en çok iki basamak ayrılır (eğik bakış). Satırlar ikişer
        // atlandığından umut veren yerde komşu satırlara da bakılır.
        const sx = olcek[x];
        let enIyi = -0.5; // bir satır kaymış kesit küçük gözde eksiye düşebilir
        let sy = -1;
        let ey = y;
        const son = Math.min(KESITLER.length - 1, sx + 2);
        for (let s = Math.max(ilk, sx - 2); s <= son; s++) {
          const k = KESITLER[s];
          if (y - 1 < k.k1 || y + 1 + k.k1 >= boy) break;
          const r = duseyBak(I, w, x, y, k);
          if (r > enIyi) { enIyi = r; sy = s; }
        }
        if (sy < 0) continue;
        for (let s = Math.max(ilk, sy - 1); s <= Math.min(son, sy + 1); s++) {
          const k = KESITLER[s];
          if (y - 1 < k.k1 || y + 1 + k.k1 >= boy) break;
          for (let t = -1; t <= 1; t += 2) {
            const r = duseyBak(I, w, x, y + t, k);
            if (r > enIyi) { enIyi = r; sy = s; ey = y + t; }
          }
        }
        if (enIyi < KESIT_ESIGI) continue;
        const p = halkaPuani(kat, x, ey, sx, sy);
        if (p > HALKA_ESIGI) {
          const k = 2 ** l;
          adaylar.push({ x: (x + 0.5) * k - 0.5, y: (ey + 0.5) * k - 0.5, u: Math.sqrt(KESITLER[sx].u * KESITLER[sy].u) * k, puan: p });
        }
      }
    }
  }
  adaylar.sort((p, q) => q.puan - p.puan);
  const secilen = [];
  for (const a of adaylar) {
    const yakin = secilen.some((s) => {
      const r = 1.5 * Math.max(a.u, s.u);
      return Math.abs(a.x - s.x) < r && Math.abs(a.y - s.y) < r && a.u < 1.8 * s.u && s.u < 1.8 * a.u;
    });
    if (!yakin) secilen.push(a);
    if (secilen.length >= enCok) break;
  }
  return secilen;
}

const ISIN = 32;
const ISIN_COS = Float64Array.from({ length: ISIN }, (_, i) => Math.cos((2 * Math.PI * i) / ISIN));
const ISIN_SIN = Float64Array.from({ length: ISIN }, (_, i) => Math.sin((2 * Math.PI * i) / ISIN));

/**
 * Adayın çevresine ışınlar salıp üç daire kenarına (1,5 / 2,5 / 3,5 modül) sağlam bir elips
 * uydurur. Dönen A = [a b; b d], modül çemberini piksele götüren bakışımlı matristir. `kenar`,
 * elipse uyan kenar noktası sayısıdır (96 üzerinden); gerçek gözlerde 85'in altına nadiren,
 * rastgele desenlerde 65'in üstüne hiç çıkmaz.
 */
function gozUydur(katlar, aday) {
  let { x, y, u: a } = aday;
  let b = 0;
  let d = a;
  let sonuc = null;
  const kesim = new Float64Array(19); // ışın boyunca parlaklık: 0,25 … 4,75 modül
  const yerler = new Float64Array(3 * ISIN);
  const guc = new Float64Array(3 * ISIN);
  const kenarAra = (hedef, lo, hi, yon) => {
    let enCok = 0;
    let yer = -1;
    for (let r = lo; r < hi; r++) {
      const e = yon * (kesim[r + 1] - kesim[r]);
      if (e > enCok) { enCok = e; yer = r; }
    }
    guc[hedef] = 0;
    if (yer < 0) return;
    let t0 = 0;
    let t1 = 0;
    for (let r = Math.max(0, lo - 1, yer - 2); r <= Math.min(17, hi, yer + 2); r++) {
      const e = yon * (kesim[r + 1] - kesim[r]);
      if (e > 0) { t0 += e; t1 += e * (0.375 + 0.25 * r); }
    }
    guc[hedef] = t0;
    yerler[hedef] = t1 / t0;
  };
  for (let tur = 0; tur < 5; tur++) {
    const u = Math.sqrt(Math.max(1e-6, a * d - b * b));
    let l = 0;
    while (l + 1 < katlar.length && u / 2 ** (l + 1) >= 3.2) l++;
    const kat = katlar[l];
    const k = 1 / 2 ** l;
    const cx = (x + 0.5) * k - 0.5;
    const cy = (y + 0.5) * k - 0.5;
    let karsitlik = 0;
    for (let i = 0; i < ISIN; i++) {
      const ex = (a * ISIN_COS[i] + b * ISIN_SIN[i]) * k;
      const ey = (b * ISIN_COS[i] + d * ISIN_SIN[i]) * k;
      for (let r = 0; r < 19; r++) kesim[r] = ikiliOku(kat, cx + ex * (0.25 + 0.25 * r), cy + ey * (0.25 + 0.25 * r));
      kenarAra(3 * i, 2, 8, 1);
      kenarAra(3 * i + 1, 6, 12, -1);
      kenarAra(3 * i + 2, 10, 16, 1);
      karsitlik += (kesim[6] + kesim[7] + kesim[8] - kesim[1] - kesim[2] - kesim[3]) / (3 * ISIN);
    }
    if (karsitlik < 3) return null;

    // Bilinmeyenler: merkezin kayması (2), büyüme (1), iki yönde esneme (2).
    const s = [0, 0, 0, 0, 0];
    let kenar = 0;
    let artik = 0;
    for (let tekrar = 0; tekrar < 4; tekrar++) {
      const M = new Float64Array(25);
      const h = new Float64Array(5);
      let top = 1e-6;
      kenar = 0;
      artik = 0;
      for (let i = 0; i < 3 * ISIN; i++) {
        if (!guc[i]) continue;
        const R = 1.5 + (i % 3);
        const c = ISIN_COS[(i / 3) | 0];
        const n = ISIN_SIN[(i / 3) | 0];
        const satir = [c, n, R, R * (c * c - n * n), 2 * R * c * n];
        let kalan = yerler[i] - R;
        const hedef = kalan;
        for (let j = 0; j < 5; j++) kalan -= satir[j] * s[j];
        const q = (kalan / (tekrar ? 0.25 : 0.6)) ** 2;
        if (Math.abs(kalan) < 0.25 && guc[i] > 0.3 * karsitlik) { kenar++; artik += kalan * kalan; }
        if (q >= 1) continue;
        const w = (1 - q) ** 2 * Math.min(1, guc[i] / (0.5 * karsitlik)) * (i % 3 === 2 ? 0.5 : 1);
        top += w;
        for (let j = 0; j < 5; j++) {
          h[j] += w * satir[j] * hedef;
          for (let t = 0; t <= j; t++) M[j * 5 + t] += w * satir[j] * satir[t];
        }
      }
      for (let j = 0; j < 5; j++) M[j * 6] += 1e-3 * top;
      choleskyCoz(M, h, 5);
      for (let j = 0; j < 5; j++) s[j] = h[j];
    }
    if (kenar < (tur ? 45 : 24)) return null; // umutsuz aday
    x += a * s[0] + b * s[1];
    y += b * s[0] + d * s[1];
    // A ← (A·E)(A·E)ᵀ'nin karekökü (E: uydurulan esneme)
    const e11 = 1 + s[2] + s[3];
    const e22 = 1 + s[2] - s[3];
    const m11 = a * e11 + b * s[4];
    const m12 = a * s[4] + b * e22;
    const m21 = b * e11 + d * s[4];
    const m22 = b * s[4] + d * e22;
    const s11 = m11 * m11 + m12 * m12;
    const s12 = m11 * m21 + m12 * m22;
    const s22 = m21 * m21 + m22 * m22;
    const det = Math.sqrt(Math.max(1e-9, s11 * s22 - s12 * s12));
    const iz = Math.sqrt(s11 + s22 + 2 * det);
    a = (s11 + det) / iz;
    b = s12 / iz;
    d = (s22 + det) / iz;
    const yeniU = Math.sqrt(a * d - b * b);
    if (!(yeniU > 0.5 * aday.u && yeniU < 1.9 * aday.u)) return null;
    if (Math.hypot(x - aday.x, y - aday.y) > 1.8 * aday.u) return null;
    sonuc = { x, y, a, b, d, u: yeniU, kenar, artik: Math.sqrt(artik / Math.max(1, kenar)), karsitlik };
  }
  return sonuc;
}

/** Taramanın başladığı kat: küçük resimde özgün boy, çok büyük fotoğrafta dörtte bir. */
function ilkKat({ en, boy }) {
  return en * boy < 1.3e6 ? 0 : en * boy > 40e6 ? 2 : 1;
}

function gozleriBul(katlar, enAltKat = ilkKat(katlar[0])) {
  const gozler = [];
  for (const aday of gozAdaylari(katlar, enAltKat)) {
    const g = gozUydur(katlar, aday);
    if (!g || g.kenar < 62) continue;
    if (gozler.some((h) => Math.hypot(g.x - h.x, g.y - h.y) < 2 * Math.max(g.u, h.u))) continue;
    // Göze başına piksel matrisi J ve tersi (1 modül = 15/7 göze)
    const o = 7 / 15;
    const det = o * (g.a * g.d - g.b * g.b);
    g.J = [g.a * o, g.b * o, g.b * o, g.d * o];
    g.K = [g.d / det, -g.b / det, -g.b / det, g.a / det];
    gozler.push(g);
  }
  return gozler;
}

// =============================================================================================
// 3. Taslaklar: hangi gözler aynı yaprağın köşeleri?
// =============================================================================================

// İki köşe gözünün arası 28·m − 10 gözedir. Eğik bakışta uzaklık, iki uçtaki ölçeklerin
// geometrik ortalamasıyla ölçülür (düz kâğıtta bu tam sonuç verir).

// Mürekkep'in kullandığı yaprak boyları (m × n)
const BOYLAR = [[15, 21], [12, 16], [6, 8]];

function taslaklariBul(gozler, { boylar = BOYLAR } = {}) {
  const G = gozler.length;
  const kenar = new Array(G * G).fill(null);
  for (let i = 0; i < G; i++) {
    for (let j = 0; j < G; j++) {
      if (i === j) continue;
      const dx = gozler[j].x - gozler[i].x;
      const dy = gozler[j].y - gozler[i].y;
      const K = gozler[i].K;
      const vx = K[0] * dx + K[1] * dy;
      const vy = K[2] * dx + K[3] * dy;
      kenar[i * G + j] = { vx, vy, boy: Math.hypot(vx, vy), uzunluk: 0 };
    }
  }
  for (let i = 0; i < G; i++) {
    for (let j = 0; j < i; j++) {
      const p = kenar[i * G + j];
      const q = kenar[j * G + i];
      const oran = p.boy / q.boy;
      const L = Math.sqrt(p.boy * q.boy);
      p.uzunluk = q.uzunluk = oran > 0.35 && oran < 2.9 && L > 40 ? L : 0;
    }
  }
  const dik = (p, q) => (p.vx * q.vy - p.vy * q.vx) / (p.boy * q.boy); // p'den q'ya +90° ise 1
  const adet = (L) => Math.max(2, Math.round((L + 10) / 28));
  const sapma = (L, m) => ((L - (28 * m - 10)) / (0.035 * L + 1)) ** 2;
  const olagan = (m, n) => boylar.some(([a, b]) => (a === m && b === n) || (a === n && b === m));
  const cikti = [];
  const ekle = (koseler, Lm, Ln, ceza) => {
    // Uzunluk ölçümü birkaç göze şaşabilir; komşu boylar da ayrı taslak olur.
    const m0 = adet(Lm);
    const n0 = adet(Ln);
    for (let m = Math.max(2, m0 - 1); m <= m0 + 1; m++) {
      for (let n = Math.max(2, n0 - 1); n <= n0 + 1; n++) {
        // Kıvrık kâğıtta uzunluklar çok şaşar: olağan boya hoşgörü gösterilir.
        const c = sapma(Lm, m) + sapma(Ln, n);
        const puan = ceza + (olagan(m, n) ? 0.2 * c : 6 + c);
        if (puan < 24) cikti.push({ koseler, m, n, puan });
      }
    }
  };
  for (let i = 0; i < G; i++) {
    for (let j = 0; j < G; j++) {
      const ij = kenar[i * G + j];
      if (!ij || !ij.uzunluk) continue;
      for (let k = 0; k < G; k++) {
        const ik = kenar[i * G + k];
        if (!ik || !ik.uzunluk || k === j) continue;
        const a1 = dik(ij, ik);
        if (a1 < 0.93) continue;
        let dorduncu = false;
        for (let l = 0; l < G; l++) {
          if (l === i || l === j || l === k) continue;
          const jl = kenar[j * G + l];
          const kl = kenar[k * G + l];
          if (!jl.uzunluk || !kl.uzunluk) continue;
          const a2 = dik(jl, kenar[j * G + i]);
          const a3 = dik(kenar[k * G + i], kl);
          const a4 = dik(kenar[l * G + k], kenar[l * G + j]);
          if (a2 < 0.93 || a3 < 0.93 || a4 < 0.93) continue;
          const em = Math.abs(ij.uzunluk - kl.uzunluk) / (ij.uzunluk + kl.uzunluk);
          const en = Math.abs(ik.uzunluk - jl.uzunluk) / (ik.uzunluk + jl.uzunluk);
          if (em > 0.08 || en > 0.08) continue;
          dorduncu = true;
          if (i > Math.min(j, k, l)) continue; // aynı dörtgenin öbür dönüşleri
          const ceza = 40 * (4 - a1 - a2 - a3 - a4) + 400 * (em * em + en * en);
          ekle([i, j, k, l], (ij.uzunluk + kl.uzunluk) / 2, (ik.uzunluk + jl.uzunluk) / 2, ceza);
        }
        if (!dorduncu) ekle([i, j, k, -1], ij.uzunluk, ik.uzunluk, 6 + 60 * (1 - a1));
      }
      // Yalnız iki göz: yaprak doğrunun iki yanından birindedir; boyu ancak olağansa bilinir.
      for (const [a, b] of boylar) {
        for (const [m, n] of a === b ? [[a, b]] : [[a, b], [b, a]]) {
          const c = sapma(ij.uzunluk, m);
          if (c < 4) cikti.push({ koseler: [i, j, -1, -1], m, n, puan: 40 + c });
        }
      }
    }
  }
  cikti.sort((p, q) => p.puan - q.puan);
  return cikti;
}

// =============================================================================================
// 4. Kafes: gözlerden ve pullardan kâğıt → piksel dönüşümü
// =============================================================================================

/** M (n × n, alt üçgeni dolu) = G·Gᵀ; G, M'nin yerine yazılır. */
function choleskyAyir(M, n) {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i * n + j];
      for (let k = 0; k < j; k++) s -= M[i * n + k] * M[j * n + k];
      M[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / M[j * n + j];
    }
  }
}

/** Ayrılmış M ile M · x = h; sonuç h'ye yazılır. */
function ayrikCoz(M, h, n) {
  for (let i = 0; i < n; i++) {
    let s = h[i];
    for (let k = 0; k < i; k++) s -= M[i * n + k] * h[k];
    h[i] = s / M[i * n + i];
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = h[i];
    for (let k = i + 1; k < n; k++) s -= M[k * n + i] * h[k];
    h[i] = s / M[i * n + i];
  }
}

/** M · x = h (M yerinde ayrılır, sonuç h'ye yazılır). */
function choleskyCoz(M, h, n) {
  choleskyAyir(M, n);
  ayrikCoz(M, h, n);
}

/** Noktalara [X, Y, x, y, ağırlık] en iyi uyan izdüşüm (düzlem → düzlem). */
function izdusumUydur(noktalar) {
  let mX = 0, mY = 0, mx = 0, my = 0;
  for (const [X, Y, x, y] of noktalar) { mX += X; mY += Y; mx += x; my += y; }
  const N = noktalar.length;
  mX /= N; mY /= N; mx /= N; my /= N;
  let sX = 0, sx = 0;
  for (const [X, Y, x, y] of noktalar) {
    sX = Math.max(sX, Math.abs(X - mX), Math.abs(Y - mY));
    sx = Math.max(sx, Math.abs(x - mx), Math.abs(y - my));
  }
  const M = new Float64Array(64);
  const h = new Float64Array(8);
  const satir = new Float64Array(8);
  for (const [X0, Y0, x0, y0, w] of noktalar) {
    const X = (X0 - mX) / sX;
    const Y = (Y0 - mY) / sX;
    for (let e = 0; e < 2; e++) {
      const t = e ? (y0 - my) / sx : (x0 - mx) / sx;
      satir.fill(0);
      satir[3 * e] = X;
      satir[3 * e + 1] = Y;
      satir[3 * e + 2] = 1;
      satir[6] = -t * X;
      satir[7] = -t * Y;
      for (let i = 0; i < 8; i++) {
        h[i] += w * satir[i] * t;
        for (let j = 0; j <= i; j++) M[i * 8 + j] += w * satir[i] * satir[j];
      }
    }
  }
  for (let i = 0; i < 6; i++) M[i * 9] += 1e-9;
  M[54] += 1e-4;
  M[63] += 1e-4;
  choleskyCoz(M, h, 8);
  // [x, y, ∂x/∂X, ∂x/∂Y, ∂y/∂X, ∂y/∂Y]
  return (X0, Y0, cikti) => {
    const X = (X0 - mX) / sX;
    const Y = (Y0 - mY) / sX;
    const w = 1 / (h[6] * X + h[7] * Y + 1);
    const x = (h[0] * X + h[1] * Y + h[2]) * w;
    const y = (h[3] * X + h[4] * Y + h[5]) * w;
    const o = (sx / sX) * w;
    cikti[0] = x * sx + mx;
    cikti[1] = y * sx + my;
    cikti[2] = (h[0] - x * h[6]) * o;
    cikti[3] = (h[1] - x * h[7]) * o;
    cikti[4] = (h[3] - y * h[6]) * o;
    cikti[5] = (h[4] - y * h[7]) * o;
    return w > 0;
  };
}

// Pul şablonu (göze birimi): 9 koyu nokta (damla), 16 açık nokta (5 × 5 bölgenin çevresi).
const PUL_KOYU = [[0, 0], [0.95, 0], [-0.95, 0], [0, 0.95], [0, -0.95], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
const PUL_ACIK = [];
for (let i = -2; i <= 2; i++) {
  PUL_ACIK.push([i, -2], [i, 2]);
  if (Math.abs(i) < 2) PUL_ACIK.push([-2, i], [2, i]);
}
// Tarama sırası: ortadan dışa, yarım göze adımla [uzaklık, X, Y]
const SARMAL = [];
for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) SARMAL.push([Math.hypot(i, j) / 2, i / 2, j / 2]);
SARMAL.sort((p, q) => p[0] - q[0]);
const pulKx = new Float64Array(25);
const pulKy = new Float64Array(25);

/**
 * (x, y) çevresinde `yaricap` göze içinde pul arar. Puan, şablonla ilinti katsayısıdır (0 … 1).
 * J: göze başına piksel [∂x/∂X, ∂x/∂Y, ∂y/∂X, ∂y/∂Y].
 */
function pulAra(katlar, x, y, J, yaricap, enAzKarsitlik) {
  const olcek = Math.sqrt(Math.abs(J[0] * J[3] - J[1] * J[2]));
  let l = 0;
  while (l + 1 < katlar.length && olcek / 2 ** (l + 1) >= 2.3) l++;
  const kat = katlar[l];
  const k = 1 / 2 ** l;
  const cx = (x + 0.5) * k - 0.5;
  const cy = (y + 0.5) * k - 0.5;
  const [a, b, c, d] = [J[0] * k, J[1] * k, J[2] * k, J[3] * k];
  for (let i = 0; i < 25; i++) {
    const [X, Y] = i < 9 ? PUL_KOYU[i] : PUL_ACIK[i - 9];
    pulKx[i] = a * X + b * Y;
    pulKy[i] = c * X + d * Y;
  }
  const { en, boy } = kat;
  const pay = 3 * olcek * k * 1.5 + 2;
  let fark = 0; // son ölçümün karşıtlığı
  let acik = 0;
  const puanla = (px, py) => {
    if (px < pay || py < pay || px > en - 1 - pay || py > boy - 1 - pay) return 0;
    // Ucuz ön eleme: ortası, dört yanındaki kâğıttan açık olan yer pul değildir.
    const o = ikiliOku(kat, px, py);
    const y1 = ikiliOku(kat, px + 2 * a, py + 2 * c) + ikiliOku(kat, px - 2 * a, py - 2 * c);
    const y2 = ikiliOku(kat, px + 2 * b, py + 2 * d) + ikiliOku(kat, px - 2 * b, py - 2 * d);
    if (y1 + y2 < 4 * o + 2 * enAzKarsitlik) { fark = 0; return 0; }
    let s = 0, ss = 0, t = 0, tt = 0;
    for (let i = 0; i < 9; i++) { const v = ikiliOku(kat, px + pulKx[i], py + pulKy[i]); s += v; ss += v * v; }
    for (let i = 9; i < 25; i++) { const v = ikiliOku(kat, px + pulKx[i], py + pulKy[i]); t += v; tt += v * v; }
    s /= 9;
    t /= 16;
    fark = t - s;
    acik = t;
    if (fark < enAzKarsitlik) return 0;
    const ic = (ss / 9 - s * s + tt / 16 - t * t) / 2 + 1;
    const yari = (fark * fark) / 4;
    return Math.sqrt(yari / (yari + ic));
  };
  // Kaba tarama ortadan dışa gider; iyi bir pul bulununca biraz daha bakıp durur. Uzak adaylar
  // hafifçe cezalandırılır. Sonra küçük adımlarla tepeye tırmanılır.
  const cezasi = 0.06 / (yaricap * yaricap);
  let enIyi = 0, eX = 0, eY = 0, eR = 0;
  for (const [r, X, Y] of SARMAL) {
    if (r > yaricap || (enIyi > 0.9 && r > eR + 1)) break;
    const p = puanla(cx + a * X + b * Y, cy + c * X + d * Y) - cezasi * r * r;
    if (p > enIyi) { enIyi = p; eX = X; eY = Y; eR = r; }
  }
  if (enIyi < 0.45) return null;
  for (let adim = 0.25; adim > 0.1; adim /= 2) {
    for (let tekrar = 0; tekrar < 3; tekrar++) {
      const X0 = eX;
      const Y0 = eY;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue;
          const X = X0 + i * adim;
          const Y = Y0 + j * adim;
          const p = puanla(cx + a * X + b * Y, cy + c * X + d * Y) - cezasi * (X * X + Y * Y);
          if (p > enIyi) { enIyi = p; eX = X; eY = Y; }
        }
      }
      if (eX === X0 && eY === Y0) break;
    }
  }
  let px = cx + a * eX + b * eY;
  let py = cy + c * eX + d * eY;
  const puan = puanla(px, py);
  if (!puan) return null;

  // Ağırlık merkezi: 2,2 göze yarıçapındaki koyuluğun ortası.
  const det = a * d - b * c;
  const R = 2.25;
  const wx = Math.ceil(R * Math.hypot(a, b)) + 1;
  const wy = Math.ceil(R * Math.hypot(c, d)) + 1;
  const { v } = kat;
  for (let tekrar = 0; tekrar < 3; tekrar++) {
    puanla(px, py);
    if (fark <= 0) return null;
    const x0 = Math.round(px);
    const y0 = Math.round(py);
    let top = 0, tx = 0, ty = 0;
    for (let q = Math.max(0, y0 - wy); q <= Math.min(boy - 1, y0 + wy); q++) {
      for (let p = Math.max(0, x0 - wx); p <= Math.min(en - 1, x0 + wx); p++) {
        const ex = p - px;
        const ey = q - py;
        const r = Math.hypot((d * ex - b * ey) / det, (a * ey - c * ex) / det);
        if (r >= R) continue;
        const koyu = (acik - v[q * en + p]) * Math.min(1, (R - r) * 1.8);
        top += koyu;
        tx += koyu * ex;
        ty += koyu * ey;
      }
    }
    if (top <= 0) break;
    const sx = tx / top;
    const sy = ty / top;
    if (Math.hypot(sx, sy) > 0.6 * olcek * k) break;
    px += sx;
    py += sy;
  }
  return { x: (px + 0.5) / k - 0.5, y: (py + 0.5) / k - 0.5, puan, karsitlik: fark };
}

/**
 * Izgara düğümlerine (aralık: birim) seyrek ölçümlerden pürüzsüz bir yüzey uydurur:
 * Σ w·|r(i, j) − ölçüm|² + λ·Σ|ikinci farklar|² en küçük olur. Denklem takımı bantlıdır (yarı
 * genişlik 2·GW), doğrudan çözülür. olcumler: [i, j, dx, dy, w]; i, j kesirli olabilir.
 * `sinir`dan uzağa düşen aykırı ölçümler her turda biraz daha elenir.
 */
function yuzeyUydur(GW, GH, olcumler, lambda, sinir, turlar = 4) {
  const N = GW * GH;
  const bant = 2 * GW;
  const L = bant + 1; // M[i·L + i − j]: i. satır, j. sütun (j ≤ i)
  const duzen = new Float64Array(N * L);
  const ceza = (dugumler, katlar, guc) => {
    dugumler.forEach((p, a) => dugumler.forEach((q, b) => { if (q <= p) duzen[p * L + p - q] += guc * katlar[a] * katlar[b]; }));
  };
  for (let j = 0, p = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++, p++) {
      duzen[p * L] += 1e-9;
      if (i && i < GW - 1) ceza([p - 1, p, p + 1], [1, -2, 1], lambda);
      if (j && j < GH - 1) ceza([p - GW, p, p + GW], [1, -2, 1], lambda);
      if (i < GW - 1 && j < GH - 1) ceza([p, p + 1, p + GW, p + GW + 1], [1, -1, -1, 1], 2 * lambda);
    }
  }
  const K = olcumler.length;
  const yer = new Int32Array(K);
  const kat = new Float64Array(4 * K);
  const w = new Float64Array(K);
  olcumler.forEach(([i, j, , , w0], t) => {
    const a = Math.min(GW - 2, Math.max(0, Math.floor(i)));
    const b = Math.min(GH - 2, Math.max(0, Math.floor(j)));
    const fx = i - a;
    const fy = j - b;
    yer[t] = b * GW + a;
    kat.set([(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy], 4 * t);
    w[t] = w0;
  });
  const KAY = [0, 1, GW, GW + 1];
  const x = new Float64Array(N);
  const y = new Float64Array(N);
  for (let tur = 0; ; tur++) {
    const M = duzen.slice();
    x.fill(0);
    y.fill(0);
    for (let t = 0; t < K; t++) {
      if (!w[t]) continue;
      for (let c = 0; c < 4; c++) {
        const p = yer[t] + KAY[c];
        const s = w[t] * kat[4 * t + c];
        x[p] += s * olcumler[t][2];
        y[p] += s * olcumler[t][3];
        for (let d = 0; d <= c; d++) M[p * L + KAY[c] - KAY[d]] += s * kat[4 * t + d];
      }
    }
    // Bantlı Cholesky: M = G·Gᵀ, sonra G·u = x ve Gᵀ·x = u
    for (let i = 0; i < N; i++) {
      const pi = i * L + i;
      for (let j = Math.max(0, i - bant); j <= i; j++) {
        const pj = j * L + j;
        let s = M[pi - j];
        for (let k = Math.max(0, i - bant); k < j; k++) s -= M[pi - k] * M[pj - k];
        M[pi - j] = j === i ? Math.sqrt(Math.max(s, 1e-12)) : s / M[j * L];
      }
      for (let k = Math.max(0, i - bant); k < i; k++) { x[i] -= M[pi - k] * x[k]; y[i] -= M[pi - k] * y[k]; }
      x[i] /= M[i * L];
      y[i] /= M[i * L];
    }
    for (let i = N - 1; i >= 0; i--) {
      x[i] /= M[i * L];
      y[i] /= M[i * L];
      for (let k = Math.max(0, i - bant); k < i; k++) { x[k] -= M[i * L + i - k] * x[i]; y[k] -= M[i * L + i - k] * y[i]; }
    }
    if (tur === turlar - 1) return { x, y, w };
    for (let t = 0; t < K; t++) {
      let ex = -olcumler[t][2];
      let ey = -olcumler[t][3];
      for (let c = 0; c < 4; c++) { ex += kat[4 * t + c] * x[yer[t] + KAY[c]]; ey += kat[4 * t + c] * y[yer[t] + KAY[c]]; }
      const u = (ex * ex + ey * ey) / (sinir * sinir * (tur ? 1 : 9));
      w[t] = u < 1 ? olcumler[t][4] * (1 - u) ** 2 : 0;
    }
  }
}

/**
 * Taslağın her gözünü sınar: göz bu yaprağın o köşesindeyse hemen yanındaki üç pul da yerinde
 * olmalıdır (komşu yaprağın gözünde pullar başka yere düşer). Köşenin yerel türevi de burada
 * bulunur: gözün elipsi ölçeği, komşu gözlerin yönü dönüşü verir.
 */
function koseleriSina(katlar, gozler, taslak, bellek) {
  const S = 28 * taslak.m + 5;
  const T = 28 * taslak.n + 5;
  const g = taslak.koseler.map((k) => (k < 0 ? null : gozler[k]));
  return g.map((e, c) => {
    if (!e) return null;
    let ex = 0;
    let ey = 0;
    const yonKat = (o, isaret, cevrik) => {
      const dx = (o.x - e.x) * isaret;
      const dy = (o.y - e.y) * isaret;
      const vx = e.K[0] * dx + e.K[1] * dy;
      const vy = e.K[2] * dx + e.K[3] * dy;
      const b = Math.hypot(vx, vy);
      if (cevrik) { ex += vy / b; ey -= vx / b; } else { ex += vx / b; ey += vy / b; }
    };
    if (g[c ^ 1]) yonKat(g[c ^ 1], c & 1 ? -1 : 1, false);
    if (g[c ^ 2]) yonKat(g[c ^ 2], c & 2 ? -1 : 1, true);
    const b = Math.hypot(ex, ey) || 1;
    ex /= b;
    ey /= b;
    const J = [e.J[0] * ex + e.J[1] * ey, -e.J[0] * ey + e.J[1] * ex, e.J[2] * ex + e.J[3] * ey, -e.J[2] * ey + e.J[3] * ex];
    const ad = `${taslak.koseler[c]}/${c}/${Math.round(Math.atan2(ey, ex) * 15)}`;
    let puan = bellek.get(ad);
    if (puan === undefined) {
      const puanlar = [[1, 0], [0, 1], [1, 1]].map(([a, d]) => {
        const X = (c & 1 ? -1 : 1) * (28 * a - 5);
        const Y = (c & 2 ? -1 : 1) * (28 * d - 5);
        return pulAra(katlar, e.x + J[0] * X + J[1] * Y, e.y + J[2] * X + J[3] * Y, J, 3.2, 0.3 * e.karsitlik)?.puan ?? 0;
      }).sort((p, q) => q - p);
      puan = puanlar[1]; // üçünden en az ikisi iyi olmalı
      bellek.set(ad, puan);
    }
    return { X: c & 1 ? S - 8 : 7, Y: c & 2 ? T - 8 : 7, x: e.x, y: e.y, J, puan, karsitlik: e.karsitlik };
  });
}

const KOSE_ESIGI = 0.82;

/**
 * Doğrulanmış gözlerden başlayıp pulları komşudan komşuya büyüterek bulur. Dönen kafes:
 * düğümleri (2 + aralik·i, 2 + aralik·j) gözesinde duran, kenarlarından birer düğüm taşan ızgara.
 */
function kafesKur(katlar, taslak, koseler) {
  const { m, n } = taslak;
  const saglam = koseler.filter((k) => k && k.puan >= KOSE_ESIGI);
  if (!saglam.length) return null;
  const enAzKarsitlik = 0.25 * Math.min(...saglam.map((k) => k.karsitlik));
  // Gerçek pullar bulanık fotoğrafta bile 0,94'ün, rastgele desenler ancak seyrek 0,85'in üstündedir.
  const esik = Math.max(0.75, Math.min(0.9, Math.max(...saglam.map((k) => k.puan)) - 0.06));

  const noktalar = [];
  const capalar = []; // [i, j, ağırlık, artık x, artık y] — düğüm birimiyle
  for (const k of saglam) {
    noktalar.push([k.X, k.Y, k.x, k.y, 1]);
    for (const [X, Y] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
      noktalar.push([k.X + X, k.Y + Y, k.x + X * k.J[0] + Y * k.J[1], k.y + X * k.J[2] + Y * k.J[3], 0.1]);
    }
  }
  const H = izdusumUydur(noktalar);
  const o = new Float64Array(6);
  for (const [X, Y, x, y, w] of noktalar) {
    H(X, Y, o);
    capalar.push([(X - 2) / 28, (Y - 2) / 28, w === 1 ? 1 : 0.25, x - o[0], y - o[1]]);
  }

  const GW = m + 1;
  const GH = n + 1;
  const N = GW * GH;
  const taban = new Float64Array(6 * N);
  for (let j = 0, q = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++, q++) {
      if (!H(2 + 28 * i, 2 + 28 * j, o)) return null;
      taban.set(o, 6 * q);
    }
  }

  // durum: 0 bekliyor, 1 bulundu, 2 bulunamadı (komşusu bulunursa yeniden denenir), 3 köşe (pul yok)
  const durum = new Uint8Array(N);
  durum[0] = durum[m] = durum[N - GW] = durum[N - 1] = 3;
  const deneme = new Uint8Array(N);
  const rx = new Float64Array(N);
  const ry = new Float64Array(N);
  const puan = new Float64Array(N);
  const destek = new Float64Array(N);
  const destekle = (i, j, guc) => {
    for (let b = Math.max(0, Math.ceil(j - 1.6)); b <= Math.min(n, j + 1.6); b++) {
      for (let a = Math.max(0, Math.ceil(i - 1.6)); a <= Math.min(m, i + 1.6); a++) {
        const q = b * GW + a;
        destek[q] += guc / (0.5 + (a - i) ** 2 + (b - j) ** 2);
        if (durum[q] === 2 && deneme[q] < 4) durum[q] = 0;
      }
    }
  };
  for (const c of capalar) if (c[2] === 1) destekle(c[0], c[1], 1);
  let bulunan = 0;
  let denenen = 0;
  const JJ = [0, 0, 0, 0];
  const dene = (i, j, sinir, yaricap) => {
    const q = j * GW + i;
    // Yerel doğrusal kestirim: komşu artıklarına uzaklıkla azalan ağırlıklarla düzlem uydurulur.
    let s0 = 1e-9, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, ax = 0, ay = 0, bxx = 0, bxy = 0, byx = 0, byy = 0, yakin = 0;
    const kat = (dx, dy, w, ux, uy) => {
      s0 += w; sx += w * dx; sy += w * dy; sxx += w * dx * dx; sxy += w * dx * dy; syy += w * dy * dy;
      ax += w * ux; ay += w * uy; bxx += w * dx * ux; bxy += w * dy * ux; byx += w * dx * uy; byy += w * dy * uy;
    };
    for (const c of capalar) {
      const dx = c[0] - i;
      const dy = c[1] - j;
      const u = dx * dx + dy * dy;
      if (u < 16) kat(dx, dy, c[2] / (0.4 + u) ** 2, c[3], c[4]);
    }
    for (let b = Math.max(0, j - 3); b <= Math.min(n, j + 3); b++) {
      for (let a = Math.max(0, i - 3); a <= Math.min(m, i + 3); a++) {
        const k = b * GW + a;
        if (durum[k] !== 1 || k === q) continue;
        const u = (a - i) ** 2 + (b - j) ** 2;
        if (u <= 2) yakin++;
        kat(a - i, b - j, puan[k] / (0.4 + u) ** 2, rx[k], ry[k]);
      }
    }
    const M = Float64Array.from([s0, 0, 0, sx, sxx + 0.06 * s0, 0, sy, sxy, syy + 0.06 * s0]);
    const u = Float64Array.from([ax, bxx, bxy]);
    const v = Float64Array.from([ay, byx, byy]);
    choleskyCoz(M.slice(), u, 3);
    choleskyCoz(M, v, 3);
    const t = 6 * q;
    JJ[0] = taban[t + 2] + u[1] / 28;
    JJ[1] = taban[t + 3] + u[2] / 28;
    JJ[2] = taban[t + 4] + v[1] / 28;
    JJ[3] = taban[t + 5] + v[2] / 28;
    denenen++;
    deneme[q]++;
    durum[q] = 2;
    const x = taban[t] + u[0];
    const y = taban[t + 1] + v[0];
    let b = pulAra(katlar, x, y, JJ, yaricap || (yakin >= 4 ? 1.4 : 2.4), enAzKarsitlik);
    // Kıvrımın hızlı değiştiği yerde pul beklenenden uzağa düşebilir.
    if (!yaricap && (!b || b.puan < sinir)) b = pulAra(katlar, x, y, JJ, 4.6, enAzKarsitlik);
    if (!b || b.puan < sinir) return;
    durum[q] = 1;
    puan[q] = b.puan;
    rx[q] = b.x - taban[t];
    ry[q] = b.y - taban[t + 1];
    bulunan++;
    destekle(i, j, b.puan);
  };
  for (;;) {
    let en = -1;
    let enDestek = 0.1;
    for (let q = 0; q < N; q++) if (!durum[q] && destek[q] > enDestek) { enDestek = destek[q]; en = q; }
    if (en < 0) break;
    dene(en % GW, (en / GW) | 0, esik, 0);
    if (denenen === 24 && bulunan < 5) return null;
  }
  const toplam = N - 4;
  if (bulunan < Math.max(4, 0.15 * toplam)) return null;
  // Lekeli, soluk pullar: dar bir çevrede daha düşük eşikle
  for (let q = 0; q < N; q++) if (durum[q] !== 1 && durum[q] !== 3) dene(q % GW, (q / GW) | 0, esik - 0.1, 1.1);

  // Yüzey: kenarlarda bir düğüm taşan ızgara. Doğrulanmamış gözler de ölçüm olarak girer;
  // uymuyorlarsa aykırı değer olarak elenirler.
  const olcek = Math.sqrt(Math.abs(taban[2] * taban[5] - taban[3] * taban[4]));
  const olcumler = [];
  for (let q = 0; q < N; q++) if (durum[q] === 1) olcumler.push([(q % GW) + 1, ((q / GW) | 0) + 1, rx[q], ry[q], puan[q] ** 4]);
  for (const c of capalar) if (c[2] === 1) olcumler.push([c[0] + 1, c[1] + 1, c[3], c[4], 1]);
  const yuzey = yuzeyUydur(m + 3, n + 3, olcumler, 0.01, 0.6 * olcek);
  const kafes = { aralik: 28, GW: m + 3, GH: n + 3, x: yuzey.x, y: yuzey.y, m, n, bulunan, toplam };
  for (let j = 0, q = 0; j < n + 3; j++) {
    for (let i = 0; i < m + 3; i++, q++) {
      H(2 + 28 * (i - 1), 2 + 28 * (j - 1), o);
      kafes.x[q] += o[0];
      kafes.y[q] += o[1];
    }
  }
  return kafes;
}

/** Kafesteki (X, Y) gözesinin piksel yeri; Catmull–Rom eğrileriyle ara değer. */
function kafesOku(kafes, X, Y, cikti) {
  const { GW, GH, aralik } = kafes;
  const i = (X - 2) / aralik + 1;
  const j = (Y - 2) / aralik + 1;
  const a = Math.min(GW - 2, Math.max(0, Math.floor(i)));
  const b = Math.min(GH - 2, Math.max(0, Math.floor(j)));
  const wx = katsayilar(i - a, a === 0, a === GW - 2);
  const wy = katsayilar(j - b, b === 0, b === GH - 2);
  let x = 0;
  let y = 0;
  for (let t = 0; t < 4; t++) {
    if (!wy[t]) continue;
    for (let s = 0; s < 4; s++) {
      if (!wx[s]) continue;
      const q = (b - 1 + t) * GW + a - 1 + s;
      x += wx[s] * wy[t] * kafes.x[q];
      y += wx[s] * wy[t] * kafes.y[q];
    }
  }
  cikti[0] = x;
  cikti[1] = y;
}

function katsayilar(f, ilk, son) {
  // Uçta eksik komşu, doğrusal uzatmayla (2·p0 − p1) tamamlanır.
  const w = [((-f + 2) * f - 1) * f * 0.5, ((3 * f - 5) * f * f + 2) * 0.5, ((-3 * f + 4) * f + 1) * f * 0.5, (f - 1) * f * f * 0.5];
  if (ilk) { w[1] += 2 * w[0]; w[2] -= w[0]; w[0] = 0; }
  if (son) { w[2] += 2 * w[3]; w[1] -= w[3]; w[3] = 0; }
  return w;
}

// =============================================================================================
// 5. Örnekleme: fotoğraftan göze başına 2 × 2 örneğe
// =============================================================================================

// Düzleştirilmiş resim W × H = 2(S + 6) × 2(T + 6) örnektir: k numaralı örnek X = (k − 6) / 2
// gözesine düşer. Böylece x gözesinin ortası 2x + 6 numaralı örnektir; kenarlarda 3'er göze pay
// vardır.

const PAY = 3;
const FAZ = 256;
/** Kübik B-spline ağırlıkları: hem ara değer verir hem de gürültüyü azaltır. */
const SPLINE = new Float32Array(4 * (FAZ + 1));
for (let i = 0; i <= FAZ; i++) {
  const f = i / FAZ;
  SPLINE.set([(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], 4 * i);
}

/**
 * Fotoğraflar ışığın yaklaşık karekökünü saklar; bulanıklık ise ışıkta doğrusaldır. Süzgecin
 * işini kolaylaştırmak için parlaklığın karesi alınır.
 */
function isikAl(kat) {
  if (!kat.isik) {
    const { v } = kat;
    const u = (kat.isik = havuz(`isik${kat.l}`, v.length, Uint16Array));
    for (let i = 0; i < u.length; i++) u[i] = v[i] * v[i];
  }
  return kat.isik;
}

/** Kafesteki en küçük ölçeğe göre piramitten kat seçer (göze başına en az ~2,4 piksel kalsın). */
function katSec(katlar, kafes) {
  const { GW, GH, x, y, aralik } = kafes;
  const olcekler = [];
  for (let j = 1; j < GH - 2; j++) {
    for (let i = 1; i < GW - 2; i++) {
      const q = j * GW + i;
      const a = (x[q + 1] - x[q]) / aralik;
      const b = (x[q + GW] - x[q]) / aralik;
      const c = (y[q + 1] - y[q]) / aralik;
      const d = (y[q + GW] - y[q]) / aralik;
      // En küçük tekil değer: gözenin en dar göründüğü yöndeki ölçek
      const t = a * a + b * b + c * c + d * d;
      const det = Math.abs(a * d - b * c);
      olcekler.push(Math.sqrt(Math.max(0, (t - Math.sqrt(Math.max(0, t * t - 4 * det * det))) / 2)));
    }
  }
  olcekler.sort((p, q) => p - q);
  const dar = olcekler[Math.floor(olcekler.length * 0.1)];
  let l = 0;
  while (l + 1 < katlar.length && dar / 2 ** (l + 1) >= 2.4) l++;
  return { kat: katlar[l], dar, orta: olcekler[olcekler.length >> 1] };
}

/** Bilinmeyen (fotoğrafın dışına düşen) örnekler −1 olur. */
function ornekle(kat, kafes, S, T) {
  const { en, boy, l } = kat;
  const v = isikAl(kat);
  const W = 2 * (S + 2 * PAY);
  const H = 2 * (T + 2 * PAY);
  const cikti = havuz('ham', W * H, Float32Array);
  // Yerler 3,5 gözede bir (7 örnekte bir) kafesten okunur, arası doğrusal doldurulur.
  const kay = 2 * kafes.aralik - 10;
  const f0 = Math.floor(kay / 7);
  const FW = Math.floor((W - 1 + kay) / 7) - f0 + 2;
  const FH = Math.floor((H - 1 + kay) / 7) - f0 + 2;
  const fx = new Float64Array(FW * FH);
  const fy = new Float64Array(FW * FH);
  const o = [0, 0];
  const k = 1 / 2 ** l;
  for (let j = 0, q = 0; j < FH; j++) {
    for (let i = 0; i < FW; i++, q++) {
      kafesOku(kafes, 2 - kafes.aralik + 3.5 * (i + f0), 2 - kafes.aralik + 3.5 * (j + f0), o);
      fx[q] = (o[0] + 0.5) * k - 0.5;
      fy[q] = (o[1] + 0.5) * k - 0.5;
    }
  }
  const sagSinir = en - 2;
  const altSinir = boy - 2;
  for (let j = 0; j < FH - 1; j++) {
    const y0 = (j + f0) * 7 - kay;
    for (let i = 0; i < FW - 1; i++) {
      const x0 = (i + f0) * 7 - kay;
      const q = j * FW + i;
      const ax = fx[q], bx = fx[q + 1] - ax, cx = fx[q + FW] - ax, dx = fx[q + FW + 1] - fx[q + FW] - bx;
      const ay = fy[q], by = fy[q + 1] - ay, cy = fy[q + FW] - ay, dy = fy[q + FW + 1] - fy[q + FW] - by;
      const xa = Math.max(0, -x0), xb = Math.min(7, W - x0);
      const ya = Math.max(0, -y0), yb = Math.min(7, H - y0);
      for (let b = ya; b < yb; b++) {
        const fb = b / 7;
        const sx = (bx + dx * fb) / 7;
        const sy = (by + dy * fb) / 7;
        let px = ax + cx * fb + sx * xa;
        let py = ay + cy * fb + sy * xa;
        let h = (y0 + b) * W + x0 + xa;
        for (let a = xa; a < xb; a++, h++, px += sx, py += sy) {
          if (!(px >= 1 && py >= 1 && px < sagSinir && py < altSinir)) { cikti[h] = -1; continue; }
          const ix = px | 0;
          const iy = py | 0;
          const u = (((px - ix) * FAZ + 0.5) | 0) << 2;
          const w = (((py - iy) * FAZ + 0.5) | 0) << 2;
          const w0 = SPLINE[u], w1 = SPLINE[u + 1], w2 = SPLINE[u + 2], w3 = SPLINE[u + 3];
          const p = (iy - 1) * en + ix - 1;
          const q1 = p + en;
          const q2 = q1 + en;
          const q3 = q2 + en;
          cikti[h] = SPLINE[w] * (w0 * v[p] + w1 * v[p + 1] + w2 * v[p + 2] + w3 * v[p + 3])
            + SPLINE[w + 1] * (w0 * v[q1] + w1 * v[q1 + 1] + w2 * v[q1 + 2] + w3 * v[q1 + 3])
            + SPLINE[w + 2] * (w0 * v[q2] + w1 * v[q2 + 1] + w2 * v[q2 + 2] + w3 * v[q2 + 3])
            + SPLINE[w + 3] * (w0 * v[q3] + w1 * v[q3 + 1] + w2 * v[q3 + 2] + w3 * v[q3 + 3]);
        }
      }
    }
  }
  return cikti;
}

/**
 * Yerel ortalama ve yayılmayla düzleme: gölge, mürekkep tonu ve damla boyu farkları gider.
 * A'da koyuluk artıdır; veri gözelerinin ortası 0, yayılması 1 olur. Ortalama yalnız veri
 * gözelerinin orta örneklerinden, (2r + 1)² gözelik kayan pencerede alınır. oran: her gözede
 * ortalama ışığın yayılmaya oranı (tam karanlık, A'da bu değere denk gelir).
 */
function duzle(ham, S, T, harita, r = 7) {
  const W = 2 * (S + 2 * PAY);
  const A = havuz('duz', ham.length, Float32Array);
  const oran = havuz('oran', S * T, Float32Array);
  const n = new Float64Array(S); // pencerenin sütun toplamları: adet, toplam, kareler toplamı
  const t = new Float64Array(S);
  const u = new Float64Array(S);
  const satirKat = (y, isaret) => {
    for (let x = 0, h = (2 * y + 2 * PAY) * W + 2 * PAY, q = y * S; x < S; x++, h += 2, q++) {
      const v = ham[h];
      if (v < 0 || harita[q]) continue;
      n[x] += isaret;
      t[x] += isaret * v;
      u[x] += isaret * v * v;
    }
  };
  for (let y = 0; y < r; y++) satirKat(y, 1);
  const ort = new Float32Array(S);
  const ters = new Float32Array(S);
  for (let y = 0; y < T; y++) {
    if (y + r < T) satirKat(y + r, 1);
    if (y > r) satirKat(y - r - 1, -1);
    let N = 0, X = 0, Y = 0;
    for (let x = 0; x < r; x++) { N += n[x]; X += t[x]; Y += u[x]; }
    for (let x = 0; x < S; x++) {
      if (x + r < S) { N += n[x + r]; X += t[x + r]; Y += u[x + r]; }
      if (x > r) { N -= n[x - r - 1]; X -= t[x - r - 1]; Y -= u[x - r - 1]; }
      const m = N < 12 ? 0 : X / N;
      ort[x] = m;
      ters[x] = N < 12 ? 0 : 1 / Math.sqrt(Math.max(Y / N - m * m, 1e-4 * m * m + 1));
      oran[y * S + x] = m * ters[x];
    }
    // Gözenin iki örnek satırı; kenar gözeler payı da doldurur.
    const son = y === T - 1 ? 2 * (T + 2 * PAY) : 2 * y + 2 * PAY + 2;
    for (let j = y ? 2 * y + 2 * PAY : 0; j < son; j++) {
      for (let i = 0, h = j * W; i < W; i++, h++) {
        const v = ham[h];
        const x = i < 2 * PAY ? 0 : i >= W - 2 * PAY ? S - 1 : (i - 2 * PAY) >> 1;
        A[h] = v < 0 ? 0 : (ort[x] - v) * ters[x];
      }
    }
  }
  return { A, oran };
}

// =============================================================================================
// 6. Denkleştirici: bulanıklığı geri alan süzgeç
// =============================================================================================

// Bulanık fotoğrafta her örnek, komşu damlaların da izini taşır. Süzgeç, gözenin çevresindeki
// 61 örneğin ağırlıklı toplamıdır; ağırlıklar bitlere en iyi uyacak biçimde en küçük karelerle
// bulunur. Bitler başta bilinmediği için önce birkaç olağan bulanıklığa göre hesapla kurulmuş
// süzgeçler denenir; sonra süzgeç kendi kararlarıyla ve çözülmüş bitlerle yeniden eğitilir.

const TAP = [];
for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.3) TAP.push([x, y]);
TAP.sort((p, q) => p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2);
const TAPS = TAP.length;
const IC_TAPS = 37; // ortaya 3,2 örnekten yakın olanlar: hafif bulanıklığa yeter
const kaymalar = new Map();
function tapKaymasi(W) {
  if (!kaymalar.has(W)) kaymalar.set(W, Int32Array.from(TAP, ([x, y]) => y * W + x));
  return kaymalar.get(W);
}

/** Yayılması (xx, xy, yy; göze²) bilinen Gauss biçimli iz için en küçük hatalı süzgeç. */
function suzgecKur(xx, xy, yy, gurultu) {
  const det = xx * yy - xy * xy;
  const K = 9 * 9;
  const izler = new Float64Array(TAPS * K);
  TAP.forEach(([p, q], t) => {
    for (let k = 0; k < K; k++) {
      const x = p / 2 - (k % 9) + 4;
      const y = q / 2 - Math.floor(k / 9) + 4;
      izler[t * K + k] = Math.exp(-(yy * x * x - 2 * xy * x * y + xx * y * y) / (2 * det));
    }
  });
  const M = new Float64Array(TAPS * TAPS);
  const h = new Float64Array(TAPS);
  for (let i = 0; i < TAPS; i++) {
    h[i] = izler[i * K + 40];
    for (let j = 0; j <= i; j++) {
      let s = i === j ? gurultu : 0;
      for (let k = 0; k < K; k++) s += izler[i * K + k] * izler[j * K + k];
      M[i * TAPS + j] = s;
    }
  }
  choleskyCoz(M, h, TAPS);
  return Float32Array.from(h);
}

let aile = null;
/** Olağan süzgeçler: { odak: her yöne eşit bulanıklık, titreme: bir yönde uzayan iz }. */
function suzgecAilesi() {
  if (aile) return aile;
  aile = { odak: [0.34, 0.46, 0.58, 0.72].map((s) => suzgecKur(s * s, 0, s * s, 0.03)), titreme: [] };
  for (const [boy, kisa] of [[0.62, 0.38], [0.85, 0.42]]) {
    for (let a = 0; a < 6; a++) {
      const c = Math.cos((a * Math.PI) / 6);
      const s = Math.sin((a * Math.PI) / 6);
      const p = boy * boy;
      const q = kisa * kisa;
      aile.titreme.push(suzgecKur(p * c * c + q * s * s, (p - q) * c * s, p * s * s + q * c * c, 0.03));
    }
  }
  return aile;
}

/** Olağan süzgeçleri örnek yerlerinde dener; en temiz sonuç verenler önde: [{ w, d }]. */
function suzgecSec(A, W, yerler) {
  const z = new Float32Array(yerler.length);
  const dene = (w) => {
    suz(A, W, w, yerler, z);
    return { w, d: dagilim(z) };
  };
  const { odak, titreme } = suzgecAilesi();
  let sonuc = odak.map(dene);
  if (Math.min(...sonuc.map((s) => s.d)) > 0.08) sonuc = sonuc.concat(titreme.map(dene));
  return sonuc.sort((p, q) => p.d - q.d);
}

/** Süzgeci verilen örnek yerlerinde uygular; w'nin 61. sayısı (varsa) sabit terimdir. */
function suz(A, W, w, yerler, cikti) {
  const kay = tapKaymasi(W);
  const n = yerler.length;
  cikti.fill(w[TAPS] || 0, 0, n);
  let enCok = 0;
  for (let t = 0; t < TAPS; t++) enCok = Math.max(enCok, Math.abs(w[t]));
  const agir = []; // çok küçük ağırlıklar atlanır
  for (let t = 0; t < TAPS; t++) if (Math.abs(w[t]) > 0.003 * enCok) agir.push(t);
  while (agir.length % 4) agir.push(-1);
  for (let t = 0; t < agir.length; t += 4) {
    const [t0, t1, t2, t3] = [agir[t], agir[t + 1], agir[t + 2], agir[t + 3]];
    const w0 = w[t0], w1 = t1 < 0 ? 0 : w[t1], w2 = t2 < 0 ? 0 : w[t2], w3 = t3 < 0 ? 0 : w[t3];
    const k0 = kay[t0], k1 = t1 < 0 ? 0 : kay[t1], k2 = t2 < 0 ? 0 : kay[t2], k3 = t3 < 0 ? 0 : kay[t3];
    for (let i = 0; i < n; i++) {
      const p = yerler[i];
      cikti[i] += w0 * A[p + k0] + w1 * A[p + k1] + w2 * A[p + k2] + w3 * A[p + k3];
    }
  }
}

/** Süzgeci bütün gözelere uygular. */
function suzHepsi(A, W, w, S, T, cikti) {
  const kay = tapKaymasi(W);
  let enCok = 0;
  for (let t = 0; t < TAPS; t++) enCok = Math.max(enCok, Math.abs(w[t]));
  const agir = [];
  for (let t = 0; t < TAPS; t++) if (Math.abs(w[t]) > 0.003 * enCok) agir.push([w[t], kay[t]]);
  while (agir.length % 4) agir.push([0, 0]);
  cikti.fill(w[TAPS] || 0);
  for (let y = 0, o = 0; y < T; y++, o += S) {
    const p0 = 2 * (y + PAY) * W + 2 * PAY;
    for (let t = 0; t < agir.length; t += 4) {
      const [[w0, k0], [w1, k1], [w2, k2], [w3, k3]] = [agir[t], agir[t + 1], agir[t + 2], agir[t + 3]];
      for (let x = 0, p = p0; x < S; x++, p += 2) cikti[o + x] += w0 * A[p + k0] + w1 * A[p + k1] + w2 * A[p + k2] + w3 * A[p + k3];
    }
  }
}

/** |z|'nin göreli dağılımı: iki değerli temiz işarette 0, saf gürültüde 0,57. */
function dagilim(z) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < z.length; i++) { a += Math.abs(z[i]); b += z[i] * z[i]; }
  return (b * z.length) / (a * a + 1e-12) - 1;
}

/** En küçük kareler toplamı: satırlar dörder dörder işlenir (iki kat hızlı). */
class EnKucukKareler {
  /** K: bilinmeyen sayısı; sabit: küçülmesi istenmeyen sabit terimin yeri. */
  constructor(K, sabit) {
    this.K = K;
    this.sabit = sabit;
    this.M = new Float64Array(K * K);
    this.h = new Float64Array(K);
    this.f = new Float64Array(4 * K); // sıradaki satırlar
    this.t = new Float64Array(4);
    this.dolu = 0;
    this.agirlik = 0;
  }

  /** Satırı f[o …]'a yazmış olan, hedefini ve ağırlığını bildirir. */
  bitir(hedef, g) {
    const { K, f, dolu } = this;
    this.agirlik += g;
    const q = Math.sqrt(g);
    if (q !== 1) for (let i = dolu * K; i < dolu * K + K; i++) f[i] *= q;
    this.t[dolu] = hedef * q;
    if (++this.dolu === 4) this.bosalt();
  }

  bosalt() {
    const { K, f, t, M, h } = this;
    if (!this.dolu) return;
    f.fill(0, this.dolu * K);
    t.fill(0, this.dolu);
    const K2 = 2 * K, K3 = 3 * K;
    for (let a = 0, q = 0; a < K; a++, q += K) {
      const u0 = f[a], u1 = f[a + K], u2 = f[a + K2], u3 = f[a + K3];
      h[a] += u0 * t[0] + u1 * t[1] + u2 * t[2] + u3 * t[3];
      for (let b = 0; b <= a; b++) M[q + b] += u0 * f[b] + u1 * f[b + K] + u2 * f[b + K2] + u3 * f[b + K3];
    }
    this.dolu = 0;
  }

  coz(sirt = 3e-3) {
    this.bosalt();
    const { K, M, h } = this;
    for (let a = 0; a < K; a++) M[a * (K + 1)] += (a === this.sabit ? 1e-6 : sirt) * this.agirlik + 1e-9;
    choleskyCoz(M, h, K);
    return Float32Array.from(h);
  }
}

/** İlk `uc` ağırlığı ve sonda sabit terimi olan çözümü, tam boy süzgece çevirir. */
function suzgecYap(h, uc) {
  const w = new Float32Array(TAPS + 1);
  for (let t = 0; t < uc; t++) w[t] = h[t];
  w[TAPS] = h[uc];
  return w;
}

/**
 * Süzgeci kendi kararlarıyla eğitir. `uc`: süzgecin kaç örneğe bakacağı (ortadan dışa).
 * `kunye` ({ yer, bit }) verilirse sonuç, bitleri kesin bilinen künye gözeleriyle ayarlanır.
 */
function kararlaEgit(A, W, w, yerler, tekrar, uc = TAPS, kunye = null) {
  const kay = tapKaymasi(W);
  const K = uc + 1;
  const z = new Float32Array(yerler.length);
  for (let tur = 0; tur < tekrar; tur++) {
    suz(A, W, w, yerler, z);
    const e = new EnKucukKareler(K, uc);
    for (let i = 0; i < yerler.length; i++) {
      const o = e.dolu * K;
      for (let t = 0; t < uc; t++) e.f[o + t] = A[yerler[i] + kay[t]];
      e.f[o + uc] = 1;
      e.bitir(z[i] > 0 ? 1 : -1, 1);
    }
    const h = e.coz();
    w = tur === tekrar - 1 && kunye ? kunyeyleAyarla(A, kay, h, e.M, uc, kunye) : suzgecYap(h, uc);
  }
  return w;
}

// Damla izinin olası biçimleri: Gauss çanı ve ikinci dereceden bükülmeleri (yarım göze birimi).
const IZ_BICIMLERI = [[0, 0], [2, 0], [1, 1], [0, 2]];
const IZ_YAYILMALARI = [0.8, 1, 1.2, 1.6, 2];

/**
 * Kendi kararlarıyla eğitilen süzgeç, kararları yanlışsa yanlışı öğrenir. Künyenin 512 biti ise
 * kesindir ama 62 bilinmeyene azdır. Bu yüzden süzgeç beş temel süzgecin karışımı olarak aranır:
 * kendi eğittiği h ile, pürüzsüz iz biçimlerine göre kurulmuş dört süzgeç (C⁻¹·iz). Künye yalnız
 * karışımın altı katsayısını belirler. `ayrik`: örneklerin ortak değişintisinin Cholesky çarpanı.
 */
function kunyeyleAyarla(A, kay, h, ayrik, uc, { yer, bit }) {
  const K = uc + 1;
  const n = yer.length;
  const X = new Float32Array(n * K);
  for (let i = 0; i < n; i++) {
    for (let t = 0; t < uc; t++) X[i * K + t] = A[yer[i] + kay[t]];
    X[i * K + uc] = 1;
  }
  // Temel süzgeç, künyedeki çıktısının gücü 1 olacak biçimde ölçeklenir.
  const temelKur = (w) => {
    const z = new Float64Array(n);
    let guc = 0;
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (let t = 0; t < K; t++) v += w[t] * X[i * K + t];
      z[i] = v;
      guc += v * v;
    }
    const k = Math.sqrt(n / (guc + 1e-12));
    return { w: w.map((v) => v * k), z: z.map((v) => v * k) };
  };
  const ilk = temelKur(Float64Array.from(h));
  let enIyi = null;
  let enAz = Infinity;
  for (const s of IZ_YAYILMALARI) {
    const temeller = [ilk, ...IZ_BICIMLERI.map(([a, b]) => {
      const iz = new Float64Array(K);
      for (let t = 0; t < uc; t++) {
        const [x, y] = TAP[t];
        iz[t] = Math.exp(-(x * x + y * y) / (2 * s * s)) * (x / s) ** a * (y / s) ** b;
      }
      ayrikCoz(ayrik, iz, K);
      return temelKur(iz);
    })];
    const L = temeller.length + 1;
    const e = new EnKucukKareler(L, L - 1);
    for (let i = 0; i < n; i++) {
      const o = e.dolu * L;
      temeller.forEach(({ z }, j) => { e.f[o + j] = z[i]; });
      e.f[o + L - 1] = 1;
      e.bitir(bit[i], 1);
    }
    const c = e.coz(0.01);
    let artik = 0;
    for (let i = 0; i < n; i++) artik += (temeller.reduce((v, { z }, j) => v + c[j] * z[i], c[L - 1]) - bit[i]) ** 2;
    if (artik >= enAz) continue;
    enAz = artik;
    enIyi = new Float64Array(K);
    temeller.forEach(({ w }, j) => { for (let t = 0; t < K; t++) enIyi[t] += c[j] * w[t]; });
    enIyi[uc] += c[L - 1];
  }
  return suzgecYap(enIyi, uc);
}

// =============================================================================================
// 7. Künye ve yön
// =============================================================================================

// Bulunan kafesin hangi köşesinin sol üst olduğu bilinmez. Sekiz bakışım (dört dönüş ve
// aynadaki görüntüleri) künyeyle sınanır.

const BAKISIM = [[0, 0, 0], [0, 1, 1], [1, 1, 0], [1, 0, 1], [0, 1, 0], [0, 0, 1], [1, 0, 0], [1, 1, 1]];

/** Asıl (x, y) gözesinin bulunan ızgaradaki yeri; S2, T2 bulunan ızgaranın boyları. */
function cevir([degis, ax, ay], x, y, S2, T2) {
  const u = degis ? y : x;
  const v = degis ? x : y;
  return [ax ? S2 - 1 - u : u, ay ? T2 - 1 - v : v];
}

const haritalar = new Map();

/**
 * Bulunan m2 × n2 ızgarada, verilen yönde künye ve gövde bitlerinin gözeleri (y·S2 + x).
 * Fotoğraftan fotoğrafa değişmediği için saklanır.
 */
function yerHaritasi(m2, n2, bakisim) {
  const ad = `${m2}/${n2}/${bakisim}`;
  let h = haritalar.get(ad);
  if (h) return h;
  if (haritalar.size > 24) haritalar.clear();
  const S2 = 28 * m2 + 5;
  const T2 = 28 * n2 + 5;
  const [m, n] = bakisim[0] ? [n2, m2] : [m2, n2];
  const { S, kunyeYeri, govdeYeri } = izgara(m, n);
  const [degis, ax, ay] = bakisim;
  const kur = (yerler) => yerler.map((g) => {
    const y = Math.floor(g / S);
    const x = g - y * S;
    const u = degis ? y : x;
    const v = degis ? x : y;
    return (ay ? T2 - 1 - v : v) * S2 + (ax ? S2 - 1 - u : u);
  });
  let govde = null;
  h = { m, n, kunyeGoze: kur(kunyeYeri), get govdeGoze() { return (govde ??= kur(govdeYeri)); } };
  haritalar.set(ad, h);
  return h;
}

/**
 * f silinti ve t hatayla onarılan n baytlık bir sözcüğün rastlantı eseri "onarılmış" olma
 * olasılığı milyarda biri aşıyorsa onarıma güvenilmez.
 */
function guvenilir(n, p, f, t) {
  let log = -(p - f) * Math.log(256);
  for (let i = 0; i < t; i++) log += Math.log(((n - f - i) / (i + 1)) * 255);
  return log < Math.log(1e-9);
}

// Künyenin ilk üç baytı hep aynıdır: büyülü sayı ve sürüm. Yanlış yönler bununla çabuk elenir.
const KUNYE_BASI = (() => {
  const b = kunyeSozcugu({ tur: 0, no: 0, D: 1, E: 0, p: 64, uzunluk: 0, crc: 0 });
  return Int8Array.from({ length: 24 }, (_, i) => ((b[i >> 3] >> (i & 7)) & 1 ? 1 : -1));
})();

function kunyeDene(z) {
  let uyum = 0;
  let toplam = 0;
  for (let i = 0; i < 24; i++) { uyum += z[i] * KUNYE_BASI[i]; toplam += Math.abs(z[i]); }
  if (uyum < 0.12 * toplam) return null;
  const ham = new Uint8Array(64);
  const guven = new Float64Array(64);
  for (let i = 0; i < 64; i++) {
    let g = Infinity;
    for (let b = 0; b < 8; b++) {
      const v = z[8 * i + b];
      if (v > 0) ham[i] |= 1 << b;
      g = Math.min(g, Math.abs(v));
    }
    guven[i] = g;
  }
  const S = new Uint8Array(48);
  rsSendrom(ham, 48, S);
  const sira = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => guven[a] - guven[b]);
  for (const f of [0, 12, 22, 30]) {
    const sozcuk = ham.slice();
    const hata = rsCoz(sozcuk, 48, sira.slice(0, f), S);
    if (hata < 0 || !guvenilir(64, 48, f, hata)) continue;
    const kunye = kunyeOku(sozcuk);
    if (kunye) return { kunye, sozcuk };
  }
  return null;
}

/**
 * Aynı kâğıdın başka bir yaprağı okunmuşsa künyenin yalnız sıra numarası bilinmiyordur: bütün
 * olası künyeler hesaplanıp z ile karşılaştırılır. Üçte bire yakın hatayla bile şaşmaz.
 */
function kunyeTani(z, tanidik) {
  let toplam = 0;
  for (let i = 0; i < 512; i++) toplam += Math.abs(z[i]);
  let enIyi = null;
  let ilk = 0;
  let ikinci = 0;
  for (const { D, E, ...kalan } of tanidik) {
    for (let no = 0; no < D + E; no++) {
      const kunye = { ...kalan, D, E, no };
      const sozcuk = kunyeSozcugu(kunye);
      let uyum = 0;
      for (let i = 0; i < 512; i++) uyum += (sozcuk[i >> 3] >> (i & 7)) & 1 ? z[i] : -z[i];
      if (uyum > ilk) { ikinci = ilk; ilk = uyum; enIyi = { kunye, sozcuk }; }
      else if (uyum > ikinci) ikinci = uyum;
    }
  }
  return ilk > 0.4 * toplam && ilk - ikinci > 0.15 * toplam ? enIyi : null;
}

/**
 * Künyeyi sekiz yönde arar. oku(gozeler, z): verilen gözelerin kestirimlerini z'ye yazar.
 * tanidik: önceden bilinen künyeler (aynı kâğıdın başka yaprakları).
 */
function kunyeAra(m2, n2, oku, tanidik) {
  const z = new Float32Array(512);
  for (const bakisim of BAKISIM) {
    const h = yerHaritasi(m2, n2, bakisim);
    oku(h.kunyeGoze, z);
    const s = kunyeDene(z) ?? kunyeTani(z, tanidik.filter((k) => k.m === h.m && k.n === h.n));
    if (s) return { ...s, bakisim };
  }
  return null;
}

/** Gözelerin orta örneklerinin düzleştirilmiş resimdeki sıraları. */
function ornekSirasi(gozeler, S) {
  const W = 2 * (S + 2 * PAY);
  return gozeler.map((g) => 2 * (Math.floor(g / S) + PAY) * W + 2 * ((g % S) + PAY));
}

// =============================================================================================
// 8. Kestirim: bulanık örneklerden bitlere
// =============================================================================================

// Doğrusal süzgeç bulanıklığı geri alırken gürültüyü büyütür. Bitlerin çoğu doğru kestirilince
// daha iyisi yapılabilir: her damlanın çevresine bıraktığı iz resmin kendisinden ölçülür, şimdiki
// kestirimlere göre bütün komşuların izi çıkarılır, geriye kalandan her göze yeniden kestirilir.
//
// Gravür yüzünden damlaların boyu değişir: açık yerdeki damlanın alanı koyu yerdekinin üçte
// biridir. Tek bir eşik ya küçük damlaları kâğıt ya da sıkışık kâğıt gözelerini mürekkep sanır.
// Bu yüzden her gözenin damla boyu da kestirilir. İki ölçü birlikte kullanılır: yakın çevredeki
// kâğıdın ve mürekkebin ortalama düzeyi (yumuşak geçişli resimde iyidir) ve komşuların damla
// boylarına bakan bir olasılık hesabı (ince çizgili gravürde iyidir). Hangisine ne kadar
// güvenileceğini, bitleri kesin bilinen gözeler (künye ve çözülmüş öbekler) belirler.

const KP = 5; // değer ızgarasının kenar payı (göze)

// Bir damlanın izi, süzgeçle aynı 61 yarım gözelik komşuluktadır. Örneklerin dörtte biri göze
// ortasına, kalanı kenar ve köşelere düşer; her bölüğe izin başka noktaları değer.
const BOLUKLER = [0, 1, 2, 3].map((f) => TAP.map(([x, y], t) => ({ x, y, t })).filter(({ x, y }) => ((x & 1) | ((y & 1) << 1)) === f));

// Damla boyu basamakları: gözenin mürekkeple örtülü payı (1 = tam karanlık).
const DAMLALAR = Float64Array.from({ length: 6 }, (_, j) => 0.2 * 6.25 ** (j / 5));
// Komşu gözenin damlası bu olasılıkla başka boydadır; [yarıçap, ağırlık]: 3 × 3 ve 5 × 5 göze.
const BOY_DEGISIR = 0.5;
const BOY_KOMSULARI = [[1, 0.8], [2, 0.4]];
// Bilinen bit yokken iki kestirimin ağırlığı ve sabit kayma; bu ön bilginin gücü.
const TARTI = [0.7, 0.4, 0];
const TARTI_GUCU = 4;

/** 1 / (1 + e^−x), yaklaşık. */
function olasilik(x) {
  const t = 0.5 * x;
  if (t >= 3) return 1;
  if (t <= -3) return 0;
  const k = t * t;
  return 0.5 + (0.5 * t * (27 + k)) / (27 + 9 * k);
}

const USTEL = Float64Array.from({ length: 60 * 32 + 2 }, (_, i) => Math.exp(i / 32 - 30));
/** e^x, çizelgeden; x −30 … 30 arasına kırpılır. */
function ustel(x) {
  const t = x <= -30 ? 0 : x >= 30 ? 60 * 32 : 32 * (x + 30);
  const i = t | 0;
  return USTEL[i] + (t - i) * (USTEL[i + 1] - USTEL[i]);
}

const LN = Float64Array.from({ length: 2048 }, (_, i) => Math.log(1 + (i + 0.5) / 2048));
const kayan = new Float32Array(1);
const kayanBitleri = new Int32Array(kayan.buffer);
/** ln x, çizelgeden: üs ve anlamlı kısım kayan noktalı sayının bitlerinden alınır. */
function ln(x) {
  kayan[0] = x;
  const b = kayanBitleri[0];
  return ((b >> 23) - 127) * Math.LN2 + LN[(b >> 12) & 2047];
}

/** Her gözenin (2r + 1)² gözelik çevresindeki toplam. */
function kutu(a, S, T, r, cikti) {
  const ara = havuz('kutuAra', S * T, Float32Array);
  for (let y = 0, o = 0; y < T; y++, o += S) {
    let s = 0;
    for (let x = 0; x < r; x++) s += a[o + x];
    for (let x = 0; x < S; x++) {
      if (x + r < S) s += a[o + x + r];
      if (x > r) s -= a[o + x - r - 1];
      ara[o + x] = s;
    }
  }
  const sutun = havuz('kutuSutun', S, Float64Array).fill(0);
  for (let y = 0, o = 0; y < r; y++) for (let x = 0; x < S; x++, o++) sutun[x] += ara[o];
  for (let y = 0, o = 0; y < T; y++, o += S) {
    if (y + r < T) for (let x = 0, q = o + r * S; x < S; x++, q++) sutun[x] += ara[q];
    if (y > r) for (let x = 0, q = o - (r + 1) * S; x < S; x++, q++) sutun[x] -= ara[q];
    for (let x = 0; x < S; x++) cikti[o + x] = sutun[x];
  }
  return cikti;
}

const isaretHaritalari = new Map();

/**
 * Göz ve pulların bilinen resmi: pay[g], işaret gözesinin mürekkeple örtülü payı (0 … 1);
 * pullar: pul ortalarının sıraları.
 */
function isaretler(m, n) {
  const ad = m * 1000 + n;
  if (isaretHaritalari.has(ad)) return isaretHaritalari.get(ad);
  const { S, T } = izgara(m, n);
  const pay = new Float32Array(S * T);
  const pullar = [];
  const daire = (x, y, r) => { // (x, y) gözesinin r yarıçaplı daireyle örtülü payı
    let c = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (Math.hypot(x + (i - 3.5) / 8, y + (j - 3.5) / 8) < r) c++;
    return c / 64;
  };
  const koy = (cx, cy, r, payi) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) pay[(cy + y) * S + cx + x] = payi(x, y);
  };
  for (const y of [7, T - 8]) {
    for (const x of [7, S - 8]) koy(x, y, 7, (a, b) => daire(a, b, 7.5) - daire(a, b, 75 / 14) + daire(a, b, 45 / 14));
  }
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= m; i++) {
      if ((i === 0 || i === m) && (j === 0 || j === n)) continue;
      koy(2 + 28 * i, 2 + 28 * j, 2, (a, b) => daire(a, b, 1.5));
      pullar.push((2 + 28 * j) * S + 2 + 28 * i);
    }
  }
  const h = { pay, pullar };
  isaretHaritalari.set(ad, h);
  return h;
}

/** Düzleştirilmiş resmin bütün gözelerinin kestirimi. Diziler (S × T), bulunan ızgaranın sırasındadır. */
class Kestirim {
  constructor(resim, m, n) {
    const { S, T, harita } = izgara(m, n);
    const N = S * T;
    const dizi = (ad, deger = 0) => havuz(ad, N, Float32Array).fill(deger);
    Object.assign(this, { S, T, N, m, n, harita, W: 2 * (S + 2 * PAY), PW: S + 2 * KP });
    this.bilinen = havuz('bilinen', N, Int8Array).fill(0); // kesin bilinen bitler: ±1
    this.u = dizi('u'); //         gözenin ölçülen koyuluğu
    this.L = dizi('L'); //         log-olabilirlik oranı; artı: mürekkep
    this.p = dizi('olasi'); //     mürekkep olma olasılığı
    this.m0 = dizi('m0', -1); //   çevredeki kâğıdın ve mürekkebin düzeyi
    this.m1 = dizi('m1', 1);
    this.s = dizi('gurultu', 0.3); // u'nun gürültü gücü
    this.P = havuz('deger', this.PW * (T + 2 * KP), Float32Array).fill(-1); // beklenen koyuluk
    this.R = havuz('artik', resim.A.length, Float32Array);
    this.boyPayi = new Float64Array(DAMLALAR.length).fill(1 / DAMLALAR.length);
    this.tarti = TARTI;
    this.olculu = false; // koyuluklar resmin kendi ölçüsünde mi?
    this.resimKoy(resim);
  }

  /** Düzleştirilmiş resmi (yeniden) koyar. Sıfır örnek, fotoğrafın dışında kalmış demektir. */
  resimKoy({ A, oran }) {
    const { S, T, N, W, harita } = this;
    Object.assign(this, { A, oran });
    const var_ = (this.var = havuz('var', N, Float32Array));
    for (let y = 0, g = 0; y < T; y++) {
      for (let x = 0, p = 2 * (y + PAY) * W + 2 * PAY; x < S; x++, g++, p += 2) var_[g] = harita[g] || !A[p] ? 0 : 1;
    }
    // Pencerelerdeki veri gözesi sayıları
    this.adet = new Map([2, 4, 6].map((r) => [r, kutu(var_, S, T, r, havuz(`adet${r}`, N, Float32Array))]));
  }

  /** İlk kestirim: doğrusal süzgecin çıktısı. */
  dogrusal(w) {
    const { S, T, N, W, bilinen, u, L, m0, m1, p, var: var_ } = this;
    suzHepsi(this.A, W, w, S, T, u);
    for (let g = 0; g < N; g++) {
      const t = bilinen[g];
      p[g] = !var_[g] ? 0 : t ? (t > 0 ? 1 : 0) : olasilik(u[g] / 0.15);
    }
    this.duzeyOlc();
    this.gurultuOlc(1);
    for (let g = 0; g < N; g++) {
      if (!var_[g]) { L[g] = 0; continue; }
      L[g] = (0.5 * (m1[g] - m0[g]) * (2 * u[g] - m0[g] - m1[g])) / this.s[g];
      if (!bilinen[g]) p[g] = olasilik(0.9 * L[g]);
    }
    this.s.fill(0.7 * this.s2);
    this.beklenenYaz();
  }

  /** Bir yineleme: izi ölç, beklenen resmi çıkar, kalanı süz, yeniden değerlendir. */
  yinele() {
    const { S, T, W, PW, P, R, u } = this;
    this.izOlc();
    this.artikCikar();
    const w = this.artikSuzgeci();
    suzHepsi(R, W, w, S, T, u);
    for (let y = 0, g = 0; y < T; y++) for (let x = 0, c = (y + KP) * PW + KP; x < S; x++, g++, c++) u[g] += P[c];
    this.degerlendir();
  }

  /**
   * Kâğıt ve mürekkep düzeyleri: 5 × 5 gözenin olasılıkla tartılmış ortalaması. Az örnek varsa
   * 13 × 13'ünküne, o da bütün sayfanınkine yaslanır; gözenin kendisi hesaba katılmaz.
   */
  duzeyOlc() {
    const { S, T, N, u, p, m0, m1, adet, var: var_ } = this;
    const dizi = (ad) => havuz(ad, N, Float32Array);
    const a = dizi('kutuA');
    const b = dizi('kutuB');
    let top0 = 0, top1 = 0, n0 = 0, n1 = 0;
    for (let g = 0; g < N; g++) {
      const v = var_[g];
      a[g] = p[g] * v * u[g];
      b[g] = (1 - p[g]) * v * u[g];
      top1 += a[g];
      top0 += b[g];
      n1 += p[g] * v;
      n0 += (1 - p[g]) * v;
    }
    top1 /= n1 + 1e-9;
    top0 /= n0 + 1e-9;
    const p1 = kutu(p, S, T, 2, dizi('kutu1'));
    const a1 = kutu(a, S, T, 2, dizi('kutu2'));
    const b1 = kutu(b, S, T, 2, dizi('kutu3'));
    const p2 = kutu(p, S, T, 6, dizi('kutu4'));
    const a2 = kutu(a, S, T, 6, dizi('kutu5'));
    const b2 = kutu(b, S, T, 6, dizi('kutu6'));
    const s1 = adet.get(2);
    const s2 = adet.get(6);
    for (let g = 0; g < N; g++) {
      const q = var_[g] - p[g];
      let x1 = (a1[g] - a[g] + (2 * (a2[g] + 4 * top1)) / (p2[g] + 4)) / (p1[g] - p[g] + 2);
      let x0 = (b1[g] - b[g] + (2 * (b2[g] + 4 * top0)) / (s2[g] - p2[g] + 4)) / (s1[g] - p1[g] - q + 2);
      if (x1 - x0 < 0.15 * (top1 - top0)) {
        const o = 0.5 * (x0 + x1);
        x0 = o - 0.075 * (top1 - top0);
        x1 = o + 0.075 * (top1 - top0);
      }
      m0[g] = x0;
      m1[g] = x1;
    }
  }

  /**
   * Yerel gürültü gücü: 9 × 9 gözedeki sapmaların ortalaması (kat: ondan alınacak pay). Hep
   * siyah ya da hep beyaz çıkan bölge (leke, karalama, yırtık) güvenilmezdir. hata verilmezse
   * her gözenin yakın düzeye uzaklığı alınır.
   */
  gurultuOlc(kat, hata = null) {
    const { S, T, N, u, m0, m1, p, bilinen, adet, s, var: var_ } = this;
    const dizi = (ad) => havuz(ad, N, Float32Array);
    const isaret = dizi('kutuB');
    if (!hata) {
      hata = dizi('kutuA');
      for (let g = 0; g < N; g++) {
        const d0 = (u[g] - m0[g]) ** 2;
        const d1 = (u[g] - m1[g]) ** 2;
        hata[g] = !var_[g] ? 0 : Math.min(4, bilinen[g] ? (bilinen[g] > 0 ? d1 : d0) : Math.min(d0, d1));
        isaret[g] = !var_[g] ? 0 : d0 > d1 ? 1 : -1;
      }
    } else for (let g = 0; g < N; g++) isaret[g] = !var_[g] ? 0 : p[g] > 0.5 ? 1 : -1;
    const e4 = kutu(hata, S, T, 4, dizi('kutu1'));
    const i2 = kutu(isaret, S, T, 2, dizi('kutu2'));
    const n2 = adet.get(2);
    const n4 = adet.get(4);
    let toplam = 0;
    let say = 0;
    for (let g = 0; g < N; g++) {
      if (!var_[g]) continue;
      toplam += hata[g];
      say++;
      s[g] = 0.02 + (kat * e4[g]) / n4[g] + 8 * Math.max(0, Math.abs(i2[g]) / n2[g] - 0.65);
    }
    this.s2 = Math.max(0.02, toplam / Math.max(1, say));
  }

  /** Yinelemeden çıkan koyuluklardan damla boylarını, olabilirlikleri ve beklenen koyulukları bulur. */
  degerlendir() {
    const { S, T, N, bilinen, u, L, p, m0, m1, s, oran, boyPayi, var: var_ } = this;
    const J = DAMLALAR.length;
    const dizi = (ad) => havuz(ad, N, Float32Array);
    this.duzeyOlc();
    const F = dizi('acik'); // kâğıtla tam karanlık arasındaki uzaklık
    for (let g = 0; g < N; g++) F[g] = Math.max(1, oran[g] - m0[g]);

    // Her boy için gözenin olabilirliği (kâğıdınkine oranı)
    const E = Array.from({ length: J }, (_, j) => dizi(`boy${j}`));
    const orta = dizi('boyOrta').fill(0);
    for (let j = 0; j < J; j++) {
      const e = E[j];
      const pay = boyPayi[j];
      for (let g = 0; g < N; g++) {
        const d = DAMLALAR[j] * F[g];
        e[g] = var_[g] ? ustel((d * (2 * (u[g] - m0[g]) - d)) / (2 * s[g])) : 1;
        orta[g] += pay * e[g];
      }
    }
    // Komşuların kanıtı: komşu damla ya aynı boydadır ya da rastgele bir boyda. Bilinmeyen göze
    // yarı yarıya mürekkep sayılır; kâğıt olduğu bilinen göze boy üstüne bir şey demez.
    const kanit = dizi('kutuA');
    const cevre = dizi('kutu1');
    let agirlik = 0;
    for (const [, w] of BOY_KOMSULARI) agirlik += w;
    const K = Array.from({ length: J }, (_, j) => dizi(`kanit${j}`));
    for (let j = 0; j < J; j++) {
      const e = E[j];
      const k = K[j];
      const pay = Math.log(boyPayi[j]);
      for (let g = 0; g < N; g++) {
        const t = bilinen[g];
        const oy = !var_[g] || t < 0 ? 0 : ln((1 - BOY_DEGISIR) * (t ? e[g] / orta[g] : (1 + e[g]) / (1 + orta[g])) + BOY_DEGISIR);
        kanit[g] = oy;
        k[g] = pay - agirlik * oy;
      }
      for (const [r, w] of BOY_KOMSULARI) {
        kutu(kanit, S, T, r, cevre);
        for (let g = 0; g < N; g++) k[g] += w * cevre[g];
      }
    }

    const hata = dizi('hata');
    const Lb = dizi('boylu');
    const Ld = dizi('duzeyli');
    const yeniPay = new Float64Array(J);
    const q = new Float64Array(J);
    for (let g = 0; g < N; g++) {
      let enCok = -Infinity;
      for (let j = 0; j < J; j++) if (K[j][g] > enCok) enCok = K[j][g];
      let top = 0;
      for (let j = 0; j < J; j++) top += q[j] = ustel(K[j][g] - enCok);
      if (!var_[g]) {
        let boy = 0;
        for (let j = 0; j < J; j++) boy += (q[j] / top) * DAMLALAR[j];
        m1[g] = m0[g] + boy * F[g];
        hata[g] = 0;
        continue;
      }
      const du = u[g] - m0[g];
      let olabilir = 1e-12;
      let koyu = 0;
      let kare = 0;
      for (let j = 0; j < J; j++) {
        const d = DAMLALAR[j] * F[g];
        const l = (q[j] / top) * E[j][g];
        q[j] = l;
        olabilir += l;
        koyu += l * d;
        kare += l * (du - d) * (du - d);
      }
      const dd = Math.max(m1[g] - m0[g], 0.15 * F[g]);
      Lb[g] = Math.max(-25, Math.min(25, ln(olabilir)));
      Ld[g] = Math.max(-25, Math.min(25, (dd * (2 * du - dd)) / (2 * s[g])));
      const t = bilinen[g];
      const r = t ? (t > 0 ? 1 : 0) : olasilik(0.7 * Lb[g] + 0.3 * Ld[g]);
      m1[g] = m0[g] + 0.7 * (koyu / olabilir) + 0.3 * dd;
      hata[g] = Math.min(4, r * (kare / olabilir) + (1 - r) * du * du);
      if (r > 0) for (let j = 0; j < J; j++) yeniPay[j] += (r * q[j]) / olabilir;
    }
    const top = yeniPay.reduce((x, y) => x + y, 0);
    for (let j = 0; j < J; j++) boyPayi[j] = (yeniPay[j] + 0.02 * top) / (top * (1 + 0.02 * J));

    this.tart(Lb, Ld);
    const [wb, wd, w0] = this.tarti;
    for (let g = 0; g < N; g++) {
      if (!var_[g]) { L[g] = p[g] = 0; continue; }
      L[g] = wb * Lb[g] + wd * Ld[g] + w0;
      p[g] = bilinen[g] ? (bilinen[g] > 0 ? 1 : 0) : olasilik(L[g]);
    }
    this.gurultuOlc(0.7, hata);
    this.beklenenYaz();
  }

  /** İki kestirimin ağırlıklarını, bitleri bilinen gözelere en iyi uyacak biçimde seçer (lojistik bağlanım). */
  tart(Lb, Ld) {
    const { N, bilinen, var: var_ } = this;
    const yer = [];
    for (let g = 0; g < N; g++) if (bilinen[g] && var_[g]) yer.push(g);
    const adim = Math.max(1, Math.floor(yer.length / 5000));
    const w = TARTI.slice();
    const f = [0, 0, 1];
    for (let tur = 0; tur < 6; tur++) {
      const H = new Float64Array(9);
      const h = new Float64Array(3);
      for (let j = 0; j < 3; j++) { H[4 * j] = TARTI_GUCU; h[j] = TARTI_GUCU * (TARTI[j] - w[j]); }
      for (let i = 0; i < yer.length; i += adim) {
        const g = yer[i];
        f[0] = Lb[g];
        f[1] = Ld[g];
        const q = 1 / (1 + Math.exp(-(w[0] * f[0] + w[1] * f[1] + w[2])));
        const v = Math.max(1e-4, q * (1 - q));
        for (let j = 0; j < 3; j++) {
          h[j] += ((bilinen[g] > 0 ? 1 : 0) - q) * f[j];
          for (let k = 0; k <= j; k++) H[3 * j + k] += v * f[j] * f[k];
        }
      }
      choleskyCoz(H, h, 3);
      for (let j = 0; j < 3; j++) w[j] += Math.max(-0.5, Math.min(0.5, h[j]));
    }
    this.tarti = [Math.max(0, w[0]), Math.max(0, w[1]), w[2]];
  }

  /** Beklenen koyuluklar (P): kâğıt ve mürekkep düzeylerinin olasılıkla tartılmış ortası. */
  beklenenYaz() {
    const { S, T, W, PW, A, P, p, m0, m1, oran, harita, m, n, var: var_, olculu } = this;
    // İşaretlerin tam karanlığı, pul ortalarından ölçülür.
    const { pay, pullar } = isaretler(m, n);
    const koyu = [];
    for (const g of pullar) {
      const v = A[2 * (Math.floor(g / S) + PAY) * W + 2 * ((g % S) + PAY)];
      if (v) koyu.push(olculu ? (v - m0[g]) / Math.max(1, oran[g] - m0[g]) : v);
    }
    const orta = koyu.sort((a, b) => a - b)[koyu.length >> 1] ?? 1;
    const tam = olculu ? Math.max(0.6, Math.min(1.2, orta)) : Math.max(0.6, Math.min(5, orta));
    for (let y = 0, g = 0; y < T; y++) {
      for (let x = 0, c = (y + KP) * PW + KP; x < S; x++, g++, c++) {
        if (harita[g]) P[c] = olculu ? m0[g] + pay[g] * tam * Math.max(1, oran[g] - m0[g]) : (tam + 1) * pay[g] - 1;
        else P[c] = m0[g] + (m1[g] - m0[g]) * (var_[g] ? p[g] : 0.5);
      }
    }
  }

  /** Bir damlanın izi: örneklerin beklenen koyuluklara bağlanımı, dört bölük için ayrı ayrı. */
  izOlc() {
    const { A, S, T, W, PW, P } = this;
    this.iz = new Float64Array(TAPS);
    this.sabit = [0, 0, 0, 0];
    const alan = (S - 8) * (T - 8);
    const adim = Math.max(1, Math.floor(alan / 6000)) | 1;
    BOLUKLER.forEach((bolum, f) => {
      const n = bolum.length;
      const kay = bolum.map(({ x, y }) => (((f >> 1) - y) / 2) * PW + ((f & 1) - x) / 2);
      const e = new EnKucukKareler(n + 1, n);
      for (let q = f; q < alan; q += adim) {
        const x = 4 + (q % (S - 8));
        const y = 4 + Math.floor(q / (S - 8));
        const v = A[(2 * (y + PAY) + (f >> 1)) * W + 2 * (x + PAY) + (f & 1)];
        if (!v) continue;
        const c = (y + KP) * PW + x + KP;
        const o = e.dolu * e.K;
        for (let i = 0; i < n; i++) e.f[o + i] = P[c + kay[i]];
        e.f[o + n] = 1;
        e.bitir(v, 1);
      }
      const h = e.coz(1e-4);
      bolum.forEach(({ t }, i) => { this.iz[t] = h[i]; });
      this.sabit[f] = h[n];
    });
    if (!this.olculu) this.olcuKur();
  }

  /**
   * Doğrusal süzgecin çıktısı ±1'e göre ölçeklidir; damla boyları ise resmin kendi ölçüsünü
   * ister. Bulanıklık ortalamayı korur: iz her bölükte 1'e toplanmalı, sabit terim 0 olmalıdır.
   * Koyuluklar bunu sağlayacak biçimde bir kez ölçeklenir ve kaydırılır.
   */
  olcuKur() {
    const { P, m0, m1, s, iz, sabit, N } = this;
    let kat = 0;
    for (const h of iz) kat += h / 4;
    kat = Math.max(0.5, kat);
    const kay = (sabit[0] + sabit[1] + sabit[2] + sabit[3]) / 4;
    for (let c = 0; c < P.length; c++) P[c] = kat * P[c] + kay;
    for (let g = 0; g < N; g++) {
      m0[g] = kat * m0[g] + kay;
      m1[g] = kat * m1[g] + kay;
      s[g] *= kat * kat;
    }
    for (let t = 0; t < iz.length; t++) iz[t] /= kat;
    this.olculu = true;
  }

  /** R = A − (beklenen koyulukların bırakacağı iz), bölük bölük ortalaması alınmış */
  artikCikar() {
    const { A, R, S, T, W, PW, P, iz } = this;
    BOLUKLER.forEach((bolum, f) => {
      const fx = f & 1;
      const fy = f >> 1;
      const kay = bolum.map(({ x, y }) => ((fy - y) / 2) * PW + (fx - x) / 2);
      const h = bolum.map(({ t }) => iz[t]);
      while (h.length % 4) { h.push(0); kay.push(0); }
      for (let y = -PAY; y < T + PAY; y++) {
        const p0 = (2 * (y + PAY) + fy) * W + fx;
        const c0 = (y + KP) * PW + KP - PAY;
        for (let i = 0, p = p0; i < S + 2 * PAY; i++, p += 2) R[p] = A[p];
        for (let t = 0; t < h.length; t += 4) {
          const h0 = h[t], h1 = h[t + 1], h2 = h[t + 2], h3 = h[t + 3];
          const k0 = c0 + kay[t], k1 = c0 + kay[t + 1], k2 = c0 + kay[t + 2], k3 = c0 + kay[t + 3];
          for (let i = 0, p = p0; i < S + 2 * PAY; i++, p += 2) R[p] -= h0 * P[k0 + i] + h1 * P[k1 + i] + h2 * P[k2 + i] + h3 * P[k3 + i];
        }
      }
      // Ortalaması sıfıra çekilir.
      let top = 0;
      let say = 0;
      for (let y = 0; y < T; y++) for (let x = 0, p = (2 * (y + PAY) + fy) * W + 2 * PAY + fx; x < S; x++, p += 2) if (A[p]) { top += R[p]; say++; }
      top /= Math.max(1, say);
      for (let y = -PAY; y < T + PAY; y++) for (let x = -PAY, p = (2 * (y + PAY) + fy) * W + fx; x < S + PAY; x++, p += 2) R[p] = A[p] ? R[p] - top : 0;
    });
  }

  /** Artıktaki gürültüye göre en iyi süzgeç: C⁻¹·iz (C: artığın 61 × 61 ortak değişintisi). */
  artikSuzgeci() {
    const { R, S, N, W, var: var_, iz } = this;
    const kay = tapKaymasi(W);
    const e = new EnKucukKareler(TAPS, -1);
    const adim = Math.max(1, Math.floor(N / 3600)) | 1;
    for (let g = adim >> 1; g < N; g += adim) {
      if (!var_[g]) continue;
      const p = 2 * (Math.floor(g / S) + PAY) * W + 2 * ((g % S) + PAY);
      const o = e.dolu * TAPS;
      for (let t = 0; t < TAPS; t++) e.f[o + t] = R[p + kay[t]];
      e.bitir(0, 1);
    }
    e.bosalt();
    let guc = 0;
    for (let t = 0; t < TAPS; t++) guc += e.M[t * (TAPS + 1)] / TAPS;
    for (let t = 0; t < TAPS; t++) {
      for (let j = 0; j <= t; j++) e.M[t * TAPS + j] /= e.agirlik;
      e.M[t * (TAPS + 1)] += (0.02 * guc) / e.agirlik + 1e-6;
    }
    const w = Float64Array.from(iz);
    choleskyCoz(e.M, w, TAPS);
    let mu = 0;
    for (let t = 0; t < TAPS; t++) mu += w[t] * iz[t];
    const cikti = new Float32Array(TAPS + 1);
    for (let t = 0; t < TAPS; t++) cikti[t] = w[t] / mu;
    return cikti;
  }

  /**
   * Kafesi inceltir: artığın, beklenen resmin eğimiyle ilintisi her bölgenin kaç göze kaydığını
   * verir. 14 gözede bir ölçülür, pürüzsüz bir yüzeyle birleştirilir. Kayma önemsizse null.
   */
  kafesIncelt(kafes) {
    const { A, R, S, T, W, m, n } = this;
    const GW = 2 * m + 1;
    const GH = 2 * n + 1;
    const top = new Float64Array(GW * GH * 7);
    for (let j = 2 * PAY; j < 2 * (T + PAY); j += 3) {
      const v = Math.max(0, Math.min(GH - 1.001, ((j - 2 * PAY) / 2 - 2) / 14));
      const b = Math.floor(v);
      for (let i = 2 * PAY; i < 2 * (S + PAY); i++) {
        const p = j * W + i;
        const e = -R[p];
        if (!A[p] || e > 1.5 || e < -1.5) continue;
        const gx = A[p + 1] - R[p + 1] - A[p - 1] + R[p - 1];
        const gy = A[p + W] - R[p + W] - A[p - W] + R[p - W];
        const u = Math.max(0, Math.min(GW - 1.001, ((i - 2 * PAY) / 2 - 2) / 14));
        const a = Math.floor(u);
        for (let k = 0; k < 4; k++) {
          const c = (k & 1 ? u - a : 1 - u + a) * (k & 2 ? v - b : 1 - v + b);
          const o = ((b + (k >> 1)) * GW + a + (k & 1)) * 7;
          top[o] += c * gx * gx;
          top[o + 1] += c * gx * gy;
          top[o + 2] += c * gy * gy;
          top[o + 3] += c * gx * e;
          top[o + 4] += c * gy * e;
          top[o + 5] += c * e * e;
          top[o + 6] += c;
        }
      }
    }
    const olcumler = [];
    let kare = 0;
    for (let j = 0; j < GH; j++) {
      for (let i = 0; i < GW; i++) {
        const o = (j * GW + i) * 7;
        const say = top[o + 6];
        if (say < 20) continue;
        const xx = top[o] + 0.02 * say, xy = top[o + 1], yy = top[o + 2] + 0.02 * say;
        const det = xx * yy - xy * xy;
        const dx = (yy * top[o + 3] - xy * top[o + 4]) / det;
        const dy = (xx * top[o + 4] - xy * top[o + 3]) / det;
        if (Math.hypot(dx, dy) > 0.6) continue;
        olcumler.push([i + 1, j + 1, dx, dy, Math.min(5, (1e-3 * (xx + yy) * say) / (top[o + 5] + 0.01 * say))]);
        kare += dx * dx + dy * dy;
      }
    }
    if (olcumler.length < 0.3 * GW * GH || kare < 0.02 ** 2 * olcumler.length) return null;
    const yuzey = yuzeyUydur(GW + 2, GH + 2, olcumler, 0.3, 0.25, 3);
    const D = (GW + 2) * (GH + 2);
    const yeni = { ...kafes, aralik: 14, GW: GW + 2, GH: GH + 2, x: new Float64Array(D), y: new Float64Array(D) };
    const sinirla = (v) => Math.max(-0.45, Math.min(0.45, v));
    const o = [0, 0];
    for (let j = 0, q = 0; j < GH + 2; j++) {
      for (let i = 0; i < GW + 2; i++, q++) {
        kafesOku(kafes, 2 + 14 * (i - 1) + sinirla(yuzey.x[q]), 2 + 14 * (j - 1) + sinirla(yuzey.y[q]), o);
        yeni.x[q] = o[0];
        yeni.y[q] = o[1];
      }
    }
    return yeni;
  }
}

// =============================================================================================
// 9. Gövde: bitlerden onarılmış öbeklere
// =============================================================================================

/**
 * Öbeği onarır: { sozcuk (olmadıysa null), acik }. hata[i]: i. baytın yanlış olma olasılığı.
 * Silinti sayılan her bayt bir, gözden kaçan her yanlış iki onarım baytı harcar; beklenen
 * harcamayı en aza indiren silinti sayısı ve komşuları denenir. acik: beklenen harcamanın
 * onarım baytlarını aşan kısmı. Rastlantı olabilecek onarım kabul edilmez.
 */
function obekOnar(s, p, S, hata) {
  const sira = Array.from({ length: s.length }, (_, i) => i).sort((a, b) => hata[b] - hata[a]);
  let kalan = 0;
  for (let i = 0; i < s.length; i++) kalan += hata[i];
  let enAz = Infinity;
  let f0 = 0;
  const ilk = 2 * kalan < p;
  for (let f = 0; f <= p - 6; f++) {
    if (f + 2 * kalan < enAz) { enAz = f + 2 * kalan; f0 = f; }
    kalan -= hata[sira[f]];
  }
  const acik = enAz - p;
  if (acik > 16) return { sozcuk: null, acik };
  const denenen = new Set();
  for (let f of [...(ilk ? [0] : []), f0, f0 + 9, f0 - 9, f0 + 18, ...(acik < 0 ? EK_SILINTI : [])]) {
    f = Math.max(0, Math.min(f, p - 6));
    if (denenen.has(f)) continue;
    denenen.add(f);
    const c = s.slice();
    const t = rsCoz(c, p, sira.slice(0, f), S);
    if (t >= 0 && guvenilir(s.length, p, f, t)) return { sozcuk: c, acik };
  }
  return { sozcuk: null, acik };
}

// Kestirimler yanılınca en iyi silinti sayısı tahminden çok uzak düşebilir: onarıma yakın öbekte
// bunlar da denenir.
let EK_SILINTI = [10, 22, 34];

/** Bir yaprağın öbekleri. */
class Govde {
  constructor(m, n, p) {
    Object.assign(this, kapasite(m, n, p), { p });
    this.bit = this.B * 255 * 8;
    this.ortu = maske(this.B * 255);
    this.obekler = new Array(this.B).fill(null);
    this.bitler = new Int8Array(this.bit); // çözülen öbeklerin bitleri: ±1; bilinmeyen: 0
    this.cozulen = 0;
    this.yanlisBit = 0; // burada çözülen öbeklerde onarılan bit
    this.denenenBit = 0;
  }

  /** Başka bir fotoğrafta çözülmüş öbekleri devralır. */
  devral({ obekler, bitler, cozulen }) {
    this.obekler = obekler.slice();
    this.bitler.set(bitler);
    this.cozulen = cozulen;
  }

  /** b. öbeğin onarılmış sözcüğünü koyar. */
  koy(b, sozcuk) {
    const { B, k, ortu, bitler } = this;
    this.obekler[b] = sozcuk.slice(0, k);
    this.cozulen++;
    for (let i = 0; i < 255; i++) {
      const bayt = sozcuk[i] ^ ortu[b + B * i];
      for (let t = 0, j = 8 * (b + B * i); t < 8; t++, j++) bitler[j] = (bayt >> t) & 1 ? 1 : -1;
    }
  }

  /**
   * Çözülmemiş öbekleri dener, yeni çözülenlerin sayısını döndürür. L: bitlerin log-olabilirlik
   * oranları; yer verilirse i. bitinki L[yer[i]]'dir.
   */
  coz(L, yer = null) {
    const { B, p, ortu, obekler } = this;
    const s = new Uint8Array(255);
    const hata = new Float64Array(255);
    const S = new Uint8Array(p);
    let yeni = 0;
    this.uzaklik = Infinity; // çözülemeyen öbeklerin en küçük açığı
    for (let b = 0; b < B; b++) {
      if (obekler[b]) continue;
      for (let i = 0; i < 255; i++) {
        const j = 8 * (b + B * i);
        let bayt = 0;
        let dogru = 1;
        for (let t = 0; t < 8; t++) {
          const l = L[yer ? yer[j + t] : j + t];
          if (l > 0) bayt |= 1 << t;
          dogru *= 1 - 1 / (1 + Math.exp(Math.abs(l)));
        }
        s[i] = bayt ^ ortu[b + B * i];
        hata[i] = 1 - dogru;
      }
      const { sozcuk: c, acik } = rsSendrom(s, p, S) ? obekOnar(s, p, S, hata) : { sozcuk: s, acik: 0 };
      if (!c) { this.uzaklik = Math.min(this.uzaklik, acik); continue; }
      yeni++;
      this.koy(b, c);
      for (let i = 0; i < 255; i++) for (let fark = c[i] ^ s[i]; fark; fark &= fark - 1) this.yanlisBit++;
      this.denenenBit += 2040;
    }
    return yeni;
  }
}

// Yinelemeler öbekleri her turda onarıma yaklaştırır. tur. yinelemeden önce en yakın öbeğin
// açığı bunu aşıyorsa yaprak bu fotoğraftan okunamaz (ölçülen: okunan yapraklarda 1. turdan
// sonra en çok 25, 2. turdan sonra en çok 4).
const UMUT = [250, 40, 15, 5];

/** Künyesi okunmuş, gövdesi çözülmekte olan yaprak. */
class Sayfa {
  constructor(kat, kafes, bulgu, kestirim) {
    const { m, n, kunyeGoze, govdeGoze } = yerHaritasi(kafes.m, kafes.n, bulgu.bakisim);
    Object.assign(this, { kat, kafes, bulgu, kestirim, m, n, yer: govdeGoze });
    this.govde = new Govde(m, n, bulgu.kunye.p);
    const { bilinen } = kestirim;
    for (let i = 0; i < 512; i++) bilinen[kunyeGoze[i]] = (bulgu.sozcuk[i >> 3] >> (i & 7)) & 1 ? 1 : -1;
    // Artan gözelerde maskelenmiş sıfırlar vardır: onlar da bilinir.
    const ortu = maske(Math.ceil(govdeGoze.length / 8));
    for (let i = this.govde.bit; i < govdeGoze.length; i++) bilinen[govdeGoze[i]] = (ortu[i >> 3] >> (i & 7)) & 1 ? 1 : -1;
  }

  /** Çözülmüş öbeklerin bitlerini kestirime bildirir. */
  bildir() {
    const { bilinen } = this.kestirim;
    const { bitler } = this.govde;
    for (let i = 0; i < bitler.length; i++) if (bitler[i]) bilinen[this.yer[i]] = bitler[i];
  }

  coz() {
    const yeni = this.govde.coz(this.kestirim.L, this.yer);
    if (yeni) this.bildir();
    return yeni;
  }
}

/**
 * Gövdeyi çözer: önce doğrusal kestirimle; yetmezse yineleyip arada kafesi incelterek. Üç tur
 * üst üste yeni öbek çözülmezse ya da öbekler onarımdan hâlâ çok uzaksa bırakır.
 */
function govdeCoz(sayfa, enCokTur, izle) {
  const { govde, kestirim: k, kat } = sayfa;
  izle?.('ilk', sayfa);
  sayfa.coz();
  izle?.('coz', sayfa);
  let bos = 0;
  for (let tur = 0; tur < enCokTur && govde.cozulen < govde.B && bos < 3; tur++) {
    if (govde.uzaklik > (UMUT[tur] ?? Infinity)) break;
    if (tur === 1 || tur === 3) {
      const kafes = k.kafesIncelt(sayfa.kafes);
      if (kafes) {
        sayfa.kafes = kafes;
        k.resimKoy(duzle(ornekle(kat, kafes, k.S, k.T), k.S, k.T, k.harita));
      }
    }
    k.yinele();
    izle?.('yineleme', sayfa);
    bos = sayfa.coz() ? 0 : bos + 1;
    izle?.('coz', sayfa);
  }
}

// =============================================================================================
// 10. Fotoğraftaki yapraklar
// =============================================================================================

/** Dışbükey dörtgen (sol üst, sağ üst, sağ alt, sol alt) noktayı içeriyor mu? */
function icinde(k, x, y) {
  let arti = 0;
  let eksi = 0;
  for (let i = 0; i < 4; i++) {
    const a = k[i];
    const b = k[(i + 1) % 4];
    if ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) > 0) arti++;
    else eksi++;
  }
  return !arti || !eksi;
}

/** Yaprağın dört köşesi (piksel), asıl yönüyle: sol üst, sağ üst, sağ alt, sol alt. */
function koseleriBul(kafes, bakisim) {
  const S2 = 28 * kafes.m + 5;
  const T2 = 28 * kafes.n + 5;
  const [S, T] = bakisim[0] ? [T2, S2] : [S2, T2];
  const o = [0, 0];
  return [[-0.5, -0.5], [S - 0.5, -0.5], [S - 0.5, T - 0.5], [-0.5, T - 0.5]].map(([x, y]) => {
    kafesOku(kafes, ...cevir(bakisim, x, y, S2, T2), o);
    return { x: o[0], y: o[1] };
  });
}

/**
 * Fotoğraftaki yaprakları bulur ve çözebildiği kadarını çözer.
 *
 * gri: satır satır, piksel başına bir bayt (0 siyah … 255 beyaz).
 * secenek:
 *   hizli      canlı görüntü için: az emek (varsayılan false)
 *   toplayici  önceki karelerin Toplayici'si: tamamlanmış yapraklar yeniden çözülmez, bilinen
 *              künye ve öbekler yeni fotoğrafın okunmasına yardım eder
 *   biten      yeniden çözülmesi gerekmeyen yaprakların numaraları (Set); yalnız künyeleri okunur
 *   boylar     beklenen yaprak boyları [[m, n], …]; başka boylar da bulunur
 *
 * Dönen dizinin her öğesi: { koseler, m, n, kunye, B, obekler, cozulen, yumusak, istatistik }.
 * Künyesi okunamayan yaprak kunye: null ile döner (yeri bellidir, yaklaşmak gerekir).
 */
export function yapraklariBul(gri, en, boy, secenek = {}) {
  const { hizli = false, toplayici = null, izle } = secenek;
  const katlar = piramitKur(gri, en, boy);
  const gozler = gozleriBul(katlar);
  izle?.('gozler', gozler);
  const bellek = new Map();
  // Önce bütün gözleri doğrulanan taslaklar denenir.
  const taslaklar = taslaklariBul(gozler, secenek).slice(0, 120).map((t) => {
    const bilgi = koseleriSina(katlar, gozler, t, bellek);
    const eksik = bilgi.filter((k) => k && k.puan < KOSE_ESIGI).length;
    return { ...t, bilgi, eksik, sira: t.puan + 12 * eksik };
  }).filter((t) => t.bilgi.some((k) => k && k.puan >= KOSE_ESIGI)).sort((p, q) => p.sira - q.sira);
  izle?.('taslaklar', taslaklar);

  const kullanilan = new Set(); // yeri kesinleşmiş gözler
  const cikti = [];
  const kunyesiz = [];
  const tanidik = toplayici?.kunyeler() ?? [];
  let basarisiz = 0;
  const cakisir = (y, z) => icinde(y.koseler, z.orta.x, z.orta.y) || icinde(z.koseler, y.orta.x, y.orta.y);
  for (const taslak of taslaklar) {
    const gozleri = taslak.koseler.filter((_, c) => taslak.bilgi[c]?.puan >= KOSE_ESIGI);
    if (gozleri.some((k) => kullanilan.has(k))) continue;
    if (basarisiz >= (hizli ? 2 : 8)) break;
    const kafes = kafesKur(katlar, taslak, taslak.bilgi);
    if (!kafes) continue;
    const yaprak = yaprakKur(kafes);
    if (cikti.some((y) => cakisir(y, yaprak))) continue;
    // Aynı yerde aynı boyda okunamayan yaprak, daha çok pul bulunmadıkça yeniden denenmez.
    if (kunyesiz.some((y) => Math.min(y.m, y.n) === Math.min(kafes.m, kafes.n) && Math.max(y.m, y.n) === Math.max(kafes.m, kafes.n)
      && Math.hypot(y.orta.x - yaprak.orta.x, y.orta.y - yaprak.orta.y) < 0.05 * Math.hypot(y.koseler[0].x - y.koseler[2].x, y.koseler[0].y - y.koseler[2].y)
      && kafes.bulunan < 1.05 * y.istatistik.pul[0])) continue;
    yaprak.istatistik.gorunen = gorunenPay(kafes, en, boy);
    const okundu = yaprak.istatistik.gorunen >= (hizli ? 0.72 : 0.3) && yaprakOku(katlar, yaprak, tanidik, secenek);
    if (okundu) {
      for (const k of gozleri) kullanilan.add(k);
      if (!tanidik.some((k) => ayniTakim(k, yaprak))) tanidik.push({ ...yaprak.kunye, m: yaprak.m, n: yaprak.n });
      cikti.push(yaprak);
      continue;
    }
    izle?.('kunyesiz', kafes);
    basarisiz++;
    // Kafesi eksiksiz oturan yaprak bulunmuş demektir; okunamaması bulanıklıktandır.
    if (gozleri.length > 1 && kafes.bulunan > 0.97 * kafes.toplam) for (const k of gozleri) kullanilan.add(k);
    yaprak.tanidikSayisi = tanidik.length;
    kunyesiz.push(yaprak);
  }
  // Okunamayanlardan, çözülen yapraklarla çakışmayan ve pulları iyi oturmuş olanlar: bu arada
  // aynı kâğıdın başka bir yaprağı okunduysa bir kez daha denenir, olmazsa yerleri bildirilir.
  for (const yaprak of kunyesiz) {
    const { pul } = yaprak.istatistik;
    if (pul[0] < 0.5 * pul[1] || cikti.some((y) => cakisir(y, yaprak))) continue;
    if (!hizli && tanidik.length > yaprak.tanidikSayisi) yaprakOku(katlar, yaprak, tanidik, secenek);
    cikti.push(yaprak);
  }
  for (const y of cikti) { delete y.kafes; delete y.tanidikSayisi; }
  return cikti;
}

const ayniTakim = (a, b) => a.m === b.m && a.n === b.n && ['tur', 'D', 'E', 'p', 'uzunluk', 'crc'].every((k) => a[k] === (b.kunye ?? b)[k]);

/** Yalnız yeri bilinen yaprak. */
function yaprakKur(kafes) {
  const koseler = koseleriBul(kafes, BAKISIM[0]);
  const orta = { x: 0, y: 0 };
  for (const k of koseler) { orta.x += k.x / 4; orta.y += k.y / 4; }
  const { m, n, bulunan, toplam } = kafes;
  return { kafes, koseler, orta, m, n, kunye: null, B: 0, obekler: [], cozulen: 0, yumusak: null, istatistik: { pul: [bulunan, toplam] } };
}

/** Yeri bilinen yaprağın künyesini ve gövdesini çözer, bulduklarını yaprağa yazar. */
function yaprakOku(katlar, yaprak, tanidik, { hizli = false, toplayici = null, biten = null, izle }) {
  const { kafes, istatistik } = yaprak;
  const { m, n } = kafes;
  const { resim, S2, kat, dar, piksel } = hazirla(katlar, kafes);
  const { A } = resim;
  Object.assign(istatistik, { piksel, dar });
  const W = 2 * (S2 + 2 * PAY);
  const { harita } = izgara(m, n);
  const adaylar = suzgecSec(A, W, ornekYerler(harita, S2, 2500));
  izle?.('aile', adaylar);
  const { d: kor } = adaylar[0];
  const suzerekAra = (w) => kunyeAra(m, n, (gozeler, z) => suz(A, W, w, ornekSirasi(gozeler, S2), z), tanidik);
  let bulgu = null;
  let suzgec;
  for ({ w: suzgec } of adaylar.slice(0, hizli ? 2 : 5)) if ((bulgu = suzerekAra(suzgec))) break;
  if (!bulgu && kor < 0.65 && kafes.bulunan > 0.4 * kafes.toplam) {
    // Olağan süzgeçler yetmediyse süzgeç künyesiz, yalnız kararlarla eğitilir.
    suzgec = kararlaEgit(A, W, adaylar[0].w, ornekYerler(harita, S2, 6000), 3);
    bulgu = suzerekAra(suzgec);
    if (!bulgu && !hizli && kafes.bulunan > 0.8 * kafes.toplam) {
      // Son çare: bütün sayfa künyesiz kestirilir.
      const kestirim = new Kestirim(resim, m, n);
      kestirim.dogrusal(suzgec);
      for (let t = 0; t < 3; t++) kestirim.yinele();
      const { L } = kestirim;
      bulgu = kunyeAra(m, n, (gozeler, z) => { for (let i = 0; i < z.length; i++) z[i] = L[gozeler[i]]; }, tanidik);
      izle?.('soncare', { bulgu, kor, kafes });
    }
  }
  if (!bulgu) return false;
  const { kunye, sozcuk, bakisim } = bulgu;
  const bilinen = {
    yer: ornekSirasi(yerHaritasi(m, n, bakisim).kunyeGoze, S2),
    bit: Int8Array.from({ length: 512 }, (_, i) => ((sozcuk[i >> 3] >> (i & 7)) & 1 ? 1 : -1)),
  };
  // Olağan süzgeç zaten iyi uyduysa küçük bir düzeltme yeter.
  const [ornek, tekrar, uc] = kor < 0.08 ? [2500, 1, IC_TAPS] : kor < 0.2 ? [3500, 2, IC_TAPS] : [6000, 2, TAPS];
  suzgec = kararlaEgit(A, W, suzgec, ornekYerler(harita, S2, ornek), tekrar, uc, bilinen);
  const kestirim = new Kestirim(resim, m, n);
  const sayfa = new Sayfa(kat, kafes, bulgu, kestirim);
  const { govde } = sayfa;
  const onceki = toplayici?.govdesi(sayfa.m, sayfa.n, kunye);
  if (onceki) { govde.devral(onceki); sayfa.bildir(); }
  const cozulecek = govde.cozulen < govde.B && !biten?.has(kunye.no);
  if (cozulecek) {
    kestirim.dogrusal(suzgec);
    // Fotoğrafa sığmayan parçası onarımın yetişemeyeceği kadar büyükse uğraşmaya değmez.
    const umut = istatistik.gorunen > 1 - kunye.p / 255;
    govdeCoz(sayfa, !umut ? 0 : hizli ? 1 : 12, izle);
  }
  istatistik.bitHatasi = govde.denenenBit ? govde.yanlisBit / govde.denenenBit : null;
  Object.assign(yaprak, {
    koseler: koseleriBul(sayfa.kafes, bakisim),
    m: sayfa.m,
    n: sayfa.n,
    kunye,
    B: govde.B,
    obekler: govde.obekler,
    cozulen: govde.cozulen,
    yumusak: cozulecek && govde.cozulen < govde.B ? yumusat(kestirim.L, sayfa.yer, govde.bit) : null,
  });
  return true;
}

/** Kafesi bulunmuş yaprağın düzleştirilmiş resmi ve ölçeği. */
function hazirla(katlar, kafes) {
  const S2 = 28 * kafes.m + 5;
  const T2 = 28 * kafes.n + 5;
  const { kat, dar, orta } = katSec(katlar, kafes);
  return { resim: duzle(ornekle(kat, kafes, S2, T2), S2, T2, izgara(kafes.m, kafes.n).harita), S2, T2, kat, dar, piksel: orta };
}

/** Yaprağın ne kadarı fotoğrafın içinde (0 … 1)? */
function gorunenPay(kafes, en, boy) {
  const o = [0, 0];
  let ic = 0;
  for (let j = 0; j < 12; j++) {
    for (let i = 0; i < 12; i++) {
      kafesOku(kafes, ((i + 0.5) / 12) * (28 * kafes.m + 5), ((j + 0.5) / 12) * (28 * kafes.n + 5), o);
      if (o[0] > 1 && o[1] > 1 && o[0] < en - 2 && o[1] < boy - 2) ic++;
    }
  }
  return ic / 144;
}

/** Veri gözelerinden düzgün dağılmış yaklaşık `adet` örnek yeri. */
function ornekYerler(harita, S2, adet) {
  const W = 2 * (S2 + 2 * PAY);
  const adim = Math.max(1, Math.floor(harita.length / adet)) | 1;
  const yerler = [];
  for (let g = 7; g < harita.length; g += adim) {
    if (!harita[g]) yerler.push(2 * (Math.floor(g / S2) + PAY) * W + 2 * ((g % S2) + PAY));
  }
  return Int32Array.from(yerler);
}

/** Bit güvenleri işaretli bayt olarak: birkaç fotoğrafın yarım kalmış kararları toplanabilir. */
function yumusat(L, yer, adet) {
  return Int8Array.from({ length: adet }, (_, i) => Math.max(-127, Math.min(127, Math.round(8 * L[yer[i]]))));
}

// =============================================================================================
// 11. Toplayıcı
// =============================================================================================

/**
 * Birkaç fotoğraftan (ya da görüntü karesinden) gelen sonuçları birleştirir. Çözülen öbekler
 * toplanır; çözülemeyenlerin bit güvenleri üst üste eklenip yeniden denenir; bir öbeği hiçbir
 * fotoğrafta çözülemeyen yaprak, eşlik yaprağıyla tamamlanır.
 */
export class Toplayici {
  constructor() {
    this.takimlar = new Map(); // aynı veriye ait yapraklar
    this.son = null;
  }

  /** yapraklariBul'un döndürdüğü diziyi (ya da tek yaprağı) ekler; yeni öbek sayısını döndürür. */
  ekle(sonuc) {
    let yeni = 0;
    for (const y of Array.isArray(sonuc) ? sonuc : [sonuc]) {
      if (!y?.kunye) continue;
      const { p, no } = y.kunye;
      const ad = takimAdi(y.m, y.n, y.kunye);
      let t = this.takimlar.get(ad);
      if (!t) this.takimlar.set(ad, (t = { ...y.kunye, m: y.m, n: y.n, B: y.B, k: 255 - p, yapraklar: new Map(), veri: null }));
      this.son = t;
      let h = t.yapraklar.get(no);
      if (!h) t.yapraklar.set(no, (h = { govde: new Govde(y.m, y.n, p), toplam: null, gorulme: 0 }));
      h.gorulme++;
      const { govde } = h;
      y.obekler.forEach((o, b) => {
        if (!o || govde.obekler[b]) return;
        const sozcuk = new Uint8Array(255);
        sozcuk.set(o);
        sozcuk.set(rsKodla(o, p), o.length);
        govde.koy(b, sozcuk);
        yeni++;
      });
      if (y.yumusak && govde.cozulen < govde.B) {
        h.toplam ??= new Float32Array(govde.bit);
        for (let i = 0; i < govde.bit; i++) h.toplam[i] += y.yumusak[i] / 8;
        if (h.gorulme > 1) yeni += govde.coz(h.toplam);
      }
      if (govde.cozulen === govde.B) h.toplam = null;
    }
    return yeni;
  }

  /** Şimdiye kadar okunan künyeler, takım başına bir tane. */
  kunyeler() {
    return [...this.takimlar.values()].map(({ m, n, tur, no, D, E, p, uzunluk, crc }) => ({ m, n, tur, no, D, E, p, uzunluk, crc }));
  }

  /** Bir yaprağın şimdiye kadar çözülen öbekleri; hiç görülmediyse null. */
  govdesi(m, n, kunye) {
    return this.takimlar.get(takimAdi(m, n, kunye))?.yapraklar.get(kunye.no)?.govde ?? null;
  }

  /**
   * Son görülen takımın durumu: { kunye, yapraklar: [{ no, eslik, cozulen, B, oran }], eksikler,
   * oran, tamam }. `eksikler`: hiç görülmemiş ya da yarım kalmış yaprakların numaraları.
   */
  ilerleme() {
    const t = this.son;
    if (!t) return { kunye: null, yapraklar: [], eksikler: [], oran: 0, tamam: false };
    const yapraklar = Array.from({ length: t.D + t.E }, (_, no) => {
      const cozulen = t.yapraklar.get(no)?.govde.cozulen ?? 0;
      return { no, eslik: no >= t.D, cozulen, B: t.B, oran: cozulen / t.B };
    });
    let bulunan = 0;
    for (let b = 0; b < t.B; b++) {
      const var_ = yapraklar.filter((y) => t.yapraklar.get(y.no)?.govde.obekler[b]).length;
      bulunan += Math.min(t.D, var_);
    }
    const { m, n, yapraklar: _, veri, ...kunye } = t;
    return {
      kunye,
      yapraklar,
      eksikler: yapraklar.filter((y) => y.cozulen < t.B).map((y) => y.no),
      oran: bulunan / (t.D * t.B),
      tamam: this.bitti() !== null,
    };
  }

  /** Bütün veri toplandıysa ve CRC tutuyorsa veri, yoksa null. */
  bitti() {
    for (const t of this.takimlar.values()) {
      if (t.veri) return t.veri;
      const veri = birlestir(t);
      if (veri) return (t.veri = veri);
    }
    return null;
  }
}

const takimAdi = (m, n, { tur, D, E, p, uzunluk, crc }) => [m, n, tur, D, E, p, uzunluk, crc].join('/');

/** Öbek öbek birleştirme: her öbek sırasında en çok E yaprağın öbeği eksik olabilir. */
function birlestir({ D, E, B, k, uzunluk, crc, yapraklar }) {
  if (uzunluk > D * B * k) return null;
  const veri = new Uint8Array(D * B * k);
  const al = (no, b) => yapraklar.get(no)?.govde.obekler[b] ?? null;
  for (let b = 0; b < B; b++) {
    const obek = Array.from({ length: D }, (_, i) => al(i, b));
    const eksik = [];
    obek.forEach((o, i) => { if (!o) eksik.push(i); });
    if (eksik.length) {
      // Eksik parçaların Σ x_i (a) ve Σ α^i·x_i (c) toplamları
      const kalan = (e) => {
        const s = E > e ? al(D + e, b)?.slice() : null;
        if (s) obek.forEach((o, i) => { if (o) for (let j = 0; j < k; j++) if (o[j]) s[j] ^= US[LOG[o[j]] + ((e * i) % 255)]; });
        return s;
      };
      const a = kalan(0);
      const c = eksik.length === 1 && a ? null : kalan(1);
      const bol = (x, l) => (x ? US[LOG[x] + 255 - l] : 0);
      if (eksik.length === 1 && a) obek[eksik[0]] = a;
      else if (eksik.length === 1 && c) obek[eksik[0]] = c.map((x) => bol(x, eksik[0] % 255));
      else if (eksik.length === 2 && a && c) {
        const [i, j] = eksik;
        const payda = LOG[US[i % 255] ^ US[j % 255]];
        const x = a.map((v, q) => bol(c[q] ^ (v ? US[LOG[v] + (j % 255)] : 0), payda));
        obek[i] = x;
        obek[j] = a.map((v, q) => v ^ x[q]);
      } else return null;
    }
    for (let i = 0; i < D; i++) for (let q = 0; q < k; q++) veri[(i * k + q) * B + b] = obek[i][q];
  }
  const sonuc = veri.slice(0, uzunluk);
  return crc32(sonuc) === crc ? sonuc : null;
}

/** Yalnız sınamalar için. */
export const _ic = { ekSilinti: (d) => { EK_SILINTI = d; }, piramitKur, gozAdaylari, gozUydur, gozleriBul, taslaklariBul, koseleriSina, kafesKur, kafesOku, choleskyCoz, izgara, TAP, yatayTara, duseyBak, halkaPuani, KESITLER, suzgecSec, kararlaEgit, suz, yerHaritasi, EnKucukKareler, BAKISIM, ornekYerler, tapKaymasi, dagilim, PAY, TAPS, kunyeDene, hazirla, Kestirim, suzHepsi, hazirla2: (kat, kafes) => { const S = 28 * kafes.m + 5, T = 28 * kafes.n + 5; return duzle(ornekle(kat, kafes, S, T), S, T, izgara(kafes.m, kafes.n).harita); } };
