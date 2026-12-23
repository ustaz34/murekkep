// Hezarfen motoru (ilk örnek): 1632 İstanbul'unu 360 x 512 noktalık, 1 bitlik ekrana "oyma
// baskı" gibi çizer. Kurallar Mürekkep makinesininkiyle aynıdır: yalnız 32 bit işaretli tam
// sayı; kesirler 16.16; mf(x,y) = (x*y)>>16 tek 64 bitlik işlemdir. Kayan nokta yoktur.
// Bu dosya Kalem'e satır satır çevrilebilsin diye bilerek sade yazılmıştır.
import { SUTUN, DIZEK, HARITA, YAPILAR, CAMILER, KULELER, SEMTLER } from './dunya.mjs';

export const EN = 360, BOY = 512, SATIR = 12;
export const E = new Int32Array(SATIR * BOY);            // ekran: 1 = mürekkep, düşük bit solda

// ================================================================ sayılar
export function mf(x, y) { return (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0; }
export function bol(a, b) { return (a / b) | 0; }
export function k8(x, n) { return mf(x, n << 8); }       // x'in n/256'sı
export function sn(a) {                                  // tam tur 65536 -> 16.16
  let e = a & 32768;
  a &= 32767;
  if (a > 16384) a = 32768 - a;
  const x = a << 2, k = mf(x, x);
  let r = mf(x, mf(k, mf(k, 4764) - 42224) + 102936);
  if (r > 65536) r = 65536;
  return e ? -r : r;
}
export function ks(a) { return sn(a + 16384); }
export function karma(a) {
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d);
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39);
  return a ^ (a >>> 15);
}
function mutlak(a) { return a < 0 ? -a : a; }

// ================================================================ tarama (oyma çizgi) tabloları
// 16 yön x 8 ton x 64 evre; her öge 32 noktalık bir sözcük. des = yön * 8 + ton.
const T = new Int32Array(8192), TA = new Int32Array(128), TB = new Int32Array(128);
const ARALIK = [8, 8, 6, 4, 3, 4, 3, 8], KALIN = [0, 1, 1, 1, 1, 2, 2, 8];
function tablolar() {
  for (let d = 0; d < 16; d++) {
    let nx = sn(d << 11), ny = ks(d << 11), b = mutlak(nx) > mutlak(ny) ? mutlak(nx) : mutlak(ny);
    nx = bol(nx << 8, b >> 8); ny = bol(ny << 8, b >> 8);
    for (let t = 0; t < 8; t++) {
      const a = ARALIK[t], k = KALIN[t] << 16, o = d * 8 + t;
      TA[o] = bol(nx << 5, a); TB[o] = bol(ny, a);
      for (let f = 0; f < 64; f++) {
        let w = 0;
        for (let i = 0; i < 32; i++)
          if (Math.imul(((f << 10) + bol(Math.imul(nx, i) + 32768, a)) & 65535, a) < k) w |= 1 << i;
        T[(o << 6) + f] = w;
      }
    }
  }
}

