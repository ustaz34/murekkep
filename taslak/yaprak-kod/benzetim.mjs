// Geliştirme için fotoğraf benzetimi (zemin gerçeği bilinen).
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { damlala, yaprakla, yaprakPiksel } from '/home/user/murekkep/js/yaprak-yaz.js';

export function rasgele(tohum) {
  let a = tohum >>> 0 || 1;
  const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.tam = (n) => Math.floor(f() * n);
  f.ara = (a, b) => a + (b - a) * f();
  f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(2 * Math.PI * f());
  return f;
}

// ---- tabaka: A4, birim göze -------------------------------------------------
export const RESIMLER = {
  duz: () => 128,
  acik: () => 0,
  koyu: () => 255,
  // keskin kenarlı, oymabaskıya benzer desen
  gravur: (x, y) => {
    const d = Math.hypot(x - 330, y - 420);
    const cizgi = Math.sin((x + 0.6 * y) * 0.55 + 6 * Math.sin(y * 0.02));
    let k = 128 + 110 * Math.sin(d * 0.03);
    if (d < 180) k = 255 - k;
    if (cizgi > 0.55) k = 255; else if (cizgi < -0.7) k = 0;
    return Math.max(0, Math.min(255, k | 0));
  },
  dalga: (x, y) => (127.5 + 127.5 * Math.sin(x * 0.05) * Math.cos(y * 0.037)) | 0,
};

/**
 * yapraklar -> yansıtma rasteri. K: göze başına raster pikseli. bosluk: yapraklar arası (göze).
 */
export function tabaka(yapraklar, { K = 8, sutun = 2, bosluk = 21.43, kenarX = 23.3, kenarY = 66.6, resim = RESIMLER.gravur, damlaGenlesme = 0, titreme = 0, murekkep = 0.09, kagit = 0.9, tohum = 7, pikselli = false } = {}) {
  const r = rasgele(tohum);
  const { S, T } = yapraklar[0];
  const satir = Math.ceil(yapraklar.length / sutun);
  const EN = sutun * S + (sutun - 1) * bosluk + 2 * kenarX;
  const BOY = satir * T + (satir - 1) * bosluk + 2 * kenarY;
  const RW = Math.round(EN * K), RH = Math.round(BOY * K);
  const ort = new Uint8Array(RW * RH); // mürekkep örtüsü
  const yerler = [];
  yapraklar.forEach((yap, s) => {
    const x0 = kenarX + (s % sutun) * (S + bosluk), y0 = kenarY + Math.floor(s / sutun) * (T + bosluk);
    yerler.push({ x0, y0, S, T, yaprak: yap });
    if (pikselli) {
      const px = yaprakPiksel(yap);
      for (let y = 0; y < T * K; y++) for (let x = 0; x < S * K; x++) {
        if (px[Math.floor(y / K) * S + Math.floor(x / K)]) ort[(Math.round(y0 * K) + y) * RW + Math.round(x0 * K) + x] = 255;
      }
      return;
    }
    const d = damlala(yap, { koyuluk: (x, y) => resim((s % sutun) * S + x, Math.floor(s / sutun) * T + y) });
    const A = K / 28;
    for (let i = 0; i < d.length; i += 3) {
      const cx = x0 * K + d[i] * A + (titreme ? r.gauss() * titreme * K : 0);
      const cy = y0 * K + d[i + 1] * A + (titreme ? r.gauss() * titreme * K : 0);
      const beyaz = d[i + 2] < 0;
      const yar = (Math.abs(d[i + 2]) * A) / 2 + (beyaz ? -1 : 1) * damlaGenlesme * K;
      if (yar <= 0) continue;
      const xa = Math.max(0, Math.floor(cx - yar - 1)), xb = Math.min(RW - 1, Math.ceil(cx + yar + 1));
      const ya = Math.max(0, Math.floor(cy - yar - 1)), yb = Math.min(RH - 1, Math.ceil(cy + yar + 1));
      for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
        const u = yar + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (u <= 0) continue;
        const k = u >= 1 ? 255 : (u * 255) | 0;
        const yer = y * RW + x;
        if (beyaz) { const v = 255 - k; if (ort[yer] > v) ort[yer] = v; } else if (ort[yer] < k) ort[yer] = k;
      }
    }
  });
  const R = new Uint8Array(RW * RH);
  const tablo = new Uint8Array(256);
  for (let i = 0; i < 256; i++) tablo[i] = Math.round(255 * (kagit + (murekkep - kagit) * (i / 255)));
  for (let i = 0; i < R.length; i++) R[i] = tablo[ort[i]];
  return { R, RW, RH, K, EN, BOY, yerler };
}

