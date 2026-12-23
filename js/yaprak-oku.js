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

import { rsCoz, rsSendrom, crc32, US, LOG } from './gf.js';
import { izgara, kapasite, maske, kunyeOku, GOZ, PUL } from './yaprak-yaz.js';

// =============================================================================================
// 1. Piramit: her katı bir öncekinin yarısı
// =============================================================================================

// Piksel merkezleri tam sayı koordinattadır. l katındaki (x, y), 0. kattaki
// ((x + ½)·2^l − ½, (y + ½)·2^l − ½) noktasıdır.

function piramitKur(gri, en, boy) {
  const katlar = [{ v: gri, en, boy }];
  while (Math.min(en, boy) >= 40) {
    const w = en >> 1;
    const h = boy >> 1;
    const a = katlar[katlar.length - 1].v;
    const b = new Uint8Array(w * h);
    for (let y = 0, q = 0; y < h; y++) {
      for (let x = 0, p = 2 * y * en; x < w; x++, p += 2, q++) {
        b[q] = (a[p] + a[p + 1] + a[p + en] + a[p + en + 1] + 2) >> 2;
      }
    }
    katlar.push({ v: b, en: w, boy: h });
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

const KESITLER = [1.85, 2.2, 2.62, 3.1, 3.7].map((u) => {
  const c = Math.max(1, Math.round(1.2 * u - 0.5));
  const w0 = Math.max(c + 1, Math.round(1.75 * u));
  const w1 = Math.max(w0, Math.round(2.25 * u));
  const k0 = Math.max(w1 + 1, Math.round(2.75 * u));
  const k1 = Math.max(k0, Math.round(3.25 * u));
  return { u, c, w0, w1, k0, k1, h: Math.max(1, Math.round(0.62 * u - 0.3)) };
});

const HALKA = 16;
const HALKA_COS = Float64Array.from({ length: HALKA }, (_, i) => Math.cos((2 * Math.PI * (i + 0.5)) / HALKA));
const HALKA_SIN = Float64Array.from({ length: HALKA }, (_, i) => Math.sin((2 * Math.PI * (i + 0.5)) / HALKA));

/** Beyaz halka ile siyah halka ve merkez arasındaki farkın, halkaların kendi içindeki dağılıma oranı. */
function halkaPuani(kat, x, y, ux, uy) {
  const { en, boy } = kat;
  const pay = 3.1 * Math.max(ux, uy);
  if (x < pay || y < pay || x > en - 1 - pay || y > boy - 1 - pay) return 0;
  let w = 0, ww = 0, k = 0, kk = 0, c = 0, cc = 0;
  for (let i = 0; i < HALKA; i++) {
    const t = 1 / Math.hypot(HALKA_COS[i] / ux, HALKA_SIN[i] / uy);
    const dx = t * HALKA_COS[i];
    const dy = t * HALKA_SIN[i];
    const a = ikiliOku(kat, x + 2 * dx, y + 2 * dy);
    const b = ikiliOku(kat, x + 3 * dx, y + 3 * dy);
    const e = ikiliOku(kat, x + 0.9 * dx, y + 0.9 * dy);
    w += a; ww += a * a;
    k += b; kk += b * b;
    c += e; cc += e * e;
  }
  const fark = (w - Math.max(k, c)) / HALKA;
  if (fark <= 0.04 * (w / HALKA)) return 0;
  const dagilim = (ww + kk + cc - (w * w + k * k + c * c) / HALKA) / (3 * HALKA);
  return fark / Math.sqrt(dagilim + 2);
}

function gozAdaylari(katlar, enAltKat) {
  const adaylar = [];
  for (let l = enAltKat; l < katlar.length; l++) {
    const kat = katlar[l];
    const { v, en, boy } = kat;
    if (Math.min(en, boy) < 18) break;
    const w = en + 1;
    const I = new Uint32Array(w * (boy + 1)); // I[y·w + x]: (x, y) noktasının sol üstündeki toplam
    for (let y = 0, p = 0; y < boy; y++) {
      let s = 0;
      for (let x = 0, q = (y + 1) * w + 1; x < en; x++, p++, q++) {
        s += v[p];
        I[q] = s + I[q - w];
      }
    }
    // Kesit kutuları: [sağ alt, sağ üst, sol alt, sol üst] köşe kaymaları ve 1/alan.
    const kutu = (xa, xb, ya, yb) => [(yb + 1) * w + xb + 1, ya * w + xb + 1, (yb + 1) * w + xa, ya * w + xa, 1 / ((xb - xa + 1) * (yb - ya + 1))];
    const yatay = KESITLER.map(({ c, w0, w1, k0, k1, h }) => Float64Array.from(
      [kutu(-c, c, -h, h), kutu(-w1, -w0, -h, h), kutu(w0, w1, -h, h), kutu(-k1, -k0, -h, h), kutu(k0, k1, -h, h)].flat()));
    const dusey = KESITLER.map(({ c, w0, w1, k0, k1, h }) => Float64Array.from(
      [kutu(-h, h, -c, c), kutu(-h, h, -w1, -w0), kutu(-h, h, w0, w1), kutu(-h, h, -k1, -k0), kutu(-h, h, k0, k1)].flat()));
    const ort = (p, K, i) => ((I[p + K[i]] - I[p + K[i + 1]] - I[p + K[i + 2]] + I[p + K[i + 3]]) >>> 0) * K[i + 4];
    // Kesitin puanı: (en karanlık beyaz − en aydınlık siyah) / karşıtlık.
    const kesit = (p, K) => {
      const c = ort(p, K, 0);
      const a = ort(p, K, 5);
      if (a - c < 0.04 * a) return 0;
      const b = ort(p, K, 10);
      if (b - c < 0.04 * b) return 0;
      const beyaz = a < b ? a : b;
      const d = ort(p, K, 15);
      if (d >= beyaz) return 0;
      const e = ort(p, K, 20);
      if (e >= beyaz) return 0;
      return (beyaz - Math.max(c, d, e)) / ((a + b) / 2 - c);
    };
    for (let y = 8; y < boy - 8; y += 2) {
      for (let x = 8; x < en - 8; x += 2) {
        const p = y * w + x;
        let h = 0.15, hu = 0;
        for (let s = 0; s < KESITLER.length; s++) {
          const k1 = KESITLER[s].k1;
          if (x < k1 || x + k1 >= en) break;
          const r = kesit(p, yatay[s]);
          if (r > h) { h = r; hu = KESITLER[s].u; }
        }
        if (!hu) continue;
        let d = 0.15, du = 0;
        for (let s = 0; s < KESITLER.length; s++) {
          const k1 = KESITLER[s].k1;
          if (y < k1 || y + k1 >= boy) break;
          const r = kesit(p, dusey[s]);
          if (r > d) { d = r; du = KESITLER[s].u; }
        }
        if (!du) continue;
        const puan = halkaPuani(kat, x, y, hu, du);
        if (puan > 1.1) {
          const k = 2 ** l;
          adaylar.push({ x: (x + 0.5) * k - 0.5, y: (y + 0.5) * k - 0.5, u: Math.sqrt(hu * du) * k, puan });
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
    if (secilen.length >= 300) break;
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

function gozleriBul(katlar, enAltKat) {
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

function taslaklariBul(gozler, { boylar = [[12, 16]] } = {}) {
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
        const puan = ceza + sapma(Lm, m) + sapma(Ln, n) + (olagan(m, n) ? 0 : 3);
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
    }
  }
  cikti.sort((p, q) => p.puan - q.puan);
  return cikti;
}

// =============================================================================================
// 4. Kafes: gözlerden ve pullardan kâğıt → piksel dönüşümü
// =============================================================================================

/** Yerinde Cholesky çözümü: M (n × n, alt üçgeni dolu) · x = h; sonuç h'ye yazılır. */
function choleskyCoz(M, h, n) {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i * n + j];
      for (let k = 0; k < j; k++) s -= M[i * n + k] * M[j * n + k];
      M[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / M[j * n + j];
    }
  }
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
  // Kaba tarama, sonra daralan adımlarla tepeye tırmanma. Uzak adaylar hafifçe cezalandırılır.
  let adim = 0.4;
  let enIyi = 0, eX = 0, eY = 0;
  const N = Math.ceil(yaricap / adim);
  for (let j = -N; j <= N; j++) {
    for (let i = -N; i <= N; i++) {
      const X = i * adim;
      const Y = j * adim;
      const uz = (X * X + Y * Y) / (yaricap * yaricap);
      if (uz > 1.1) continue;
      const p = puanla(cx + a * X + b * Y, cy + c * X + d * Y) - 0.06 * uz;
      if (p > enIyi) { enIyi = p; eX = X; eY = Y; }
    }
  }
  if (enIyi < 0.5) return null;
  for (adim = 0.2; adim > 0.04; adim /= 2) {
    for (let tekrar = 0; tekrar < 3; tekrar++) {
      const X0 = eX;
      const Y0 = eY;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          if (!i && !j) continue;
          const X = X0 + i * adim;
          const Y = Y0 + j * adim;
          const p = puanla(cx + a * X + b * Y, cy + c * X + d * Y) - (0.06 * (X * X + Y * Y)) / (yaricap * yaricap);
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
 * Σ w·|r(i, j) − ölçüm|² + λ·Σ|ikinci farklar|² en küçük olur (eşlenik gradyan).
 * olcumler: [i, j, dx, dy, w]; i, j kesirli olabilir. Aykırı ölçümler (sinir'dan uzak) elenir.
 */
function yuzeyUydur(GW, GH, olcumler, lambda, sinir, turlar = 4) {
  const N = GW * GH;
  const cx = new Float64Array(N);
  const cy = new Float64Array(N);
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
  const kosegen = new Float64Array(N);
  const uygula = (x, y) => { // y = (AᵀWA + λL)·x
    y.fill(0);
    for (let t = 0; t < K; t++) {
      if (!w[t]) continue;
      const p = yer[t];
      const q = 4 * t;
      const s = w[t] * (kat[q] * x[p] + kat[q + 1] * x[p + 1] + kat[q + 2] * x[p + GW] + kat[q + 3] * x[p + GW + 1]);
      y[p] += s * kat[q];
      y[p + 1] += s * kat[q + 1];
      y[p + GW] += s * kat[q + 2];
      y[p + GW + 1] += s * kat[q + 3];
    }
    for (let j = 0, p = 0; j < GH; j++) {
      for (let i = 0; i < GW; i++, p++) {
        if (i && i < GW - 1) {
          const s = lambda * (x[p - 1] - 2 * x[p] + x[p + 1]);
          y[p - 1] += s; y[p] -= 2 * s; y[p + 1] += s;
        }
        if (j && j < GH - 1) {
          const s = lambda * (x[p - GW] - 2 * x[p] + x[p + GW]);
          y[p - GW] += s; y[p] -= 2 * s; y[p + GW] += s;
        }
        if (i < GW - 1 && j < GH - 1) {
          const s = 2 * lambda * (x[p] - x[p + 1] - x[p + GW] + x[p + GW + 1]);
          y[p] += s; y[p + 1] -= s; y[p + GW] -= s; y[p + GW + 1] += s;
        }
      }
    }
  };
  const b = new Float64Array(N), r = new Float64Array(N), z = new Float64Array(N), p = new Float64Array(N), Ap = new Float64Array(N);
  for (let tur = 0; tur < turlar; tur++) {
    kosegen.fill(14 * lambda + 1e-9);
    for (let t = 0; t < K; t++) for (let c = 0; c < 4; c++) kosegen[yer[t] + (c & 1) + (c >> 1) * GW] += w[t] * kat[4 * t + c] ** 2;
    for (const [hedef, sutun] of [[cx, 2], [cy, 3]]) {
      b.fill(0);
      for (let t = 0; t < K; t++) for (let c = 0; c < 4; c++) b[yer[t] + (c & 1) + (c >> 1) * GW] += w[t] * kat[4 * t + c] * olcumler[t][sutun];
      uygula(hedef, r);
      let rz = 0;
      let ilk = 0;
      for (let i = 0; i < N; i++) { r[i] = b[i] - r[i]; z[i] = r[i] / kosegen[i]; p[i] = z[i]; rz += r[i] * z[i]; ilk += (b[i] * b[i]) / kosegen[i]; }
      for (let it = 0; it < 220 && rz > 1e-10 * (ilk + 1e-12); it++) {
        uygula(p, Ap);
        let pAp = 0;
        for (let i = 0; i < N; i++) pAp += p[i] * Ap[i];
        const alfa = rz / pAp;
        let yeni = 0;
        for (let i = 0; i < N; i++) { hedef[i] += alfa * p[i]; r[i] -= alfa * Ap[i]; z[i] = r[i] / kosegen[i]; yeni += r[i] * z[i]; }
        const beta = yeni / rz;
        rz = yeni;
        for (let i = 0; i < N; i++) p[i] = z[i] + beta * p[i];
      }
    }
    if (tur === turlar - 1) break;
    for (let t = 0; t < K; t++) {
      const q = 4 * t;
      const s = yer[t];
      const ex = kat[q] * cx[s] + kat[q + 1] * cx[s + 1] + kat[q + 2] * cx[s + GW] + kat[q + 3] * cx[s + GW + 1] - olcumler[t][2];
      const ey = kat[q] * cy[s] + kat[q + 1] * cy[s + 1] + kat[q + 2] * cy[s + GW] + kat[q + 3] * cy[s + GW + 1] - olcumler[t][3];
      const u = (ex * ex + ey * ey) / (sinir * sinir * (tur ? 1 : 9));
      w[t] = u < 1 ? olcumler[t][4] * (1 - u) ** 2 : 0;
    }
  }
  return { x: cx, y: cy, w };
}

/**
 * Taslaktaki gözlerden başlayıp pulları komşudan komşuya büyüterek bulur. Dönen kafes:
 * düğümleri (2 + aralik·i, 2 + aralik·j) gözesinde duran, kenarlarından birer düğüm taşan ızgara.
 */
function kafesKur(katlar, gozler, taslak) {
  const { m, n, koseler } = taslak;
  const S = 28 * m + 5;
  const T = 28 * n + 5;
  const g = koseler.map((k) => (k < 0 ? null : gozler[k]));
  const gX = [7, S - 8, 7, S - 8];
  const gY = [7, 7, T - 8, T - 8];

  // Her gözde yerel türev: J·[ex ey]; ex ve ey, komşu gözlerin yönünden bulunur.
  const noktalar = [];
  const capalar = []; // [i, j, x, y, ağırlık] — düğüm birimiyle
  for (let c = 0; c < 4; c++) {
    if (!g[c]) continue;
    const yatay = g[c ^ 1];
    const dusey = g[c ^ 2];
    let ex = 0;
    let ey = 0;
    const yonKat = (o, isaret, cevir) => {
      const dx = (o.x - g[c].x) * isaret;
      const dy = (o.y - g[c].y) * isaret;
      const vx = g[c].K[0] * dx + g[c].K[1] * dy;
      const vy = g[c].K[2] * dx + g[c].K[3] * dy;
      const b = Math.hypot(vx, vy);
      if (cevir) { ex += vy / b; ey -= vx / b; } else { ex += vx / b; ey += vy / b; }
    };
    if (yatay) yonKat(yatay, c & 1 ? -1 : 1, false);
    if (dusey) yonKat(dusey, c & 2 ? -1 : 1, true);
    const b = Math.hypot(ex, ey) || 1;
    ex /= b;
    ey /= b;
    const J = g[c].J;
    const Jx = [J[0] * ex + J[1] * ey, J[2] * ex + J[3] * ey]; // ∂p/∂X
    const Jy = [-J[0] * ey + J[1] * ex, -J[2] * ey + J[3] * ex]; // ∂p/∂Y
    noktalar.push([gX[c], gY[c], g[c].x, g[c].y, 1]);
    capalar.push([(gX[c] - 2) / 28, (gY[c] - 2) / 28, g[c].x, g[c].y, 1]);
    for (const [X, Y] of [[8, 0], [-8, 0], [0, 8], [0, -8]]) {
      const x = g[c].x + X * Jx[0] + Y * Jy[0];
      const y = g[c].y + X * Jx[1] + Y * Jy[1];
      noktalar.push([gX[c] + X, gY[c] + Y, x, y, 0.1]);
      capalar.push([(gX[c] + X - 2) / 28, (gY[c] + Y - 2) / 28, x, y, 0.25]);
    }
  }
  const H = izdusumUydur(noktalar);

  const GW = m + 1;
  const GH = n + 1;
  const N = GW * GH;
  const taban = new Float64Array(6 * N);
  const o = new Float64Array(6);
  for (let j = 0, q = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++, q++) {
      if (!H(2 + 28 * i, 2 + 28 * j, o)) return null;
      taban.set(o, 6 * q);
    }
  }
  for (const c of capalar) {
    H(2 + 28 * c[0], 2 + 28 * c[1], o);
    c.push(c[2] - o[0], c[3] - o[1]);
  }

  // Büyütme
  const durum = new Uint8Array(N); // 0: bekliyor, 1: bulundu, 2: bulunamadı, 3: köşe (pul yok)
  durum[0] = durum[m] = durum[N - GW] = durum[N - 1] = 3;
  const rx = new Float64Array(N);
  const ry = new Float64Array(N);
  const puan = new Float64Array(N);
  const destek = new Float64Array(N);
  const destekle = (i, j, guc) => {
    for (let b = Math.max(0, Math.ceil(j - 1.6)); b <= Math.min(n, j + 1.6); b++) {
      for (let a = Math.max(0, Math.ceil(i - 1.6)); a <= Math.min(m, i + 1.6); a++) {
        destek[b * GW + a] += guc / (0.5 + (a - i) ** 2 + (b - j) ** 2);
      }
    }
  };
  for (const c of capalar) if (c[4] === 1) destekle(c[0], c[1], 1);
  const enAzKarsitlik = 0.3 * Math.min(...g.filter(Boolean).map((e) => e.karsitlik));
  let bulunan = 0;
  let denenen = 0;
  const JJ = [0, 0, 0, 0];
  const dene = (i, j, ikinci) => {
    const q = j * GW + i;
    // Yerel doğrusal kestirim: komşu artıklarına ağırlıklı düzlem
    let s0 = 1e-9, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, ax = 0, ay = 0, bxx = 0, bxy = 0, byx = 0, byy = 0, yakin = 0;
    const kat = (dx, dy, w, ux, uy) => {
      s0 += w; sx += w * dx; sy += w * dy; sxx += w * dx * dx; sxy += w * dx * dy; syy += w * dy * dy;
      ax += w * ux; ay += w * uy; bxx += w * dx * ux; bxy += w * dy * ux; byx += w * dx * uy; byy += w * dy * uy;
    };
    for (const c of capalar) {
      const dx = c[0] - i;
      const dy = c[1] - j;
      const u = dx * dx + dy * dy;
      if (u < 16) kat(dx, dy, c[4] / (0.4 + u) ** 2, c[5], c[6]);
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
    const M2 = M.slice();
    const u = Float64Array.from([ax, bxx, bxy]);
    const v = Float64Array.from([ay, byx, byy]);
    choleskyCoz(M, u, 3);
    choleskyCoz(M2, v, 3);
    const t = 6 * q;
    JJ[0] = taban[t + 2] + u[1] / 28;
    JJ[1] = taban[t + 3] + u[2] / 28;
    JJ[2] = taban[t + 4] + v[1] / 28;
    JJ[3] = taban[t + 5] + v[2] / 28;
    const b = pulAra(katlar, taban[t] + u[0], taban[t + 1] + v[0], JJ, yakin >= 3 ? 1.3 : 2.4, enAzKarsitlik);
    denenen++;
    if (!b || b.puan < (ikinci ? 0.62 : 0.7)) { durum[q] = 2; return; }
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
    dene(en % GW, (en / GW) | 0, false);
    if (denenen === 16 && bulunan < 4) return null;
    if (denenen === 48 && bulunan < 14) return null;
  }
  const toplam = N - 4;
  if (bulunan < Math.max(4, 0.22 * toplam)) return null;
  for (let q = 0; q < N; q++) if (durum[q] === 2) dene(q % GW, (q / GW) | 0, true);

  // Yüzey: kenarlarda bir düğüm taşan ızgara
  const olcek = Math.sqrt(Math.abs(taban[2] * taban[5] - taban[3] * taban[4]));
  const olcumler = [];
  for (let q = 0; q < N; q++) if (durum[q] === 1) olcumler.push([(q % GW) + 1, ((q / GW) | 0) + 1, rx[q], ry[q], puan[q] ** 4]);
  for (const c of capalar) if (c[4] === 1) olcumler.push([c[0] + 1, c[1] + 1, c[5], c[6], 1]);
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

export const _ic = { piramitKur, gozAdaylari, gozUydur, gozleriBul, taslaklariBul, kafesKur, kafesOku, pulAra, yuzeyUydur };