// ================================================================ çokgen
const PX = new Int32Array(64), PY = new Int32Array(64), K = new Int32Array(4 * BOY);
let np = 0;
function kenar(t, xa, ya, xb, yb, ilk) {                 // zincirin bir kenarı; satır başına [lo,hi]
  let lo, hi, i;
  if (yb < 0 || ya >= BOY) return;
  if (ya === yb) {
    i = ya * 4 + t; lo = xa; hi = xb;
    if (xa > xb) { lo = xb; hi = xa; }
    if (!ilk) { if (K[i] < lo) lo = K[i]; if (K[i + 1] > hi) hi = K[i + 1]; }
    K[i] = lo; K[i + 1] = hi;
    return;
  }
  const m = bol((xb - xa) << 16, yb - ya);
  let e = (xa << 16) + 32768 + (m >> 1), p = xa, q;
  if (ya < 0) { e = (e + Math.imul(m, -ya)) | 0; p = (e - m) >> 16; ya = 0; ilk = 1; }
  i = ya * 4 + t;
  const i0 = i, son = (yb < BOY ? yb : BOY) * 4 + t;
  lo = K[i]; hi = K[i + 1];
  if (m >= 0) while (i < son) { q = e >> 16; K[i] = p; K[i + 1] = q > p ? q - 1 : p; p = q; e = (e + m) | 0; i += 4; }
  else while (i < son) { q = e >> 16; K[i + 1] = p; K[i] = q < p ? q + 1 : p; p = q; e = (e + m) | 0; i += 4; }
  if (yb < BOY) { if (p < xb) { K[i] = p; K[i + 1] = xb; } else { K[i] = xb; K[i + 1] = p; } }
  if (!ilk) { if (lo < K[i0]) K[i0] = lo; if (hi > K[i0 + 1]) K[i0 + 1] = hi; }
}
function yatay(y, a, b, p) {                             // [a,b] aralığına p sözcüğünü yaz
  if (a < 0) a = 0;
  if (b >= EN) b = EN - 1;
  if (a > b || y < 0 || y >= BOY) return;
  let i = y * SATIR + (a >> 5), m = -1 << a;
  const j = y * SATIR + (b >> 5), n = -1 >>> ~b;
  if (i === j) m &= n;
  else {
    E[i] = (E[i] & ~m) | (p & m); i++;
    while (i < j) E[i++] = p;
    m = n;
  }
  E[i] = (E[i] & ~m) | (p & m);
}
// kip: 0 dış çizgili, 1 çizgisiz, 2 saydam (yalnız mürekkep ekler), 3 dış çizgili + beyaz hale
export function cokgen(n, des, kip) {
  let u = 0, alt = PY[0], i, j;
  for (i = 1; i < n; i++) { if (PY[i] < PY[u]) u = i; if (PY[i] > alt) alt = PY[i]; }
  const ust = PY[u];
  if (alt < 0 || ust >= BOY) return;
  for (let t = 0; t < 4; t += 2) {
    let ilk = 1;
    i = u;
    do {
      j = t ? i - 1 : i + 1;
      if (j === n) j = 0;
      if (j < 0) j = n - 1;
      if (PY[j] < PY[i]) break;
      kenar(t, PX[i], PY[i], PX[j], PY[j], ilk);
      ilk = 0; i = j;
    } while (PY[i] < alt);
  }
  let y = ust < 0 ? 0 : ust;
  const son = alt < BOY ? alt : BOY - 1, o = ((y + son) >> 1) * 4;
  let sl = 0, sg = 2;
  if (K[o] + K[o + 1] > K[o + 2] + K[o + 3]) { sl = 2; sg = 0; }
  const tt = des << 6, A = TA[des], B = TB[des];
  let f = Math.imul(B, y);
  if (kip === 3) { kip = 0; for (i = y; i <= son; i++) yatay(i, K[i * 4 + sl] - 1, K[i * 4 + sg + 1] + 1, 0); yatay(ust - 1, K[y * 4 + sl], K[y * 4 + sg + 1], 0); }
  for (; y <= son; y++) {
    const k = y * 4;
    let a = K[k + sl], d = K[k + sg + 1];
    if (a < 0) a = 0;
    if (d >= EN) d = EN - 1;
    if (a <= d) {
      if (kip === 0) {
        yatay(y, a, d, -1);
        a = K[k + sl + 1] + 1; d = K[k + sg] - 1;
        if (a < 0) a = 0;
        if (d >= EN) d = EN - 1;
        if (y === ust || y === alt) d = -1;
      }
      if (a <= d) {
        i = y * SATIR + (a >> 5); j = y * SATIR + (d >> 5);
        let m = -1 << a, g = (f + Math.imul(A, a >> 5)) | 0;
        for (;;) {
          if (i === j) m &= -1 >>> ~d;
          const p = T[tt + ((g >> 10) & 63)];
          if (kip === 2) E[i] |= p & m; else E[i] = (E[i] & ~m) | (p & m);
          if (i === j) break;
          i++; m = -1; g = (g + A) | 0;
        }
      }
    }
    f = (f + B) | 0;
  }
}
function nokta(x, y, r) {
  if (x < 0 || y < 0 || x >= EN || y >= BOY) return;
  const i = y * SATIR + (x >> 5);
  if (r) E[i] |= 1 << x; else E[i] &= ~(1 << x);
}
export function cizgi(xa, ya, xb, yb, kes) {             // kes: 32 bitlik kesik çizgi deseni
  const dx = mutlak(xb - xa), dy = mutlak(yb - ya), sx = xa < xb ? 1 : -1, sy = ya < yb ? 1 : -1;
  let h = dx - dy, k = 0;
  if (dx > 2000 || dy > 2000) return;
  for (;;) {
    if ((kes >> (k & 31)) & 1) nokta(xa, ya, 1);
    k++;
    if (xa === xb && ya === yb) return;
    const c = h * 2;
    if (c > -dy) { h -= dy; xa += sx; }
    if (c < dx) { h += dx; ya += sy; }
  }
}