// ---- lekeler (rasteri değiştirir) ------------------------------------------
export function kopya(t) { return { ...t, R: t.R.slice() }; }
export function leke(t, cx, cy, yaricap, { koyu = 0.45, halka = 0.75, tohum = 3 } = {}) { // kahve lekesi (göze birimi)
  const r = rasgele(tohum); const K = t.K;
  const f = Array.from({ length: 5 }, (_, i) => [r.ara(0, 6.28), r.ara(0, 0.1 / (i + 1))]);
  const m = yaricap * 1.3;
  for (let y = Math.max(0, Math.floor((cy - m) * K)); y < Math.min(t.RH, (cy + m) * K); y++) for (let x = Math.max(0, Math.floor((cx - m) * K)); x < Math.min(t.RW, (cx + m) * K); x++) {
    const dx = x / K - cx, dy = y / K - cy, a = Math.atan2(dy, dx); let yar = yaricap;
    f.forEach(([p, g], i) => { yar *= 1 + g * Math.sin((i + 2) * a + p); });
    const d = Math.hypot(dx, dy) / yar; if (d > 1) continue;
    const c = d > 0.93 ? 1 - halka : 1 - koyu * (0.6 + 0.4 * d);
    t.R[y * t.RW + x] *= c;
  }
}
export function damgala(t, cx, cy, yaricap, deger = 20) { // opak leke
  const K = t.K;
  for (let y = Math.max(0, Math.floor((cy - yaricap) * K)); y < Math.min(t.RH, (cy + yaricap) * K); y++) for (let x = Math.max(0, Math.floor((cx - yaricap) * K)); x < Math.min(t.RW, (cx + yaricap) * K); x++) if (Math.hypot(x / K - cx, y / K - cy) < yaricap) t.R[y * t.RW + x] = deger;
}
export function karala(t, noktalar, kalinlik, deger = 25) { // kalem çizgisi (göze birimi)
  const K = t.K, yar = (kalinlik / 2) * K;
  for (let i = 0; i + 1 < noktalar.length; i++) {
    const [x0, y0] = noktalar[i], [x1, y1] = noktalar[i + 1];
    const L = Math.hypot(x1 - x0, y1 - y0) * K, adim = Math.max(1, Math.ceil(L / (yar * 0.5)));
    for (let s = 0; s <= adim; s++) {
      const cx = (x0 + ((x1 - x0) * s) / adim) * K, cy = (y0 + ((y1 - y0) * s) / adim) * K;
      for (let y = Math.max(0, Math.floor(cy - yar)); y <= Math.min(t.RH - 1, cy + yar); y++) for (let x = Math.max(0, Math.floor(cx - yar)); x <= Math.min(t.RW - 1, cx + yar); x++) if ((x - cx) ** 2 + (y - cy) ** 2 < yar * yar) t.R[y * t.RW + x] = deger;
    }
  }
}
export function rasgeleKarala(t, bolge, adet, kalinlik, r) { // bölgede serbest el çizgileri
  for (let a = 0; a < adet; a++) {
    let x = r.ara(bolge.x0, bolge.x0 + bolge.S), y = r.ara(bolge.y0, bolge.y0 + bolge.T), yon = r.ara(0, 6.28);
    const n = [[x, y]];
    for (let i = 0; i < 40; i++) { yon += r.gauss() * 0.5; x += 9 * Math.cos(yon); y += 9 * Math.sin(yon); n.push([x, y]); }
    karala(t, n, kalinlik);
  }
}
export function yirt(t, x0, y0, x1, y1, deger = 90) { for (let y = Math.max(0, Math.floor(y0 * t.K)); y < Math.min(t.RH, y1 * t.K); y++) t.R.fill(deger, y * t.RW + Math.max(0, Math.floor(x0 * t.K)), y * t.RW + Math.min(t.RW, Math.floor(x1 * t.K))); }