// ================================================================ kamera
// M: dünya -> kamera (X sağ, Y yukarı, Z ileri). Eğim, gerçek dönme değil mercek kaydırmasıdır;
// oymacıların yaptığı gibi düşeyler hep koşut kalır.
export const S = { x: 0, y: 0, z: 0, yon: 0, egim: 0, yat: 0, odak: 400, cy: 220, zaman: 0 };
export const M = new Int32Array(9);
let VX = 0, VY = 0, VZ = 0, SX = 0, SY = 0, OL = 0;      // son dönüşüm / izdüşüm
let KY = 0, SY_ = 0, KA = 0, SA = 0, ufkY = 0, ufkE = 0, yonY = 0;
function kamera() {
  SY_ = sn(S.yon); KY = ks(S.yon); SA = sn(S.yat); KA = ks(S.yat);
  const bx = -mf(S.egim, SY_), by = -mf(S.egim, KY);
  M[0] = mf(KY, KA) - mf(bx, SA); M[1] = -mf(SY_, KA) - mf(by, SA); M[2] = -SA;
  M[3] = mf(bx, KA) + mf(KY, SA); M[4] = mf(by, KA) - mf(SY_, SA); M[5] = KA;
  M[6] = SY_; M[7] = KY;
  // ufuk çizgisi: y = ufkY + ufkE * (x - 180)
  ufkE = -bol(SA << 8, KA >> 8);
  ufkY = S.cy + bol(Math.imul(S.egim >> 4, S.odak), KA >> 4);
  yonY = ((1024 - S.yat) >> 11) & 15;                    // ufka koşut tarama yönü
}
function donus(x, y, z) {
  x = (x - S.x) | 0; y = (y - S.y) | 0; z = (z - S.z) | 0;
  VX = (mf(x, M[0]) + mf(y, M[1]) + mf(z, M[2])) | 0;
  VY = (mf(x, M[3]) + mf(y, M[4]) + mf(z, M[5])) | 0;
  VZ = (mf(x, M[6]) + mf(y, M[7])) | 0;
}
function izdus() {
  OL = bol(S.odak << 22, VZ >> 10);                      // nokta / metre (16.16)
  SX = 180 + ((mf(VX, OL) + 32768) >> 16);
  SY = S.cy - ((mf(VY, OL) + 32768) >> 16);
}

// ---------------------------------------------------------------- kırpmalı 3B yüz
const C = new Int32Array(96), D = new Int32Array(96);
let nk = 0;
const YAKIN = 3 << 16;
function kosek(x, y, z) { C[nk] = x; C[nk + 1] = y; C[nk + 2] = z; nk += 3; }
function kose(x, y, z) { donus(x, y, z); kosek(VX, VY, VZ); }
function duzlem(p, i) {
  const z = C[i + 2];
  if (p === 0) return z - YAKIN;
  if (p === 1) return z - (C[i] >> 3);
  if (p === 2) return z + (C[i] >> 3);
  if (p === 3) return z - (C[i + 1] >> 3);
  return z + (C[i + 1] >> 3);
}
function yuz(des, kip, arka) {                           // arka=1: arkası dönükse çizme
  let n = nk, kod = 0, i, m, q = 0;
  nk = 0;
  for (i = 0; i < n; i += 3) for (let p = 0; p < 5; p++) if (duzlem(p, i) < 0) kod |= 1 << p;
  for (let p = 0; p < 5; p++) if ((kod >> p) & 1) {      // Sutherland–Hodgman
    let j = n - 3, dj = duzlem(p, j);
    m = 0;
    for (i = 0; i < n; i += 3) {
      const di = duzlem(p, i);
      if ((di ^ dj) < 0) {
        const t = bol((dj >> 12) << 14, (dj - di) >> 12) << 2;
        D[m] = C[j] + mf(C[i] - C[j], t); D[m + 1] = C[j + 1] + mf(C[i + 1] - C[j + 1], t); D[m + 2] = C[j + 2] + mf(C[i + 2] - C[j + 2], t);
        m += 3;
      }
      if (di >= 0) { D[m] = C[i]; D[m + 1] = C[i + 1]; D[m + 2] = C[i + 2]; m += 3; }
      j = i; dj = di;
    }
    n = m;
    if (n < 9) return 0;
    for (i = 0; i < n; i++) C[i] = D[i];
  }
  for (i = 0; i < n; i += 3) {
    VX = C[i]; VY = C[i + 1]; VZ = C[i + 2] < 65536 ? 65536 : C[i + 2];
    izdus(); PX[q] = SX; PY[q] = SY; q++;
  }
  if (arka && !onden(q)) return 0;
  cokgen(q, des, kip);
  return 1;
}
function onden(n) {                                      // ekrandaki dönüş yönü: önü dönük mü?
  let a = 0;
  for (let i = 1; i < n - 1; i++) a = (a + Math.imul(PX[i] - PX[0], PY[i + 1] - PY[0]) - Math.imul(PX[i + 1] - PX[0], PY[i] - PY[0])) | 0;
  return a > 0;
}

// ================================================================ nesne çerçevesi
// Bir nesne, taban noktasının ekrandaki yeri ve metre başına nokta sayısıyla çizilir:
// (a: sağa, e: derine, b: yukarı) -> ekran. Dönel gövdeler (kubbe, minare, kule) 2B çizilir.
let ox = 0, oy = 0, os = 0, oz = 0, rx = 0, ry = 0, ux = 0, uy = 0, yas = 0;
export const GUN = 42780;                                // güneş: 235° (güneybatı), ikindi
let gx = 0, sag = 1, gunX = -9999;                       // gölge sınırı, gölge sağda mı
function cerceve(x, y, s, e) {
  ox = x; oy = y; os = s; yas = e;
  rx = mf(s, KA); ry = -mf(s, SA); ux = -mf(s, SA); uy = -rx;
}
function yer(x, y, z) {                                  // taban noktasını kur; çok yakınsa 0
  donus(x, y, z);
  if (VZ < 8 << 16) return 0;
  izdus(); oz = VZ;
  let e = bol(S.z - z, VZ >> 16);
  if (e > 46000) e = 46000;
  if (e < -16000) e = -16000;
  cerceve(SX, SY, OL, e);
  return 1;
}
function p2(a, b) {
  PX[np] = ox + ((mf(a, rx) + mf(b, ux) + 32768) >> 16);
  PY[np] = oy + ((mf(a, ry) + mf(b, uy) + 32768) >> 16);
  np++;
}
const CK = new Int32Array(25), SK = new Int32Array(25);
function adim() { return 1; }
function halka(r, z, h, a, b, st) {                      // elips yayı: a..b (24'te bir tur)
  for (; a <= b; a += st) p2(mf(CK[a], r), z + mf(SK[a], h));
}
function inceAdim(r) { r = mf(r, os) >> 16; return r < 3 ? 3 : r < 8 ? 2 : 1; }
let hale = 0, solgun = 0;                                // hale: beyaz çevre; solgun: uzaklık solması
function ton(t) { t -= solgun; return t < 0 ? 0 : t; }
// Kubbe: r yarıçap, z taban, h yükseklik; gölgeli yanı ufka koşut çizgilerle taranır.
function kubbe(r, z, h, t) {
  const st = inceAdim(r), rp = mf(r, os) >> 16, e = mf(r, yas);
  np = 0;
  halka(r, z, h, 0, 12, st);
  if (mf(e, os) >> 16 > 0) halka(r, z, e, 12 + st, 23, st);
  if (rp < 2) { cokgen(np, 7, 1); return; }
  cokgen(np, 0, hale);
  if (rp < 3) return;
  const y = sag ? r : -r, g = mf(r, gx);
  hilal(y, g, r, z, h, st, ton(t));
  if (rp > 7) hilal(y, g + ((y - g) >> 1), r, z, h, st, ton(t + 2));
}
function hilal(y, g, r, z, h, st, t) {
  np = 0;
  for (let k = 6; k >= 0; k -= st) p2(mf(CK[k], y), z + mf(SK[k], h));
  for (let k = 0; k < 6; k += st) p2(mf(CK[k], g), z + mf(SK[k], h));
  cokgen(np, yonY * 8 + t, 2);
}
// Koni/silindir dilimi: (r0,z0) tabanından (r1,z1) üstüne
function dilim(r0, z0, r1, z1, t) {
  const rp = mf(r0 > r1 ? r0 : r1, os) >> 16, e = mf(r0, yas), st = inceAdim(r0);
  np = 0;
  p2(-r1, z1); p2(r1, z1);
  if (rp > 1 && mf(e, os) >> 16 > 0) for (let k = 24; k >= 12; k -= st) p2(mf(CK[k], r0), z0 + mf(SK[k], e));
  else { p2(r0, z0); p2(-r0, z0); }
  if (rp < 1) { cokgen(np, 7, 1); return; }
  cokgen(np, t === 7 ? 7 : 0, hale);
  if (rp < 2 || t === 0 || t === 7) return;
  serit(gx, r0, z0, r1, z1, ton(t));
  if (rp > 5) serit(sag ? 50000 : -50000, r0, z0, r1, z1, ton(t + 1));
}
function serit(g, r0, z0, r1, z1, t) {
  const y = sag ? 65536 : -65536;
  np = 0;
  p2(mf(g, r1), z1); p2(mf(y, r1), z1); p2(mf(y, r0), z0); p2(mf(g, r0), z0);
  cokgen(np, ((yonY + 8) & 15) * 8 + t, 2);
}
function cubuk(z0, z1, k) {                              // k nokta kalınlığında düşey çizgi
  const xa = ox + ((mf(z0, ux) + 32768) >> 16), ya = oy + ((mf(z0, uy) + 32768) >> 16);
  const xb = ox + ((mf(z1, ux) + 32768) >> 16), yb = oy + ((mf(z1, uy) + 32768) >> 16);
  np = 0; k--;
  PX[0] = xb; PY[0] = yb; PX[1] = xb + k; PY[1] = yb; PX[2] = xa + k; PY[2] = ya; PX[3] = xa; PY[3] = ya;
  cokgen(4, 7, hale ? 3 : 1);
}
const abide = 163840;                                    // anıtların büyütmesi: 2,5 (16.16)
function minare(h, serefe) {
  const r = k8(abide, 460), w = mf(r, os) >> 15, kul = k8(h, 205);
  let z = 0, i, rr = r;
  if (w < 3) {
    i = w < 2 ? 1 : 2;
    cubuk(0, kul, i); cubuk(kul, h, 1);
    if (mf(h, os) >> 16 > 13) for (; serefe; serefe--) {
      z = k8(h, 212 - serefe * 33);
      const x = ox + ((mf(z, ux) + 32768) >> 16), y = oy + ((mf(z, uy) + 32768) >> 16);
      yatay(y, x - 1, x + i, -1);
    }
    return;
  }
  dilim(k8(r, 390), 0, k8(r, 320), k8(h, 56), 3);
  z = k8(h, 56);
  for (; serefe; serefe--) {
    const s = k8(h, 212 - serefe * 33), g = k8(rr, 440);
    dilim(rr, z, rr, s, 3);
    dilim(rr, s - k8(h, 5), g, s, 4);
    dilim(g, s, g, s + k8(h, 5), 1);
    z = s + k8(h, 5); rr = k8(rr, 226);
  }
  dilim(rr, z, rr, kul, 3);
  dilim(k8(rr, 330), kul, 0, k8(h, 247), 5);
  cubuk(k8(h, 246), h, 1);
}