// ---- kamera -----------------------------------------------------------------
/**
 * hedef: görüntü ortasına gelen kâğıt noktası (göze), olcek: oradaki piksel/göze.
 * donus, egimX, egimY derece. yuzey: {tur:'silindir', yon, genlik, dalga, faz} listesi + burusuk.
 */
export function kamera(t, { en, boy, olcek, hedef = [t.EN / 2, t.BOY / 2], donus = 0, egimX = 0, egimY = 0, f = 1.35 * Math.max(en, boy) / 1.6, yuzey = null, mercek = 0 }) {
  const D = f / olcek;
  const rd = Math.PI / 180;
  const [cz, sz, cx, sx, cy, sy] = [Math.cos(donus * rd), Math.sin(donus * rd), Math.cos(egimX * rd), Math.sin(egimX * rd), Math.cos(egimY * rd), Math.sin(egimY * rd)];
  // R = Rx · Ry · Rz
  const carp = (A, B) => { const C = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return C; };
  const R = carp(carp([1, 0, 0, 0, cx, -sx, 0, sx, cx], [cy, 0, sy, 0, 1, 0, -sy, 0, cy]), [cz, -sz, 0, sz, cz, 0, 0, 0, 1]);
  // yüzey: silindir z = h(a), yay uzunluğu korunur
  let h = () => 0, sinv = (s) => s, sofa = (a) => a, ca = 1, sa = 0, tumsek = [];
  if (yuzey) {
    const { yon = 0, genlik = 0, dalga = 700, faz = 0, burusuk = [], kat = null } = yuzey;
    ca = Math.cos(yon * rd); sa = Math.sin(yon * rd);
    let ham = (a) => genlik * Math.cos((2 * Math.PI * a) / dalga + faz);
    if (kat) ham = (a) => (genlik ? genlik * Math.cos((2 * Math.PI * a) / dalga + faz) : 0) + kat.reduce((z, k) => z + (a > k.a ? (a - k.a) * k.egim : 0), 0);
    h = ham; tumsek = burusuk;
    const L = 1600, adim = 1, tab = new Float64Array(2 * L + 1);
    let s = 0; tab[L] = 0;
    for (let i = 1; i <= L; i++) { const d = ham(i) - ham(i - 1); s += Math.hypot(1, d); tab[L + i] = s; }
    s = 0; for (let i = 1; i <= L; i++) { const d = ham(-i) - ham(-i + 1); s -= Math.hypot(1, d); tab[L - i] = s; }
    sofa = (a) => { const q = Math.max(0, Math.min(2 * L - 1e-6, a + L)), i = Math.floor(q); return tab[i] + (tab[i + 1] - tab[i]) * (q - i); };
    sinv = (v) => { let lo = 0, hi = 2 * L; while (hi - lo > 1) { const o = (lo + hi) >> 1; if (tab[o] <= v) lo = o; else hi = o; } return lo - L + (v - tab[lo]) / (tab[hi] - tab[lo]); };
  }
  const ox = t.EN / 2, oy = t.BOY / 2;
  const yukseklik = (x, y) => { let z = h(x * ca + y * sa); for (const b of tumsek) { const d2 = ((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r); z += b.g * Math.exp(-d2); } return z; };
  const yuzeye = (u, v) => { // kâğıt -> 3B
    const X = u - ox, Y = v - oy, s = X * ca + Y * sa, b = -X * sa + Y * ca, a = sinv(s);
    const x = a * ca - b * sa, y = a * sa + b * ca; return [x, y, -yukseklik(x, y)];
  };
  const Hd = yuzeye(hedef[0], hedef[1]);
  const pr = (u, v) => {
    const P = yuzeye(u, v), x = P[0] - Hd[0], y = P[1] - Hd[1], z = P[2] - Hd[2];
    const X = R[0] * x + R[1] * y + R[2] * z, Y = R[3] * x + R[4] * y + R[5] * z, Z = R[6] * x + R[7] * y + R[8] * z + D;
    let a = X / Z, b = Y / Z; const r2 = (a * a + b * b); const k = 1 + mercek * r2; a *= k; b *= k;
    return [en / 2 + f * a, boy / 2 + f * b];
  };
  // ters: piksel -> kâğıt
  const O = [Hd[0] - R[6] * D, Hd[1] - R[7] * D, Hd[2] - R[8] * D];
  const tersi = (px, py) => {
    let a = (px - en / 2) / f, b = (py - boy / 2) / f;
    if (mercek) { const a0 = a, b0 = b; for (let i = 0; i < 6; i++) { const k = 1 + mercek * (a * a + b * b); a = a0 / k; b = b0 / k; } }
    const dx = R[0] * a + R[3] * b + R[6], dy = R[1] * a + R[4] * b + R[7], dz = R[2] * a + R[5] * b + R[8];
    let z = 0, x = 0, y = 0;
    for (let i = 0; i < 25; i++) { const tt = (z - O[2]) / dz; x = O[0] + tt * dx; y = O[1] + tt * dy; const z2 = -yukseklik(x, y); if (Math.abs(z2 - z) < 1e-4) { z = z2; break; } z = z2; }
    const s = sofa(x * ca + y * sa), bb = -x * sa + y * ca;
    return [ox + s * ca - bb * sa, oy + s * sa + bb * ca];
  };
  return { en, boy, izdusur: pr, tersi, olcek };
}

// ---- çekim ------------------------------------------------------------------
const GAUSS = new Float32Array(65536); { const r = rasgele(99); for (let i = 0; i < 65536; i++) GAUSS[i] = r.gauss(); }

function bulanik1(src, w, h, sigma) { // ayrılabilir Gauss
  const r = Math.max(1, Math.ceil(3 * sigma)); const k = new Float32Array(2 * r + 1); let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp((-i * i) / (2 * sigma * sigma)); for (let i = 0; i < k.length; i++) k[i] /= s;
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { let q = x + i; if (q < 0) q = 0; else if (q >= w) q = w - 1; v += k[i + r] * src[o + q]; } a[o + x] = v; } }
  for (let i = -r; i <= r; i++) { const c = k[i + r]; for (let y = 0; y < h; y++) { let q = y + i; if (q < 0) q = 0; else if (q >= h) q = h - 1; const o = y * w, p = q * w; for (let x = 0; x < w; x++) b[o + x] += c * a[p + x]; } }
  return b;
}
function cekirdek(src, w, h, liste) { // seyrek çekirdek: [dx,dy,agirlik]
  const b = new Float32Array(w * h);
  for (const [dx, dy, c] of liste) for (let y = 0; y < h; y++) { let q = y + dy; if (q < 0) q = 0; else if (q >= h) q = h - 1; const o = y * w, p = q * w; const xa = Math.max(0, -dx), xb = Math.min(w, w - dx); for (let x = 0; x < xa; x++) b[o + x] += c * src[p]; for (let x = xa; x < xb; x++) b[o + x] += c * src[p + x + dx]; for (let x = xb; x < w; x++) b[o + x] += c * src[p + w - 1]; }
  return b;
}
export function diskCekirdegi(yar) { const r = Math.ceil(yar + 0.5), l = []; let s = 0; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { let c = 0; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (Math.hypot(x + (i - 2) / 5, y + (j - 2) / 5) <= yar) c++; if (c) { l.push([x, y, c]); s += c; } } l.forEach((e) => (e[2] /= s)); return l; }
export function hareketCekirdegi(boy, aci) { const m = new Map(), n = Math.max(2, Math.ceil(boy * 4)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * boy, x = u * Math.cos((aci * Math.PI) / 180), y = u * Math.sin((aci * Math.PI) / 180), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; for (const [a, b, c] of [[x0, y0, (1 - fx) * (1 - fy)], [x0 + 1, y0, fx * (1 - fy)], [x0, y0 + 1, (1 - fx) * fy], [x0 + 1, y0 + 1, fx * fy]]) if (c > 1e-6) m.set(a + ',' + b, (m.get(a + ',' + b) || 0) + c / n); } return [...m].map(([k, c]) => [...k.split(',').map(Number), c]); }

/**
 * Çekim. isik: {seviye, gx, gy, vinyet, golge:[{x,y,aci,yumusak,siddet}], parlama:{x,y,r,g}}
 * bulanik: {gauss, disk, hareket:[boy, aci]}, gurultu: {atis, okuma}, gama, keskin: {miktar, sigma}, jpeg: kalite
 */
export function cek(t, kam, { arka = 0.35, isik = {}, bulanik = { gauss: 0.7 }, gurultu = { atis: 0.0006, okuma: 0.004 }, gama = 2.2, keskin = null, jpeg = 90, tohum = 1, alanGama = true, moire = null } = {}) {
  const { en: W, boy: H } = kam; const r = rasgele(tohum);
  const { R, RW, RH, K } = t;
  const SS = Math.max(2, Math.ceil(K / (1.3 * kam.olcek)));
  const A = 8, GW = Math.ceil(W / A) + 1, GH = Math.ceil(H / A) + 1;
  const gu = new Float32Array(GW * GH), gv = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const [u, v] = kam.tersi(i * A, j * A); gu[j * GW + i] = u * K; gv[j * GW + i] = v * K; }
  let im = new Float32Array(W * H);
  const { seviye = 0.7, gx = 0, gy = 0, vinyet = 0.15, golge = [], parlama = null } = isik;
  const ark = arka * 255;
  for (let ty = 0; ty < GH - 1; ty++) for (let tx = 0; tx < GW - 1; tx++) {
    const o = ty * GW + tx; const u00 = gu[o], u10 = gu[o + 1], u01 = gu[o + GW], u11 = gu[o + GW + 1], v00 = gv[o], v10 = gv[o + 1], v01 = gv[o + GW], v11 = gv[o + GW + 1];
    const yb = Math.min(A, H - ty * A), xb = Math.min(A, W - tx * A);
    for (let y = 0; y < yb; y++) for (let x = 0; x < xb; x++) {
      let top = 0;
      for (let sy = 0; sy < SS; sy++) { const fy = (y + (sy + 0.5) / SS) / A; const ua = u00 + (u01 - u00) * fy, ub = u10 + (u11 - u10) * fy, va = v00 + (v01 - v00) * fy, vb = v10 + (v11 - v10) * fy;
        for (let sx = 0; sx < SS; sx++) { const fx = (x + (sx + 0.5) / SS) / A; const u = ua + (ub - ua) * fx - 0.5, v = va + (vb - va) * fx - 0.5; const iu = Math.floor(u), iv = Math.floor(v);
          if (iu < 0 || iv < 0 || iu >= RW - 1 || iv >= RH - 1) { top += ark; continue; }
          const p = iv * RW + iu, a = u - iu, b = v - iv; const s0 = R[p] + (R[p + 1] - R[p]) * a, s1 = R[p + RW] + (R[p + RW + 1] - R[p + RW]) * a; top += s0 + (s1 - s0) * b; } }
      im[(ty * A + y) * W + tx * A + x] = top / (SS * SS * 255);
    }
  }
  if (moire) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [a, fx, fy, g] = moire; im[y * W + x] *= 1 - g * (0.5 + 0.5 * Math.sin(fx * x + fy * y + a)); }
  // ışık
  const koseg = Math.hypot(W, H) / 2;
  for (let y = 0; y < H; y++) { const ny = (y - H / 2) / (H / 2); for (let x = 0; x < W; x++) { const nx = (x - W / 2) / (W / 2); const rr = Math.hypot(x - W / 2, y - H / 2) / koseg; let L = seviye * (1 + gx * nx + gy * ny) * (1 - vinyet * rr * rr); for (const g of golge) { const d = (x - g.x * W) * Math.cos(g.aci) + (y - g.y * H) * Math.sin(g.aci); const s = 1 / (1 + Math.exp(-d / (g.yumusak * W))); L *= 1 - g.siddet * s; } let v = im[y * W + x] * L; if (parlama) { const d2 = ((x - parlama.x * W) ** 2 + (y - parlama.y * H) ** 2) / (parlama.r * W) ** 2; v += parlama.g * Math.exp(-d2); } im[y * W + x] = v; } }
  if (bulanik.gauss) im = bulanik1(im, W, H, bulanik.gauss);
  if (bulanik.disk) im = cekirdek(im, W, H, diskCekirdegi(bulanik.disk));
  if (bulanik.hareket) im = cekirdek(im, W, H, hareketCekirdegi(...bulanik.hareket));
  let tt = (tohum * 7919) | 0;
  const { atis, okuma } = gurultu;
  for (let i = 0; i < im.length; i++) { tt = (Math.imul(tt, 1664525) + 1013904223) | 0; const L = im[i] < 0 ? 0 : im[i]; im[i] = L + GAUSS[tt >>> 16] * Math.sqrt(atis * L + okuma * okuma); }
  const cikti = new Uint8Array(W * H);
  if (gama !== 1) for (let i = 0; i < im.length; i++) im[i] = im[i] <= 0 ? 0 : Math.pow(im[i], 1 / gama);
  if (keskin) { const b = bulanik1(im, W, H, keskin.sigma ?? 1); for (let i = 0; i < im.length; i++) im[i] += keskin.miktar * (im[i] - b[i]); }
  for (let i = 0; i < im.length; i++) { const v = im[i] * 255 + 0.5; cikti[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
  if (jpeg) jpegle(cikti, W, H, jpeg);
  return { gri: cikti, en: W, boy: H, kam };
}

const NIC = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const DCT = new Float32Array(64); for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) DCT[u * 8 + x] = (u ? 0.5 : Math.SQRT1_2 / 2) * Math.cos(((2 * x + 1) * u * Math.PI) / 16);
export function jpegle(g, W, H, kalite) {
  const o = kalite < 50 ? 5000 / kalite : 200 - 2 * kalite; const Q = NIC.map((q) => Math.max(1, Math.min(255, Math.floor((q * o + 50) / 100))));
  const a = new Float32Array(64), b = new Float32Array(64);
  for (let by = 0; by < H; by += 8) for (let bx = 0; bx < W; bx += 8) {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) a[y * 8 + x] = g[Math.min(H - 1, by + y) * W + Math.min(W - 1, bx + x)] - 128;
    for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += DCT[u * 8 + x] * a[y * 8 + x]; b[y * 8 + u] = s; }
    for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let y = 0; y < 8; y++) s += DCT[v * 8 + y] * b[y * 8 + u]; const q = Q[v * 8 + u]; a[v * 8 + u] = Math.round(s / q) * q; }
    for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) { let s = 0; for (let u = 0; u < 8; u++) s += DCT[u * 8 + x] * a[v * 8 + u]; b[v * 8 + x] = s; }
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { let s = 0; for (let v = 0; v < 8; v++) s += DCT[v * 8 + y] * b[v * 8 + x]; if (by + y < H && bx + x < W) { s += 128.5; g[(by + y) * W + bx + x] = s < 0 ? 0 : s > 255 ? 255 : s; } }
  }
}