// Duvar yüzünün tonu: normali (açı) ile güneş arasındaki açıdan
function duvarTon(a) {
  a = (a - GUN) & 65535;
  if (a > 32768) a = 65536 - a;
  return a < 11000 ? 0 : a < 17000 ? 1 : a < 25000 ? 3 : 4;
}
const KX = new Int32Array(4), KYY = new Int32Array(4);
// 3B kutu: merkez (x,y), taban z, yarı boy a (eksen boyunca) ve b (enine), h yükseklik, yön
function kutu(x, y, z, a, b, h, yon, ust, pen) {
  const s = sn(yon), c = ks(yon), sa = mf(s, a), ca = mf(c, a), sb = mf(s, b), cb = mf(c, b);
  KX[0] = x + sa + cb; KYY[0] = y + ca - sb; KX[1] = x + sa - cb; KYY[1] = y + ca + sb;
  KX[2] = x - sa - cb; KYY[2] = y - ca + sb; KX[3] = x - sa + cb; KYY[3] = y - ca - sb;
  if (ust >= 0 && S.z > z + h) { for (let i = 0; i < 4; i++) kose(KX[i], KYY[i], z + h); yuz(ust, 0, 0); }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) & 3, t = ton(duvarTon(yon + 16384 * (4 - i)));
    kose(KX[i], KYY[i], z); kose(KX[j], KYY[j], z); kose(KX[j], KYY[j], z + h); kose(KX[i], KYY[i], z + h);
    if (yuz((t > 2 ? (yonY + 5) & 15 : (yonY + 8) & 15) * 8 + t, hale, 1) && pen) pencere(i, j, z, h, pen, i & 1 ? a : b);
  }
}
function pencere(i, j, z, h, sira, boy) {                // yüz boyunca pencere sıraları
  donus(KX[i], KYY[i], z);
  if (VZ < 30 << 16) return;
  izdus();
  const hp = mf(h, OL) >> 16;
  if (hp < 9) return;
  let n = bol(boy, 7 * abide >> 1), dx, dy, r, k, y;
  if (n < 2) n = 2;
  dx = bol(KX[j] - KX[i], n * 2); dy = bol(KYY[j] - KYY[i], n * 2);
  for (r = 0; r < sira; r++) for (k = 1; k < n * 2; k += 2) {
    donus(KX[i] + Math.imul(dx, k), KYY[i] + Math.imul(dy, k), z + k8(h, 64 + r * bol(150, sira))); izdus();
    for (y = 0; y <= hp >> 4; y++) yatay(SY - y, SX, SX + (hp > 34 ? 1 : 0), -1);
  }
}