// ---- PNG --------------------------------------------------------------------
const CRC = new Int32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; return c; });
export function png(yol, w, h, veri, kanal = 1) {
  const ham = Buffer.alloc((w * kanal + 1) * h); for (let y = 0; y < h; y++) Buffer.from(veri.buffer, veri.byteOffset + y * w * kanal, w * kanal).copy(ham, y * (w * kanal + 1) + 1);
  const par = (ad, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(ad, 4, 'latin1'); d.copy(b, 8); let c = -1; for (let i = 4; i < 8 + d.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeInt32BE(~c, 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = kanal === 3 ? 2 : 0;
  writeFileSync(yol, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), par('IHDR', ih), par('IDAT', deflateSync(ham, { level: 4 })), par('IEND', Buffer.alloc(0))]));
}
export function kirp(g, x0, y0, w, h, b = 1) { const o = new Uint8Array(w * b * h * b); for (let y = 0; y < h * b; y++) for (let x = 0; x < w * b; x++) o[y * w * b + x] = g.gri[Math.min(g.boy - 1, y0 + Math.floor(y / b)) * g.en + Math.min(g.en - 1, x0 + Math.floor(x / b))]; return { gri: o, en: w * b, boy: h * b }; }
export function kucult(g, k) { const w = Math.floor(g.en / k), h = Math.floor(g.boy / k), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += g.gri[(y * k + j) * g.en + x * k + i]; o[y * w + x] = s / (k * k); } return { gri: o, en: w, boy: h }; }

export function ornekVeri(uzunluk = 41000, tohum = 5) { const r = rasgele(tohum); return Uint8Array.from({ length: uzunluk }, () => r.tam(256)); }
export function ornekYapraklar(s = {}) { return yaprakla(ornekVeri(s.uzunluk), { eslik: 1, ...s }); }