// ================================================================ ev
// Çerçeve kurulmuşken bir ev çizer. be: görüşe göre yön, b: biçim bitleri
let evS = 0, evK = 0;
function p3(u, v, b) { p2(mf(u, evS) + mf(v, evK), b + mf(mf(u, evK) - mf(v, evS), yas)); }
function evTon(a) {                                      // evlerde ışık hep görüşün sağ arkasındandır
  a = (a - 25000) & 65535;
  if (a > 32768) a = 65536 - a;
  return a < 13000 ? 0 : a < 19000 ? 2 : 4;
}
function ev(be, b) {
  const w = (9 + (b & 3)) << 15, d = (13 + ((b >> 2) & 3)) << 15, h = (9 + ((b >> 4) & 3) * 3) << 15, c = h + (5 << 15), sc = 1 << 16;
  const r = d - k8(w, 200), W = w + sc, DD = d + sc, pk = mf(d, os) >> 15;
  evS = sn(be); evK = ks(be);
  for (let i = 0; i < 4; i++) {                          // duvarlar
    const s = i < 2 ? 1 : -1, t = evTon(be + i * 16384);
    np = 0;
    if (i & 1) { p3(-d * s, w * s, h); p3(d * s, w * s, h); p3(d * s, w * s, -sc * 2); p3(-d * s, w * s, -sc * 2); }
    else { p3(d * s, w * s, h); p3(d * s, -w * s, h); p3(d * s, -w * s, -sc * 2); p3(d * s, w * s, -sc * 2); }
    if (onden(4)) {
      cokgen(4, (t > 2 ? 4 : 8) * 8 + t, 0);
      if (pk > 9) {                                      // pencereler
        const n = pk > 20 ? 3 : 2, xa = PX[3], ya = PY[3], xb = PX[2], yb = PY[2], hp = ya - PY[0];
        for (let k = 1; k < n * 2; k += 2) for (let q = 0; q < 2; q++) {
          const x = xa + bol((xb - xa) * k, n * 2), y = ya + bol((yb - ya) * k, n * 2) - ((hp * (q ? 180 : 90)) >> 8);
          for (let e = 0; e <= hp >> 4; e++) yatay(y - e, x - (pk > 24 ? 1 : 0), x + (pk > 24 ? 1 : 0), -1);
        }
      }
    }
  }
  for (let i = 0; i < 4; i++) {                          // kırma çatı
    const s = i < 2 ? 1 : -1, t = evTon(be + i * 16384) > 2 ? 5 : 3;
    np = 0;
    if (i & 1) { p3(-r * s, 0, c); p3(r * s, 0, c); p3(DD * s, W * s, h); p3(-DD * s, W * s, h); }
    else { p3(r * s, 0, c); p3(DD * s, -W * s, h); p3(DD * s, W * s, h); }
    if (onden(np)) cokgen(np, (i & 1 ? 0 : 6) * 8 + t, 0);
  }
}
function servi(b) {
  const h = (18 + (b & 15)) << 16, w = k8(h, 34), k = mf(w, os) >> 16;
  if (k < 1) { cubuk(0, h, (mf(h, os) >> 16) > 7 ? 2 : 1); return; }
  np = 0;
  p2(0, h); p2(w >> 1, k8(h, 205)); p2(k8(w, 235), k8(h, 128)); p2(w, k8(h, 72)); p2(k8(w, 190), k8(h, 20)); p2(w >> 2, 0);
  p2(-w >> 2, 0); p2(-k8(w, 190), k8(h, 20)); p2(-w, k8(h, 72)); p2(-k8(w, 235), k8(h, 128)); p2(-w >> 1, k8(h, 205));
  cokgen(np, 9 * 8 + (k > 3 ? 5 : 6), 0);
}
function agac(b) {
  const r = (8 + (b & 7)) << 16, k = mf(r, os) >> 16, n = k < 4 ? 3 : 2;
  np = 0;
  for (let i = 0; i < 24; i += n) { const q = k8(r, 215 + ((b >> (i & 15)) & 3) * 18); p2(mf(CK[i], q), r + mf(SK[i], k8(q, 215))); }
  cokgen(np, 14 * 8 + 3, 0);
  if (k > 4) hilal(sag ? r : -r, 0, r, r, r, 2, 4);
}

// ================================================================ damgalar
// Küçük evler, serviler ve ağaçlar bir kez çizilip saklanır; sonra satır başına ~10 işlemle basılır.
const DS = 64, DB = 32;                                  // damga: 32 satır x (maske, mürekkep)
const DAMGA = 1024, DMG = new Int32Array(DAMGA * DS), DMX = new Int32Array(DAMGA), DMH = new Int32Array(DAMGA);
function yakala(n) {                                     // ekranın sol üst 32x32'sinden damga al
  let sol = 0, y, m = 0;
  for (y = 0; y < DB; y++) m |= DMG[n * DS + y * 2];
  while (sol < 31 && !((m >> sol) & 1)) sol++;
  let h = DB;
  for (y = 0; y < DB && !DMG[n * DS + y * 2]; y++) h--;
  for (y = 0; y < DB * 2; y++) DMG[n * DS + y] >>>= sol;
  DMX[n] = 16 - sol; DMH[n] = h;
}
function damgaCiz(n, tur, a, b, s, e) {                  // iki zemine çiz: değişmeyen nokta nesnenindir
  for (let g = 0; g < 2; g++) {
    for (let y = 0; y < DB; y++) E[y * SATIR] = -g;
    cerceve(16, 28, s, e);
    if (tur === 0) ev(a, b); else if (tur === 1) servi(b); else agac(b);
    for (let y = 0; y < DB; y++) {
      const o = n * DS + y * 2, w = E[y * SATIR];
      if (g) DMG[o] = ~(DMG[o + 1] ^ w); else DMG[o + 1] = w;
    }
  }
  yakala(n);
}
export function damga(n, x, y) {
  let h = DMH[n], o = n * DS + (DB - h) * 2;
  x -= DMX[n]; y -= h - 4;
  const w = x >> 5, b = x & 31;
  if (w < -1 || w >= SATIR || y >= BOY) return;
  if (y < 0) { o -= y * 2; h += y; y = 0; }
  if (y + h > BOY) h = BOY - y;
  let e = y * SATIR + w;
  for (; h > 0; h--) {
    const m = DMG[o], p = DMG[o + 1];
    if (w >= 0) E[e] = (E[e] & ~(m << b)) | (p << b);
    if (b && w < 11) { const q = m >>> (32 - b); if (q) E[e + 1] = (E[e + 1] & ~q) | (p >>> (32 - b)); }
    e += SATIR; o += 2;
  }
}
