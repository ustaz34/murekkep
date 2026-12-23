// Hezarfen motoru (ilk örnek): 1632 İstanbul'unu 360 x 512 noktalık, 1 bitlik ekrana "oyma
// baskı" gibi çizer. Kurallar Mürekkep makinesininkiyle aynıdır: yalnız 32 bit işaretli tam
// sayı; kesirler 16.16; mf(x,y) = (x*y)>>16 tek 64 bitlik işlemdir. Kayan nokta yoktur.
// Dosya, Kalem'e satır satır çevrilebilsin diye bilerek sade yazılmıştır.
import { ALFABE, SUTUN, DIZEK, HARITA, YAPILAR, CAMILER, KULELER, GEMILER, SURLAR, SEMTLER, UFUK } from './dunya.mjs';

export const EN = 360, BOY = 512, SATIR = 12;
export const E = new Int32Array(SATIR * BOY);            // ekran: 1 = mürekkep, düşük bit solda

// ================================================================ sayılar
export function mf(x, y) { return (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0; }
export function bol(a, b) { return (a / b) | 0; }
function k8(x, n) { return mf(x, n << 8); }              // x'in n/256'sı
function mutlak(a) { return a < 0 ? -a : a; }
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

// ================================================================ tarama (oyma çizgi) tabloları
// 16 yön x 8 ton x 64 evre; her öge 32 noktalık bir sözcük. des = yön * 8 + ton.
// Ton 0 kâğıt, 7 mürekkep; aradakiler aralığı ve kalınlığı değişen koşut çizgiler.
const T = new Int32Array(8192), TA = new Int32Array(128), TB = new Int32Array(128);
const ARALIK = [8, 8, 6, 4, 3, 4, 3, 8], KALIN = [0, 1, 1, 1, 1, 2, 2, 8];
function tablolar() {
  for (let d = 0; d < 16; d++) {
    let nx = sn(d << 11), ny = ks(d << 11), b = mutlak(nx) > mutlak(ny) ? mutlak(nx) : mutlak(ny);
    nx = bol(nx << 8, b >> 8); ny = bol(ny << 8, b >> 8);
    for (let t = 0; t < 8; t++) {
      const a = ARALIK[t], k = KALIN[t] << 16, o = d * 8 + t, s = bol(nx, a);
      TA[o] = bol(nx << 5, a); TB[o] = bol(ny, a);
      for (let f = 0; f < 64; f++) {
        let w = 0, g = (f << 10) + bol(32768, a);
        for (let i = 0; i < 32; i++, g += s) if (Math.imul(g & 65535, a) < k) w |= 1 << i;
        T[(o << 6) + f] = w;
      }
    }
  }
}

// ================================================================ yatay koşular
function yaz(y, a, b, p) {                               // [a,b] aralığına p desenindeki mürekkebi ekle
  if (a < 0) a = 0;
  if (b >= EN) b = EN - 1;
  if (a > b || y < 0 || y >= BOY) return;
  let i = y * SATIR + (a >> 5);
  const j = y * SATIR + (b >> 5), m = p & (-1 << a), n = -1 >>> ~b;
  if (i === j) { E[i] |= m & n; return; }
  E[i] |= m;
  for (i++; i < j; i++) E[i] |= p;
  E[j] |= p & n;
}
function sil(y, a, b) {                                  // [a,b] aralığını kâğıt yap
  if (a < 0) a = 0;
  if (b >= EN) b = EN - 1;
  if (a > b || y < 0 || y >= BOY) return;
  let i = y * SATIR + (a >> 5);
  const j = y * SATIR + (b >> 5), m = -1 << a, n = -1 >>> ~b;
  if (i === j) { E[i] &= ~(m & n); return; }
  E[i] &= ~m;
  for (i++; i < j; i++) E[i] = 0;
  E[j] &= ~n;
}
export function cizgi(xa, ya, xb, yb, kes) {             // kes: 32 bitlik kesik çizgi deseni
  let t, m, x, q;
  if (ya > yb) { t = xa; xa = xb; xb = t; t = ya; ya = yb; yb = t; }
  const dx = xb - xa, dy = yb - ya;
  if (yb < 0 || ya >= BOY || dy > 4000 || mutlak(dx) > 4000) return;
  if (dy === 0) { yaz(ya, dx < 0 ? xb : xa, dx < 0 ? xa : xb, kes); return; }
  m = bol(dx << 16, dy);
  if (mutlak(dx) <= dy) {                                // dik: satır başına bir nokta
    x = (xa << 16) + 32768;
    if (ya < 0) { x -= Math.imul(m, ya); ya = 0; }
    if (yb >= BOY) yb = BOY - 1;
    for (t = ya * SATIR; ya <= yb; ya++) {
      q = x >> 16;
      if (q >= 0 && q < EN && (kes >> ya) & 1) E[t + (q >> 5)] |= 1 << q;
      x += m; t += SATIR;
    }
    return;
  }
  x = (xa << 16) + 32768 + (m >> 1);                     // yatık: satır başına bir koşu
  for (; ya < yb; ya++) {
    q = x >> 16;
    if (m > 0) yaz(ya, xa, q - 1, kes); else yaz(ya, q + 1, xa, kes);
    xa = q; x += m;
  }
  if (m > 0) yaz(ya, xa, xb, kes); else yaz(ya, xb, xa, kes);
}

// ================================================================ çokgen
// y-tekdüze çokgen iki zincire ayrılır; her zincir satır başına kenarın kapladığı [lo,hi]
// aralığını K'ye yazar. Dış çizgi bu aralıktır; ayrıca çizgi çizmek gerekmez.
const PX = new Int32Array(64), PY = new Int32Array(64), K = new Int32Array(4 * BOY);
let np = 0;
function kenar(t, xa, ya, xb, yb, ilk) {
  let lo, hi, i, q;
  if (yb < 0 || ya >= BOY) return;
  if (ya === yb) {
    i = ya * 4 + t; lo = xa; hi = xb;
    if (xa > xb) { lo = xb; hi = xa; }
    if (!ilk) { if (K[i] < lo) lo = K[i]; if (K[i + 1] > hi) hi = K[i + 1]; }
    K[i] = lo; K[i + 1] = hi;
    return;
  }
  const m = bol((xb - xa) << 16, yb - ya);
  let e = (xa << 16) + 32768 + (m >> 1);
  if (ya < 0) { e -= Math.imul(m, ya); xa = (e - m) >> 16; ya = 0; ilk = 1; }
  i = ya * 4 + t;
  const i0 = i, son = (yb < BOY ? yb : BOY) * 4 + t;
  lo = K[i]; hi = K[i + 1];
  if (m >= 0) while (i < son) { q = e >> 16; K[i] = xa; K[i + 1] = q > xa ? q - 1 : xa; xa = q; e += m; i += 4; }
  else while (i < son) { q = e >> 16; K[i + 1] = xa; K[i] = q < xa ? q + 1 : xa; xa = q; e += m; i += 4; }
  if (yb < BOY) { if (xa < xb) { K[i] = xa; K[i + 1] = xb; } else { K[i] = xb; K[i + 1] = xa; } }
  if (!ilk) { if (lo < K[i0]) K[i0] = lo; if (hi > K[i0 + 1]) K[i0 + 1] = hi; }
}
// kip: 0 dış çizgili, 1 çizgisiz, 2 saydam (yalnız mürekkep ekler), 3 dış çizgili + beyaz hale,
// 4 yalnız iç (dış çizgiye dokunmaz: üst üste binen yumakların ortak dış çizgisi böyle kalır)
function cokgen(n, des, kip) {
  let u = 0, x = PX[0], y = PY[0], alt = y, ust = y, sol = x, sg = x, i, j;
  for (i = 1; i < n; i++) {
    x = PX[i]; y = PY[i];
    if (y < ust) { ust = y; u = i; }
    if (y > alt) alt = y;
    if (x < sol) sol = x;
    if (x > sg) sg = x;
  }
  if (alt < 0 || ust >= BOY || sg < 0 || sol >= EN) return;
  const tas = sol < 0 || sg >= EN;                       // yana taşıyorsa satır satır kırp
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
  y = ust < 0 ? 0 : ust;
  const son = alt < BOY ? alt : BOY - 1;
  i = ((y + son) >> 1) * 4;
  let l = 0, r = 2;
  if (K[i] + K[i + 1] > K[i + 2] + K[i + 3]) { l = 2; r = 0; }
  const tn = des & 7, tt = des << 6, A = TA[des], B = TB[des], cz = kip === 0 || kip >= 3;
  let f = Math.imul(B, y), p = tn ? -1 : 0, k = y * 4, s = y * SATIR;
  if (kip === 3) sil(ust - 1, K[k + l], K[k + r + 1]);
  for (; y <= son; y++) {
    let a = K[k + l], d = K[k + r + 1], b = a, c = d;
    if (cz) { b = K[k + l + 1] + 1; c = K[k + r] - 1; if (y === ust || y === alt) c = -1; }
    if (tas) { if (a < 0) a = 0; if (b < 0) b = 0; if (c >= EN) c = EN - 1; if (d >= EN) d = EN - 1; }
    if (a <= d) {
      const w = a >> 5, v = d >> 5;
      if (w === v) {                                     // tek sözcük: içi, çizgisi ve halesi bir yazmada
        let m = (-1 << a) & (-1 >>> ~d), q = m;
        if (cz) q = b <= c ? (-1 << b) & (-1 >>> ~c) : 0;
        if (tn > 0 && tn < 7) p = T[tt + (((f + Math.imul(A, w)) >> 10) & 63)];
        i = s + w;
        if (kip === 2) E[i] |= p & m;
        else {
          if (kip === 4) m = q;
          q = (p & q) | (m & ~q);
          if (kip === 3) m |= (m << 1) | (m >>> 1);
          E[i] = (E[i] & ~m) | q;
        }
      } else {
        if (kip === 3) sil(y, a - 1, d + 1);
        if (b <= c) {
          let m = -1 << b, g = (f + Math.imul(A, b >> 5)) | 0;
          j = s + (c >> 5);
          for (i = s + (b >> 5); i <= j; i++) {
            if (i === j) m &= -1 >>> ~c;
            if (tn > 0 && tn < 7) p = T[tt + ((g >> 10) & 63)];
            if (kip === 2) E[i] |= p & m; else E[i] = (E[i] & ~m) | (p & m);
            m = -1; g += A;
          }
          if (cz && kip !== 4) { yaz(y, a, b - 1, -1); yaz(y, c + 1, d, -1); }
        } else if (kip !== 4) yaz(y, a, d, -1);
      }
    }
    f += B; k += 4; s += SATIR;
  }
}
function elips(x, y, a, b, des, kip) {
  for (let i = 0; i < 24; i++) { PX[i] = x + ((CK[i] * a + 32768) >> 16); PY[i] = y - ((SK[i] * b + 32768) >> 16); }
  cokgen(24, des, kip);
}
function daire(x, y, r, des, kip) { elips(x, y, r, r, des, kip); }
function onden(n) {                                      // ekrandaki dönüş yönü: önü dönük mü?
  let a = 0;
  const x = PX[0], y = PY[0];
  for (let i = 1; i < n - 1; i++) a = (a + Math.imul(PX[i] - x, PY[i + 1] - y) - Math.imul(PX[i + 1] - x, PY[i] - y)) | 0;
  return a > 0;
}

// ================================================================ kamera
// M: dünya -> kamera (X sağ, Y yukarı, Z ileri). Eğim, gerçek dönme değil mercek kaydırmasıdır;
// oymacıların yaptığı gibi düşeyler hep koşut kalır.
export const S = { x: 0, y: 0, z: 0, yon: 0, egim: 0, yat: 0, odak: 400, cy: 220, zaman: 0 };
const M = new Int32Array(9), YAKIN = 3 << 16;
let VX = 0, VY = 0, VZ = 0, SX = 0, SY = 0, OL = 0;      // son dönüşüm / izdüşüm
let sY = 0, kY = 0, sR = 0, kR = 0, kX = 0;              // yön ve yatış sinüsleri; yarım görüş açısı
let ufkY = 0, ufkE = 0, yonY = 0;                        // ufuk satırı, eğimi; ufka koşut tarama yönü
function kamera() {
  sY = sn(S.yon); kY = ks(S.yon); sR = sn(S.yat); kR = ks(S.yat);
  const bx = -mf(S.egim, sY), by = -mf(S.egim, kY);
  M[0] = mf(kY, kR) - mf(bx, sR); M[1] = -mf(sY, kR) - mf(by, sR); M[2] = -sR;
  M[3] = mf(bx, kR) + mf(kY, sR); M[4] = mf(by, kR) - mf(sY, sR); M[5] = kR;
  M[6] = sY; M[7] = kY;
  kX = bol(192 << 16, S.odak);
  ufkE = -bol(sR << 8, kR >> 8);
  ufkY = S.cy + bol(Math.imul(S.egim >> 4, S.odak), kR >> 4);
  yonY = ((1024 - S.yat) >> 11) & 15;
}
function donus(x, y, z) {
  x -= S.x; y -= S.y; z -= S.z;
  VX = mf(x, M[0]) + mf(y, M[1]) + mf(z, M[2]);
  VY = mf(x, M[3]) + mf(y, M[4]) + mf(z, M[5]);
  VZ = mf(x, M[6]) + mf(y, M[7]);
}
function izdus() {
  OL = bol(S.odak << 22, VZ >> 10);                      // nokta / metre (16.16)
  SX = 180 + ((mf(VX, OL) + 32768) >> 16);
  SY = S.cy - ((mf(VY, OL) + 32768) >> 16);
}
function gorunur() { return VZ > YAKIN * 4 && mutlak(VX) >> 2 < VZ && mutlak(VY) >> 2 < VZ; }

// ---------------------------------------------------------------- kırpmalı 3B yüz
const C = new Int32Array(96), D = new Int32Array(96);
let nk = 0;
function kosek(x, y, z) { C[nk] = x; C[nk + 1] = y; C[nk + 2] = z; nk += 3; }
function kose(x, y, z) { donus(x, y, z); kosek(VX, VY, VZ); }
function duzlem(p, i) {
  if (p === 0) return C[i + 2] - YAKIN;
  const v = C[i + (p > 2 ? 1 : 0)] >> 3;
  return p & 1 ? C[i + 2] - v : C[i + 2] + v;
}
function yuz(des, kip, arka) {                           // arka=1: arkası dönükse çizme
  let n = nk, kes = 0, i, m, q = 0;
  nk = 0;
  for (i = 0; i < n; i += 3) {
    m = C[i + 2];
    if (m < YAKIN || mutlak(C[i]) >> 3 > m || mutlak(C[i + 1]) >> 3 > m) kes = 1;
  }
  if (kes) for (let p = 0; p < 5; p++) {                 // Sutherland–Hodgman
    let j = n - 3, dj = duzlem(p, j);
    m = 0;
    for (i = 0; i < n; i += 3) {
      const di = duzlem(p, i);
      if ((di ^ dj) < 0) {
        const t = bol((dj >> 12) << 14, (dj - di) >> 12) << 2;
        for (let k = 0; k < 3; k++) D[m++] = C[j + k] + mf(C[i + k] - C[j + k], t);
      }
      if (di >= 0) for (let k = 0; k < 3; k++) D[m++] = C[i + k];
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

// ================================================================ nesne çerçevesi
// Bir nesne, taban noktasının ekrandaki yeri ve metre başına nokta sayısıyla çizilir:
// (a: sağa, b: yukarı) -> ekran. Dönel gövdeler (kubbe, minare, kule) böyle 2B çizilir.
let ox = 0, oy = 0, os = 0, rx = 0, ry = 0, ux = 0, uy = 0, yas = 0; // yas: yere bakış eğimi
export const GUN = 42780;                                // güneş: 235° (güneybatı), ikindi
let gx = 0, sag = 1, gunX = -9999, hale = 0;             // gölge sınırı, gölge sağda mı
function cerceve(x, y, s, e) {
  ox = x; oy = y; os = s; yas = e;
  rx = mf(s, kR); ry = -mf(s, sR); ux = ry; uy = -rx;
}
function yer(x, y, z) {                                  // taban noktasını kur; çok yakınsa 0
  donus(x, y, z);
  if (VZ < 8 << 16) return 0;
  izdus();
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
function boy(m) { return mf(m, os) >> 16; }              // metre -> nokta
const CK = new Int32Array(25), SK = new Int32Array(25);  // 24'te bir turluk kosinüs, sinüs
function halka(r, z, h, a, b, st) { for (; a <= b; a += st) p2(mf(CK[a], r), z + mf(SK[a], h)); }
function kubbe(r, z, h, t) {                             // r yarıçap, z taban, h yükseklik
  const rp = boy(r), st = rp < 3 ? 3 : rp < 8 ? 2 : 1, e = mf(r, yas);
  np = 0;
  halka(r, z, h, 0, 12, st);
  if (rp < 2) { cokgen(np, 7, 1); return; }
  if (boy(e) > 0) halka(r, z, e, 12 + st, 23, st);
  cokgen(np, 0, hale);
  if (rp < 3) return;
  const y = sag ? r : -r, g = mf(r, gx);
  hilal(y, g, z, h, st, t);
  if (rp > 7) hilal(y, g + ((y - g) >> 1), z, h, st, t + 2);
}
function hilal(y, g, z, h, st, t) {                      // gölge hilali, ufka koşut çizgilerle
  np = 0;
  for (let k = 6; k >= 0; k -= st) p2(mf(CK[k], y), z + mf(SK[k], h));
  for (let k = 0; k < 6; k += st) p2(mf(CK[k], g), z + mf(SK[k], h));
  cokgen(np, yonY * 8 + t, 2);
}
function dilim(r0, z0, r1, z1, t) {                      // koni/silindir dilimi: (r0,z0) tabanı, (r1,z1) üstü
  const rp = boy(r0 > r1 ? r0 : r1), e = mf(r0, yas), st = rp < 8 ? 3 : rp < 20 ? 2 : 1;
  np = 0;
  p2(-r1, z1); p2(r1, z1);
  if (rp > 2 && boy(e) > 0) for (let k = 24; k >= 12; k -= st) p2(mf(CK[k], r0), z0 + mf(SK[k], e));
  else { p2(r0, z0); p2(-r0, z0); }
  if (rp < 1) { cokgen(np, 7, 1); return; }
  cokgen(np, t === 7 ? 7 : 0, hale);
  if (rp < 2 || t === 0 || t === 7) return;
  serit(gx, r0, z0, r1, z1, t);
  if (rp > 5) serit(sag ? 50000 : -50000, r0, z0, r1, z1, t + 1);
}
function serit(g, r0, z0, r1, z1, t) {                   // gövdenin gölgeli yanı: g'den kenara
  const y = sag ? 65536 : -65536, e = yas > 0 ? mf(r0, yas) : 0;
  np = 0;
  p2(mf(g, r1), z1); p2(mf(y, r1), z1); p2(mf(y, r0), z0);
  if (boy(e) > 1) p2(mf((g + y) >> 1, r0), z0 - k8(e, 200));
  p2(mf(g, r0), z0 - k8(e, mutlak(g) > 45000 ? 150 : 236));
  cokgen(np, ((yonY + 8) & 15) * 8 + t, 2);
}
function cubuk(z0, z1, k) {                              // k nokta kalınlığında düşey çizgi
  np = 0;
  p2(0, z1); p2(0, z0);
  for (let i = 0; i < k; i++) cizgi(PX[0] + i, PY[0], PX[1] + i, PY[1], -1);
}
const abide = 209715;                                    // anıtların büyütmesi: 3,2 (16.16)
function minare(h, serefe) {
  const r = k8(abide, 460), w = boy(r * 2), kul = k8(h, 205);
  let z, i, rr = r;
  if (w < 3) {
    i = w < 2 ? 1 : 2;
    if (hale) { np = 0; p2(0, h); p2(0, 0); PX[2] = PX[1] + i; PY[2] = PY[1]; PX[3] = PX[0] + i; PY[3] = PY[0]; PX[0]--; PX[1]--; cokgen(4, 0, 1); }
    cubuk(0, kul, i); cubuk(kul, h, 1);
    if (boy(h) > 13) for (; serefe; serefe--) { np = 0; p2(0, k8(h, 212 - serefe * 33)); yaz(PY[0], PX[0] - 1, PX[0] + i, -1); }
    return;
  }
  z = k8(h, 56);
  dilim(k8(r, 390), 0, k8(r, 320), z, 3);
  for (; serefe; serefe--) {
    const s = k8(h, 212 - serefe * 33), g = k8(rr, 440);
    dilim(rr, z, rr, s, 3);
    dilim(rr, s - k8(h, 5), g, s, 4);
    z = s + k8(h, 5);
    dilim(g, s, g, z, 1);
    rr = k8(rr, 226);
  }
  dilim(rr, z, rr, kul, 3);
  dilim(k8(rr, 330), kul, 0, k8(h, 247), 5);
  cubuk(k8(h, 246), h, 1);
}

// ---------------------------------------------------------------- kutu gövdeler
function duvarTon(a) {                                   // duvarın tonu: normali ile güneş arasındaki açıdan
  a = (a - GUN) & 65535;
  if (a > 32768) a = 65536 - a;
  return a < 11000 ? 0 : a < 17000 ? 1 : a < 25000 ? 3 : 4;
}
const KA = new Int32Array(4), KB = new Int32Array(4);
// merkez (x,y), taban z, yarı boy a (eksen boyunca) ve b (enine), h yükseklik; ust: üst yüz çizilsin
// mi; pen: pencere sırası sayısı
function kutu(x, y, z, a, b, h, yon, ust, pen) {
  const s = sn(yon), c = ks(yon), sa = mf(s, a), ca = mf(c, a), sb = mf(s, b), cb = mf(c, b);
  KA[0] = x + sa + cb; KB[0] = y + ca - sb; KA[1] = x + sa - cb; KB[1] = y + ca + sb;
  KA[2] = x - sa - cb; KB[2] = y - ca + sb; KA[3] = x - sa + cb; KB[3] = y - ca - sb;
  if (ust && S.z > z + h) { for (let i = 0; i < 4; i++) kose(KA[i], KB[i], z + h); yuz(0, 0, 0); }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) & 3, t = duvarTon(yon - i * 16384);
    kose(KA[i], KB[i], z + h); kose(KA[j], KB[j], z + h); kose(KA[j], KB[j], z); kose(KA[i], KB[i], z);
    if (yuz(((yonY + (t > 2 ? 5 : 8)) & 15) * 8 + t, hale, 1) && pen) pencere(i, j, z, h, pen, i & 1 ? a : b);
  }
}
function pencere(i, j, z, h, sira, en) {                 // yüz boyunca pencere sıraları
  donus(KA[i], KB[i], z);
  if (VZ < 30 << 16) return;
  izdus();
  const hp = mf(h, OL) >> 16;
  if (hp < 9) return;
  let n = bol(en, 7 * abide >> 1);
  if (n < 2) n = 2;
  const dx = bol(KA[j] - KA[i], n * 2), dy = bol(KB[j] - KB[i], n * 2);
  for (let r = 0; r < sira; r++) for (let k = 1; k < n * 2; k += 2) {
    donus(KA[i] + Math.imul(dx, k), KB[i] + Math.imul(dy, k), z + k8(h, 64 + r * bol(150, sira))); izdus();
    for (let y = 0; y <= hp >> 4; y++) yaz(SY - y, SX, SX + (hp > 34 ? 1 : 0), -1);
  }
}

// ================================================================ ev, servi, ağaç
let evS = 0, evK = 0;
function p3(u, v, b) { p2(mf(u, evS) + mf(v, evK), b + mf(mf(u, evK) - mf(v, evS), yas)); }
function golge(u, v, s) { p2(mf(u, evS) + mf(v, evK) - s, mf(mf(u, evK) - mf(v, evS) + (s >> 1), yas)); }
function evTon(a) {                                      // evlerde ışık hep görüşün sağ arkasındandır
  a = (a - 25000) & 65535;
  if (a > 32768) a = 65536 - a;
  return a < 13000 ? 0 : a < 19000 ? 2 : 4;
}
function ev(be, b) {                                     // be: görüşe göre yön, b: biçim bitleri
  const w = (9 + (b & 3)) << 15, d = (13 + ((b >> 2) & 3)) << 15, h = (9 + ((b >> 4) & 3) * 3) << 15, c = h + (5 << 15), m = 65536;
  const r = d - k8(w, 200), W = w + m, L = d + m, pk = boy(d * 2);
  evS = sn(be); evK = ks(be);
  for (let i = 0; i < 4; i++) if (evTon(be + i * 16384) > 2) { // yere düşen gölge: sola ve arkaya
    const e = i < 2 ? 1 : -1, u1 = i & 1 ? -d * e : d * e, v1 = w * e, v2 = i & 1 ? v1 : -v1;
    np = 0;
    golge(u1, v1, 0); golge(d * e, v2, 0); golge(d * e, v2, c); golge(u1, v1, c);
    cokgen(4, 3, 2);
  }
  for (let i = 0; i < 4; i++) {                          // duvarlar
    const s = i < 2 ? 1 : -1, t = evTon(be + i * 16384), u1 = i & 1 ? -d * s : d * s, v1 = w * s, v2 = i & 1 ? v1 : -v1;
    np = 0;
    p3(u1, v1, h); p3(d * s, v2, h); p3(d * s, v2, -2 * m); p3(u1, v1, -2 * m);
    if (!onden(4)) continue;
    cokgen(4, (t > 2 ? 4 : 8) * 8 + t, pk > 9 ? 0 : 1);
    if (pk < 6 || t > 2 && pk < 10) continue;
    const n = pk > 20 ? 3 : 2, xa = PX[3], ya = PY[3], xb = PX[2], yb = PY[2], hp = ya - PY[0], g = pk > 24 ? 1 : 0;
    for (let k = 1; k < n * 2; k += 2) for (let q = pk > 9 ? 0 : 1; q < 2; q++) { // pencereler
      const x = xa + bol((xb - xa) * k, n * 2), y = ya + bol((yb - ya) * k, n * 2) - ((hp * (q ? 180 : 90)) >> 8);
      for (let e = 0; e <= hp >> 4; e++) yaz(y - e, x - g, x + g, -1);
    }
  }
  for (let i = 0; i < 4; i++) {                          // kırma çatı
    const s = i < 2 ? 1 : -1, g = evTon(be + i * 16384) > 2, t = pk < 10 ? (g ? 7 : 0) : g ? 5 : 3;
    np = 0;
    if (i & 1) { p3(-r * s, 0, c); p3(r * s, 0, c); p3(L * s, W * s, h); p3(-L * s, W * s, h); }
    else { p3(r * s, 0, c); p3(L * s, -W * s, h); p3(L * s, W * s, h); }
    if (onden(np)) cokgen(np, (i & 1 ? 0 : 6) * 8 + t, 0);
  }
}
const SERVI = '#s4n8`8M0.%#';                            // yarı profil: (genişlik, yükseklik) çiftleri
function servi(b) {
  const h = (18 + (b & 15)) << 16, w = k8(h, 34), k = boy(w);
  if (k < 1) { cubuk(0, h, boy(h) > 7 ? 2 : 1); return; }
  np = 0;
  for (let i = 0; i < 12; i += 2) p2(bol(w * rk(SERVI, i), 21), bol(h >> 2, 20) * rk(SERVI, i + 1));
  for (let i = 10; i > 0; i -= 2) p2(-bol(w * rk(SERVI, i), 21), bol(h >> 2, 20) * rk(SERVI, i + 1));
  cokgen(np, 64 + (k > 2 ? 6 : 7), 0);
}
function agac(b) {                                       // çınar: üç yumaklı taç, kısa gövde
  const r = (5 + (b & 3)) << 16, k = boy(r), q = r + (r >> 1);
  if (k < 2) { cubuk(0, r * 2, 2); return; }
  cubuk(0, r, k > 6 ? 2 : 1);
  for (let g = 0; g < 2; g++) for (let i = 0; i < 3; i++) {
    const u = i === 2 ? 0 : i ? q >> 1 : -q >> 1, v = i === 2 ? q + (r >> 2) : r + (r >> 3);
    np = 0;
    for (let a = 0; a < 24; a += k < 5 ? 3 : 2) p2(u + mf(CK[a], r), v + mf(SK[a], k8(r, 220)));
    cokgen(np, 0, g ? 4 : 0);
  }
  if (k < 4) return;
  np = 0;
  p2(q >> 2, k8(r, 60)); p2(q + (r >> 2), k8(r, 120)); p2(q + (r >> 2), k8(r, 300)); p2(k8(r, 90), k8(r, 440)); p2(k8(r, 160), k8(r, 240));
  cokgen(np, 5 * 8 + (k > 6 ? 4 : 3), 2);
}

// ================================================================ damgalar
// Küçük evler, serviler ve ağaçlar yukarıdaki işlevlerle bir kez çizilip saklanır; oyunda
// satır başına on küsur komutla basılır. Damga: 32 satır x (maske, mürekkep).
const DB = 32, DS = 64, DAMGA = 768, DMG = new Int32Array(DAMGA * DS);
const DMX = new Int32Array(DAMGA), DMH = new Int32Array(DAMGA), DMW = new Int32Array(DAMGA);
const EVB = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22]; // 15 m'lik evin nokta boyları
const EVI = new Int32Array(24), YASA = [2600, 11000, 24000], evk = 111411; // evlerin büyütmesi: 1,7
let dn = 0, dSer = 0, dAg = 0;
function damgaCiz(tur, a, b, s, e) {                     // iki zemine çiz: değişmeyen nokta nesnenindir
  const n = dn++ * DS;
  let y, m = 0, h = DB, sol = 0, g;
  for (g = 0; g < 2; g++) {
    for (y = 0; y < DB; y++) E[y * SATIR] = -g;
    cerceve(16, 28, s, e);
    if (tur === 0) ev(a, b); else if (tur === 1) servi(b); else agac(b);
    for (y = 0; y < DB; y++) if (g) m |= DMG[n + y * 2] = ~(DMG[n + y * 2 + 1] ^ E[y * SATIR]); else DMG[n + y * 2 + 1] = E[y * SATIR];
  }
  while (sol < 31 && !((m >> sol) & 1)) sol++;
  for (y = 0; y < DB && !DMG[n + y * 2]; y++) h--;
  for (y = 0; y < DS; y++) DMG[n + y] >>>= sol;
  m >>>= sol;
  for (g = 0; m; m >>>= 1) g++;
  DMX[dn - 1] = 16 - sol; DMH[dn - 1] = h; DMW[dn - 1] = 32 - g;
}
function damgalar() {
  let i, a, y;
  sag = 0; gx = -20000; kR = 65536; sR = 0; hale = 0; yonY = 0;
  for (i = 0; i < 14; i++) for (y = 0; y < 3; y++) for (a = 0; a < 16; a++) damgaCiz(0, a << 12, (a * 37 + i * 5) & 63, bol(EVB[i] << 16, 15), YASA[y]);
  for (a = i = 0; a < 24; a++) { if (i < 13 && EVB[i + 1] <= a) i++; EVI[a] = i; }
  dSer = dn;
  for (i = 0; i < 24; i++) damgaCiz(1, 0, i & 1 ? 9 : 2, bol((i + 3) << 16, 27), 6000);
  dAg = dn;
  for (i = 0; i < 20; i++) for (a = 0; a < 3; a++) damgaCiz(2, 0, a + 1, bol((i + 3) << 16, 26), 6000);
}
function damga(n, x, y) {
  let h = DMH[n], o = n * DS + (DB - h) * 2;
  x -= DMX[n]; y -= h - 4;
  const w = x >> 5, b = x & 31, t = 32 - b;
  if (w < -1 || w >= SATIR || y >= BOY) return;
  if (y < 0) { o -= y * 2; h += y; y = 0; }
  if (y + h > BOY) h = BOY - y;
  let e = y * SATIR + w;
  if (b <= DMW[n]) {                                     // tek sözcüğe sığıyor
    if (w >= 0) for (; h > 0; h--) { E[e] = (E[e] & ~(DMG[o] << b)) | (DMG[o + 1] << b); e += SATIR; o += 2; }
    return;
  }
  for (; h > 0; h--) {
    const m = DMG[o], p = DMG[o + 1];
    if (w >= 0) E[e] = (E[e] & ~(m << b)) | (p << b);
    if (w < SATIR - 1) E[e + 1] = (E[e + 1] & ~(m >>> t)) | (p >>> t);
    e += SATIR; o += 2;
  }
}

// ================================================================ dünya verisi
const NX = SUTUN.length + 1, NY = DIZEK.length + 1, HUCRE = NX * NY;
const GX = new Int32Array(NX), GY = new Int32Array(NY);  // ızgara çizgileri (m)
const GZ = new Int32Array(HUCRE), GS = new Int32Array(HUCRE), GF = new Int32Array(HUCRE); // yükseklik, su payı, kıyı işlevi
const CT = new Int32Array(HUCRE), CX = new Int32Array(HUCRE), CY = new Int32Array(HUCRE); // hücre tonu ve yokuş yönü
const DAG = 117965;                                      // arazi yükseklik abartısı: 1,8
// küçük nesneler (0 ev, 1 servi, 2 ağaç, 3 kayık, 4 ot) hücre içinde 5 x 5'lik sırayla durur
const NN = 13000, NXX = new Int32Array(NN), NYY = new Int32Array(NN), NZZ = new Int32Array(NN), NTT = new Int32Array(NN);
const HIL = new Int32Array(HUCRE * 5 + 1), ILK = new Int32Array(HUCRE);
// adlı yapılar: tür harfi, numara, yer, yön, çevresindeki boşluk
const YN = 96, YT = new Int32Array(YN), YNO = new Int32Array(YN), YX = new Int32Array(YN), YY = new Int32Array(YN), YZ = new Int32Array(YN), YA = new Int32Array(YN), YR = new Int32Array(YN), YS = new Int32Array(YN);
let nn = 0, yn = 0, zf = 0;
function rk(s, i) { const c = s.charCodeAt(i); return c - (c > 92 ? 36 : 35); }
function kon(s, i) { return (rk(s, i) * 91 + rk(s, i + 1) - 4140) * 2; }
function ara(G, n, x) { let i = 0; while (i < n - 2 && G[i + 1] <= x) i++; return i; }
export function zemin(x, y) { return zeminH(x, y, ara(GX, NX, x), ara(GY, NY, y)); }
function zeminH(x, y, i, j) {                            // (m) -> yükseklik; zf: kıyı işlevi (>0 kara)
  const u = bol((x - GX[i]) << 16, GX[i + 1] - GX[i]), v = bol((y - GY[j]) << 16, GY[j + 1] - GY[j]);
  const a = j * NX + i, c = a + NX + 1, o = u > v ? a + 1 : a + NX, p = u > v ? u - v : v - u, q = u > v ? v : u;
  zf = GF[a] + mf(GF[o] - GF[a], p) + mf(GF[c] - GF[a], q); // köşegenle bölünmüş üçgende doğrusal
  return GZ[a] + mf(GZ[o] - GZ[a], p) + mf(GZ[c] - GZ[a], q);
}
export function kara() { return zf > 0; }                // son zemin() sorgusu karada mıydı?
function yakin(dx, dy, r) { return dx < r && dx > -r && dy < r && dy > -r && Math.imul(dx, dx) + Math.imul(dy, dy) < r * r; }
function semt(x, y) {                                    // -> ev yoğunluğu * 16 + ağaç yoğunluğu
  for (let i = 0; i < SEMTLER.length; i += 7)
    if (yakin(x - kon(SEMTLER, i), y - kon(SEMTLER, i + 2), rk(SEMTLER, i + 4) * 20)) return rk(SEMTLER, i + 5) * 16 + rk(SEMTLER, i + 6);
  return 2;
}
function yapiEkle(t, no, x, y, a, r) {
  YT[yn] = t; YNO[yn] = no; YX[yn] = x << 16; YY[yn] = y << 16; YA[yn] = a; YR[yn] = r;
  YZ[yn] = zemin(x, y);
  if (zf < 0) YZ[yn] = 0;
  yn++;
}
export function dunyaKur() {
  let i, j, k, h, t;
  for (i = 0; i < 25; i++) { CK[i] = ks(bol(i << 16, 24)); SK[i] = sn(bol(i << 16, 24)); }
  tablolar();
  GX[0] = GY[0] = -15500;
  for (i = 1; i < NX; i++) GX[i] = GX[i - 1] + rk(SUTUN, i - 1) * 50;
  for (j = 1; j < NY; j++) GY[j] = GY[j - 1] + rk(DIZEK, j - 1) * 50;
  for (h = 0; h < HUCRE; h++) {
    t = HARITA[NY - 1 - bol(h, NX)].charCodeAt(h % NX);
    k = 0;
    while (ALFABE.charCodeAt(k) !== t) k++;
    if (k > 7) { k -= 7; GZ[h] = (k <= 24 ? k * 4 : k * 16 - 288) * DAG; GF[h] = 65536; }
    else { if (!k) k = 8; GS[h] = k; GF[h] = k === 8 ? -1 << 19 : -bol(k << 16, 8 - k); }
  }
  for (j = 0; j < NY - 1; j++) for (i = 0; i < NX - 1; i++) { // tonlar: yokuşun güneşe göre durumu
    const a = j * NX + i, b = a + 1, d = a + NX, c = d + 1;
    CX[a] = bol((GZ[b] - GZ[a] + GZ[c] - GZ[d]) >> 1, GX[i + 1] - GX[i]); CY[a] = bol((GZ[d] - GZ[a] + GZ[c] - GZ[b]) >> 1, GY[j + 1] - GY[j]);
    k = mf(CX[a], sn(GUN)) + mf(CY[a], ks(GUN));         // güneşe doğru yükseliyorsa gölgede
    CT[a] = k > 12000 ? 3 : k > 7000 ? 2 : k > 3000 ? 1 : 0;
  }
  for (i = 0; i < YAPILAR.length; i += 7) {
    t = YAPILAR.charCodeAt(i); k = rk(YAPILAR, i + 1);
    yapiEkle(t, k, kon(YAPILAR, i + 2), kon(YAPILAR, i + 4), bol(rk(YAPILAR, i + 6) << 16, 90), t === 67 ? (k < 6 ? 130 : 60) : t === 68 ? 100 : t === 84 ? 110 : 40);
  }
  for (i = 0; i < SURLAR.length - 7; i += 4) {           // Galata surları: ardışık noktalar
    const x = kon(SURLAR, i), y = kon(SURLAR, i + 2), X = kon(SURLAR, i + 4), Y = kon(SURLAR, i + 6);
    t = bol(mutlak(X - x) + mutlak(Y - y), 110) + 1;
    for (k = 0; k < t; k++) yapiEkle(83, 0, x + bol((X - x) * k, t), y + bol((Y - y) * k, t), 0, 16);
  }
  for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) for (k = 0; k < 25; k++) { // küçük nesneleri serp
    if (k % 5 === 0) HIL[(j * NX + i) * 5 + bol(k, 5)] = nn;
    if (i < 3 || j < 3 || i > NX - 4 || j > NY - 4) continue;
    const w = GX[i + 1] - GX[i], v = GY[j + 1] - GY[j], q = karma(j * 104729 + i * 7919 + k * 31 + 7), r = (q >>> 16) & 15;
    const x = GX[i] + bol(w * (((k % 5) << 8) + 38 + ((q & 255) * 180 >> 8)), 1280), y = GY[j] + bol(v * ((bol(k, 5) << 8) + 38 + (((q >> 8) & 255) * 180 >> 8)), 1280);
    const z = zeminH(x, y, i, j);
    t = -1;
    if (zf > 9000) {
      const s = semt(x, y);
      if (r < (s >> 4) * 2) t = 0; else if (((q >>> 20) & 15) < (s & 15) * 2) t = (q >>> 24) & 3 ? 1 : 2; else if (w < 400 && v < 400) t = 4;
      for (h = 0; h < yn && t >= 0; h++) if (yakin(x - (YX[h] >> 16), y - (YY[h] >> 16), YR[h])) t = -1;
    } else if (zf < -20000 && w < 400 && v < 400 && r === 0) t = 3;
    if (t < 0 || nn >= NN) continue;
    NXX[nn] = x << 16; NYY[nn] = y << 16; NZZ[nn] = t === 3 ? 0 : z; NTT[nn++] = t | (q & 0xfffff0);
  }
  HIL[HUCRE * 5] = nn;
  damgalar();
  bulutlar();
  suKur();
  E.fill(0);
}
export function sayilar() { return { nesne: nn, yapi: yn, damga: dn }; }

// ================================================================ gök
const BW = 7, BH = 72, BN = 6, BUL = new Int32Array(BN * BW * BH * 2); // bulut damgaları
const BX = new Int32Array(9), BY = new Int32Array(9), BR = new Int32Array(9);
function bulutlar() {                                    // bulutları bir kez çizip sakla
  for (let n = 0; n < BN; n++) {
    let i, k, g, r;
    for (i = 0; i < 9; i++) {
      const h = karma(n * 97 + i * 13 + 5), u = i * 2 - 8, e = 64 - u * u; // e: 0..64, ortada büyük
      BX[i] = 110 + u * (9 + (n & 1)) + ((h & 7) - 3);
      BR[i] = 9 + ((e * (12 + ((h >> 4) & 15))) >> 6);
      BY[i] = 53 - ((e * (4 + ((h >> 8) & 15))) >> 6);
    }
    for (k = 0; k < 2; k++) {                            // iki zemin: maske için
      for (i = 0; i < BH * SATIR; i++) E[i] = -k;
      for (g = 0; g < 2; g++) for (i = 0; i < 9; i++) daire(BX[i], BY[i], BR[i], 0, g * 4);
      for (i = 0; i < 9; i++) {                          // her yumağın altı ufka koşut taralı
        r = BR[i] - 2 << 16; np = 0;
        for (g = 13 + (i & 1); g < 24; g++) { PX[np] = BX[i] + (mf(CK[g], r) >> 16); PY[np++] = BY[i] - (mf(SK[g], r) >> 16); }
        cokgen(np, 3, 2);
        if (i & 1) for (r -= 6 << 16, g = 4; g < 9; g++) // iç kıvrımlar
          cizgi(BX[i] + (mf(CK[g], r) >> 16), BY[i] - (mf(SK[g], r) >> 16), BX[i] + (mf(CK[g + 1], r) >> 16), BY[i] - (mf(SK[g + 1], r) >> 16), -1);
      }
      for (i = 62; i < BH; i++) if (k) yaz(i, 0, 223, -1); else sil(i, 0, 223);
      for (i = 0; i < BH * BW; i++) {
        g = (n * BH * BW + i) * 2; r = E[bol(i, BW) * SATIR + i % BW];
        if (k) BUL[g] = ~(BUL[g + 1] ^ r); else BUL[g + 1] = r;
      }
    }
  }
}
function bulut(n, x, y) {                                // geniş damga: BW sözcük x BH satır
  const b = x & 31, w = x >> 5, t = 32 - b;
  let o = n * BH * BW * 2;
  for (let r = 0; r < BH; r++, y++) {
    if (y < 0 || y >= BOY) { o += BW * 2; continue; }
    let i = y * SATIR + w, m = 0, p = 0;
    for (let k = w; k <= w + BW; k++, i++) {
      let g = 0, h = 0;
      if (k < w + BW) { g = BUL[o]; h = BUL[o + 1]; o += 2; }
      if (k >= 0 && k < SATIR) E[i] = b ? (E[i] & ~(g << b | m >>> t)) | h << b | p >>> t : (E[i] & ~g) | h;
      m = g; p = h;
    }
  }
}
function ufki(y, a, b) {                                 // ufka koşut çizgi: y, x=a'daki satır (16.16)
  if (ufkE === 0) { yaz(y >> 16, a, b, -1); return; }
  const m = mutlak(ufkE);
  while (a <= b) {                                       // satır satır koşular
    let n = bol((ufkE > 0 ? 65536 - (y & 65535) : (y & 65535) + 1) + m - 1, m);
    if (n < 1) n = 1;
    if (a + n > b) n = b - a + 1;
    yaz(y >> 16, a, a + n - 1, -1);
    y += ufkE * n; a += n;
  }
}
const BAZ = [62000, 5000, 17000, 29000, 38500, 51000], BYK = [150, 95, 165, 110, 175, 90]; // bulutların yönü, yüksekliği
function yonden(a) { return ((a << 16 >> 16) * S.odak >> 8) * 402 >> 14; } // yön farkı -> yatay nokta
function gok() {
  E.fill(0);
  const kay = yonden(S.yon);
  let e = 66, k = 0, a, x, y, h, g;
  for (; e < 540; k++) {                                 // yukarı çıktıkça sıklaşan çizgiler; boşluklar çapraz ışık yolları olur
    y = ufkY - e;
    h = karma(k * 71 + 3);
    g = e < 260 ? (300 - e) >> 1 : 20 - (e >> 5);
    if (g < 5) g = 5;
    const p = e < 260 ? 240 : 190 + (h & 63);
    if (y > -60 && y < BOY + 60) for (x = -((kay + k * 31 + (h >> 8 & 31)) % p + p) % p; x < EN; x += p) {
      a = x < 0 ? 0 : x;
      ufki((y << 16) + 32768 + ufkE * (a - 180), a, x + p - g < EN ? x + p - g : EN - 1);
      if (e > 390 && k & 1) ufki((y + 1 << 16) + 32768 + ufkE * (a + 8 - 180), a + 8, x + p - g - 30 < EN ? x + p - g - 30 : EN - 1);
    }
    e += e < 160 ? 11 : e < 300 ? 9 : e < 400 ? 7 : 6;
  }
  a = (GUN - S.yon) << 16 >> 16;                         // güneş
  gunX = -9999;
  if (a > -9000 && a < 9000) {
    gunX = 180 + bol(bol(sn(a) << 8, ks(a) >> 8) * S.odak >> 4, 4096);
    y = ufkY + ((ufkE * (gunX - 180)) >> 16) - (S.odak * 70 >> 8);
    daire(gunX, y, 62, 0, 1);
    for (k = 0; k < 48; k++) {
      h = karma(k) & 7;
      const u = ks(k * 1365), v = sn(k * 1365), r = k & 1 ? 36 + h : k & 2 ? 50 + h : 74 + h * 2;
      cizgi(gunX + (u * 29 >> 16), y - (v * 29 >> 16), gunX + (u * r >> 16), y - (v * r >> 16), k & 1 ? 0x55555555 : -1);
    }
    daire(gunX, y, 24, 0, 0); daire(gunX, y, 21, 0, 0);
  }
  for (k = 0; k < BN; k++) {                             // bulutlar yavaşça kayar
    a = (BAZ[k] + (S.zaman >> 2) - S.yon) << 16 >> 16;
    if (a < -13000 || a > 13000) continue;
    x = yonden(a); y = BYK[k];
    bulut(k, 70 + (x * kR + y * sR >> 16), ufkY - 60 - (x * sR + y * kR >> 16));
  }
  ufki((ufkY << 16) + 32768 - ufkE * 180, 0, EN - 1);
  for (k = 0; k < UFUK.length; k += 2) {                 // ufkun ardı: Adalar, Yalova sırtları, Uludağ
    h = rk(UFUK, k + 1);
    x = 180 + yonden((rk(UFUK, k) << 8) + 24000 - S.yon); y = ufkY + (ufkE * (x - 180) >> 16) - h;
    if ((h || g > 0) && x > -99 && x < EN + 99) cizgi(a, e, x, y, k > 21 ? 0x55555555 : -1);
    a = x; e = y; g = h;
  }
}

// ================================================================ su
// Dalgacıklar, kendini yineleyen nokta bulutlarıdır: dünyaya sabittirler, böylece uçarken
// altımızdan akarlar. Her kat kendi uzaklık kuşağında görünür. Noktalar titrek bir ızgarada
// durur; ızgaraya yayılan ağır dalga (SUL) suyu durgun ve çırpıntılı yamalara böler.
const SK_ = 22, SN = SK_ * SK_, SUX = new Int32Array(SN), SUY = new Int32Array(SN), SUL = new Int32Array(SN);
const KAT = [6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 12, 13];
function suKur() {
  for (let k = 0; k < SN; k++) {
    const h = karma(k * 40503 + 11), u = k % SK_, v = bol(k, SK_);
    SUX[k] = bol((u << 16) + (h & 65535), SK_); SUY[k] = bol((v << 16) + (h >>> 16), SK_);
    const a = sn(bol(u * 2 + v << 16, SK_)) + sn(bol(u - v * 3 << 16, SK_) + 9000) + (sn(bol(u * 3 + v * 2 << 16, SK_) + 30000) >> 1);
    SUL[k] = a < -50000 ? 0 : a < 0 ? 1 : a < 60000 ? 2 : 3;
  }
}
function su() {
  for (let L = 0; L < 12; L++) {
    const b = KAT[L], mk = (1 << (b + 16)) - 1, uz = 1 << (b + 15), yk = uz >> 2, q = bol(S.z, uz >> 16);
    if (Math.imul(q >> 8, S.odak) >> 8 > BOY - ufkY || Math.imul(q, S.odak) < 170000) continue; // kuşak ekranın altında ya da ufka yapışık
    const kx = (L * 9973 << b) - S.x, ky = (L * 7919 << b) - S.y;
    for (let k = 0; k < SN; k++) {
      const s = SUL[k];
      if (!s) continue;
      const x = (SUX[k] << b) + kx & mk, y = (SUY[k] << b) + ky & mk, X = x - uz, Y0 = y - uz;
      const z = mf(X, sY) + mf(Y0, kY);
      if (z < yk || z > uz || mutlak(mf(X, kY) - mf(Y0, sY)) > mf(z, kX)) continue;
      donus(S.x + X, S.y + Y0, 0); izdus();
      if (SY >= BOY) continue;
      let l = mf(mf(OL, (2 + s * 2 + (k & 3)) << (b + 7)), 44000 + (sn(S.zaman * 300 + k * 5309) >> 2)) >> 16;
      const g = mutlak(SX - gunX);
      if (k & 7 && g < 12 + (SY - ufkY >> 2)) l = g & 1 ? 0 : l >> 2; // güneş yolu: çizgiler seyrelir
      if (l < 1) { if (k & 1) yaz(SY, SX, SX, -1); continue; }
      if (l > 30) l = 30;
      const Y = (SY << 16) + 32768, e = ufkE;
      if (l < 6) { ufki(Y - e * l, SX - l, SX + l); continue; }
      ufki(Y - e * (l - 3), SX - l + 3, SX + l - 3);     // yakın dalga: uçları yukarı kıvrık mercek
      ufki(Y - 65536 - e * l, SX - l, SX - l + 2); ufki(Y - 65536 + e * (l - 2), SX + l - 2, SX + l);
      if (s > 1) ufki(Y + 65536 - e * (l >> 1), SX - (l >> 1), SX + (l >> 1) + s);
      if (s > 2 && l > 14) ufki(Y + 131072 - e * (l >> 2), SX - (l >> 2), SX + (l >> 2));
    }
  }
}

// ================================================================ arazi
const DK = new Int32Array(HUCRE), DX = new Int32Array(HUCRE), DY = new Int32Array(HUCRE), DZ = new Int32Array(HUCRE);
const DU = new Int32Array(HUCRE), DV = new Int32Array(HUCRE), YUZ = new Int32Array(HUCRE), YOK = -9999;
const KI = new Int32Array(4), KS = new Int32Array(4), SV = new Int32Array(48); // kıyı parçası; sur dilimleri
let kareNo = 0, ki = 0, sv = 0;
function dugum(h, i, j) {                                // düğümü karede bir kez dönüştür
  if (DK[h] === kareNo) return;
  DK[h] = kareNo;
  donus(GX[i] << 16, GY[j] << 16, GZ[h]);
  DX[h] = VX; DY[h] = VY; DZ[h] = VZ; DU[h] = YOK;
  if (gorunur()) { izdus(); DU[h] = SX; DV[h] = SY; }
}
function yonBul(a, b) {                                  // ekran doğrultusu -> 16 yönden biri
  if (b < 0) { a = -a; b = -b; }
  const c = a < 0 ? -a : a;
  let k, t;
  if (c > b) { t = bol(b << 6, (c >> 2) + 1); k = (t > 25) + (t > 78) + (t > 137) + (t > 210); }
  else { t = bol(c << 6, (b >> 2) + 1); k = 8 - (t > 25) - (t > 78) - (t > 137) - (t > 210); }
  return (a < 0 ? 16 - k : k) & 15;
}
function surici(h) {                                     // düğüm, surlarla çevrili eski kentte mi?
  const x = GX[h % NX], y = GY[bol(h, NX)];
  return x < 1300 && x > -4300 && y > -3200 && y < (x > -300 ? -630 : -930 - x);
}
function ucKose(a, b) {                                  // a-b kenarının kara parçası; kıyı noktası
  if (!GS[a]) kosek(DX[a], DY[a], DZ[a]);
  if (!GS[a] !== !GS[b]) {
    const w = GS[a] ? a : b, l = GS[a] ? b : a, t = GS[w] << 13, h = GZ[l];
    kosek(DX[w] + mf(DX[l] - mf(h, M[2]) - DX[w], t), DY[w] + mf(DY[l] - mf(h, M[5]) - DY[w], t), DZ[w] + mf(DZ[l] - DZ[w], t));
    KI[ki++] = nk - 3;
  }
}
function ucgen(a, b, c, des) {
  let g = 0, q, h, n;
  ki = 0; nk = 0;
  ucKose(a, b); ucKose(b, c); ucKose(c, a);
  if (nk < 9) return;
  if (ki === 2) {                                        // kıyı: suya dağılan yansı, sur, rıhtım çizgisi
    g = 1;
    for (q = 0; q < 2; q++) {
      h = KI[q]; VX = C[h]; VY = C[h + 1]; VZ = C[h + 2];
      if (gorunur()) { izdus(); KS[q * 2] = SX; KS[q * 2 + 1] = SY; } else g = 0;
    }
    if (g) {
      h = mf(OL, 34 << 16) >> 16; n = mutlak(KS[2] - KS[0]) >> 1;
      if (h > 22) h = 22;
      if (n > 40) n = 40;
      for (q = 0; q < n; q++) {
        const k = karma(a * 131 + q * 17), t = (k & 1023), v = (k >> 16) & 255, l = 2 + ((k >> 24) & 7), x = KS[0] + ((KS[2] - KS[0]) * t >> 10);
        yaz(KS[1] + ((KS[3] - KS[1]) * t >> 10) + 1 + ((v * v >> 8) * h >> 8), x - l, x + l, -1);
      }
      if (surici(a)) for (q = 0; q < 6; q++) SV[sv++] = C[KI[q > 2 ? 1 : 0] + q % 3];
    }
  }
  yuz(des, 1, 0);
  if (g) cizgi(KS[0], KS[1], KS[2], KS[3], -1);
}
function toprak(i, j, a) {                               // yakın hücrede ot, taş, çizik: toprağın dokusu
  const b = a + 1, d = a + NX, c = d + 1, w = GX[i + 1] - GX[i], v = GY[j + 1] - GY[j];
  let h = a * 7919;
  for (let k = 0; k < 80; k++) {
    h = karma(h + k);
    const p = h & 65535, q = h >>> 16;
    donus((GX[i] << 16) + w * p, (GY[j] << 16) + v * q, mf(mf(GZ[a], 65536 - p) + mf(GZ[b], p), 65536 - q) + mf(mf(GZ[d], 65536 - p) + mf(GZ[c], p), q));
    if (!gorunur() || VZ > 420 << 16) continue;
    izdus();
    let n = OL * 5 >> 17, l = 3 + (h >> 12 & 7) + n;
    if (n > 5) n = 5;
    const x = SX, y = SY;
    if (h & 0x300) { yaz(y, x - l, x + l, -1); yaz(y + n, x - (l >> 1), x + l + n, -1); if (h & 0x400) yaz(y + n + n, x, x + l, -1); continue; }
    cizgi(x - n, y, x - n - (n >> 1), y - n, -1); cizgi(x, y, x, y - n - 1, -1); cizgi(x + n, y, x + n + (n >> 1), y - n, -1);
  }
}
function hucre(i, j, ci, cj, a) {
  const b = a + 1, d = a + NX, c = d + 1, s = GS[a] + GS[b] + GS[c] + GS[d];
  YUZ[a] = kareNo * 2 + 1;
  if (s === 32) return;                                  // açık deniz
  dugum(a, i, j); dugum(b, i + 1, j); dugum(c, i + 1, j + 1); dugum(d, i, j + 1);
  const uz = DZ[a] >> 16;
  let t = CT[a], des = 0;
  if (uz > 5200) des = yonY * 8 + (t > 1 ? 2 : 1);       // uzak dağlar: açık, ufka koşut çizgiler
  else {
    if (uz > 2600 && t) t--;
    if (t) {                                             // yamaç taraması: çizgiler iniş yönünde
      const x = CX[a], y = CY[a], z = mf(x, x) + mf(y, y);
      des = yonBul(mf(x, M[0]) + mf(y, M[1]) + mf(z, M[2]), mf(x, M[3]) + mf(y, M[4]) + mf(z, M[5])) * 8 + t;
    }
  }
  if (s) { ucgen(a, b, c, des); ucgen(a, c, d, des); return; }
  if (DU[a] === YOK || DU[b] === YOK || DU[c] === YOK || DU[d] === YOK) {
    nk = 0;
    kosek(DX[a], DY[a], DZ[a]); kosek(DX[b], DY[b], DZ[b]); kosek(DX[c], DY[c], DZ[c]); yuz(des, 1, 0);
    kosek(DX[a], DY[a], DZ[a]); kosek(DX[c], DY[c], DZ[c]); kosek(DX[d], DY[d], DZ[d]); yuz(des, 1, 0);
    toprak(i, j, a);
    return;
  }
  PX[0] = DU[a]; PY[0] = DV[a]; PX[1] = DU[d]; PY[1] = DV[d]; PX[2] = DU[c]; PY[2] = DV[c]; PX[3] = DU[b]; PY[3] = DV[b];
  if (!onden(4)) { YUZ[a] = kareNo * 2; return; }
  cokgen(4, des, 1);
  if (uz < 420) toprak(i, j, a);
  // sırt çizgisi: arkadaki komşu hücre öte yana bakıyorsa ortak kenar bir ufuktur
  const kes = uz > 5200 ? 0x55555555 : uz > 3000 ? 0x77777777 : -1, y = kareNo * 2;
  if (i < ci && i > 0 && YUZ[a - 1] === y) cizgi(DU[a], DV[a], DU[d], DV[d], kes);
  if (i > ci && YUZ[b] === y) cizgi(DU[b], DV[b], DU[c], DV[c], kes);
  if (j < cj && j > 0 && YUZ[a - NX] === y) cizgi(DU[a], DV[a], DU[b], DV[b], kes);
  if (j > cj && YUZ[d] === y) cizgi(DU[d], DV[d], DU[c], DV[c], kes);
}

// ================================================================ yapılar
function isik() {                                        // dönel gövdeler için gölge sınırı
  const a = (GUN - S.yon) & 65535;
  gx = ks(a);
  if (gx > 36000) gx = 36000;
  if (gx < -40000) gx = -40000;
  sag = a > 32768 ? 1 : 0;
  if (sag) gx = -gx;
}
const PN = 64, PD = new Int32Array(PN), PT = new Int32Array(PN), PU = new Int32Array(PN), PV = new Int32Array(PN);
let pn = 0, cS = 0, cK = 0;
function parca(t, u, v, sap) {                           // cami parçası: kıble ekseninde yerel yer (m)
  u = mf(u, abide); v = mf(v, abide);
  const x = mf(cS, u) + mf(cK, v), y = mf(cK, u) - mf(cS, v), d = mf(x, sY) + mf(y, kY) + mf(sap, abide);
  let i = pn++;
  while (i > 0 && PD[i - 1] < d) { PD[i] = PD[i - 1]; PT[i] = PT[i - 1]; PU[i] = PU[i - 1]; PV[i] = PV[i - 1]; i--; }
  PD[i] = d; PT[i] = t; PU[i] = x; PV[i] = y;
}
function cami(n, x, y, z, yon) {
  donus(x, y, z);
  if (VZ < 60 << 16) return;
  izdus();
  const o = n * 12, m = 65536, R = mf(rk(CAMILER, o) << 14, abide), pk = mf(R, OL) >> 16; // kubbe yarıçapı (nokta)
  if (pk < 1 || SX + pk * 9 < 0 || SX - pk * 9 > EN) return;
  const a = rk(CAMILER, o + 2) << 16, b = rk(CAMILER, o + 3) << 16, mb = rk(CAMILER, o + 4) << 16, r = rk(CAMILER, o) << 14, H = mf(rk(CAMILER, o + 1) << 16, abide);
  const yk = rk(CAMILER, o + 5), av = rk(CAMILER, o + 6) << 16, mm = rk(CAMILER, o + 7), g = a > b ? a : b, avl = -a - (av >> 1);
  let i, p, q, X, Y, t, k;
  cS = sn(yon); cK = ks(yon); pn = 0;
  parca(1, 0, 0, k8(g, 240)); parca(2, 0, 0, k8(g, 200)); parca(6, 0, 0, 0); // alt gövde, üst gövde, orta kubbe
  if (av) parca(3, avl, 0, k8(av > b * 2 ? av >> 1 : b, 230));               // avlu ve revak kubbeleri
  if (av && pk > 5) for (i = -2; i < 3; i++) { p = avl + bol(av * i, 5); q = k8(b, 230); parca(4, p, q, 0); parca(4, p, -q, 0); parca(4, -a - k8(av, 238), bol(b, 3) * i, 0); }
  for (i = 0; i < 4; i++) {
    if ((yk >> i) & 1) parca(5, i < 2 ? (i ? -r : r) : 0, i > 1 ? (i > 2 ? -r : r) : 0, 0); // yarım kubbeler
    p = i & 1 ? -m : m; q = i & 2 ? -m : m;
    if (pk > 3) parca(7, k8(mf(a, p), 216), k8(mf(b, q), 216), 0);          // köşe kubbeleri
    if (pk > 6) { parca(7, k8(mf(a, p), 216), k8(mf(b, q), 70), 0); parca(7, k8(mf(a, p), 70), k8(mf(b, q), 216), 0); }
    if (pk > 7) parca(8, k8(mf(r, p), 280), k8(mf(r, q), 280), 0);          // ağırlık kuleleri
  }
  for (i = 0; i < 6; i++) if ((mm >> i) & 1) parca(i < 4 ? 9 : 10, i < 2 ? -a - m : i < 4 ? a + m : -a - av - m, i & 1 ? -mb : mb, 0);
  const z1 = k8(H, 80), z2 = k8(H, 122), zk = H - k8(R, 236), zy = zk - k8(R, 205) - z2, A = mf(a, abide), B = mf(b, abide), kok = 20 << 16;
  hale = 3;
  for (i = 0; i < pn; i++) {
    X = x + PU[i]; Y = y + PV[i]; t = PT[i];
    if (t === 1) kutu(X, Y, z - kok, A, B, z1 + kok, yon, 1, pk > 4 ? 2 : 0);
    else if (t === 2) kutu(X, Y, z + z1, k8(A, 178), k8(B, 178), z2 - z1, yon, 1, pk > 7 ? 1 : 0);
    else if (t === 3) kutu(X, Y, z - kok, mf(av >> 1, abide), B, k8(z1, 170) + kok, yon, 1, pk > 7 ? 1 : 0);
    else if (yer(X, Y, z + (t === 4 ? k8(z1, 170) : t === 7 ? z1 : t === 5 || t === 8 ? z2 : 0))) {
      if (t === 4) kubbe(k8(R, 60), 0, k8(R, 50), 3);
      else if (t === 5) { k = k8(R, 238); dilim(k, 0, k, zy, 2); kubbe(k, zy, k8(R, 205), 3); }
      else if (t === 6) {
        kutu(X, Y, z + z2, R, R, zk - k8(R, 46) - z2, yon, 0, 0);
        k = k8(R, 266); dilim(k, zk - k8(R, 56), k, zk, 2);
        kubbe(R, zk, k8(R, 236), 3); cubuk(H, H + k8(R, 84), 1);
      }
      else if (t === 7) kubbe(k8(R, 82), 0, k8(R, 76), 3);
      else if (t === 8) { k = zk - z2; dilim(k8(R, 44), 0, k8(R, 44), k, 3); kubbe(k8(R, 50), k, k8(R, 62), 3); }
      else { k = o + (t === 9 ? 8 : 10); minare(mf(rk(CAMILER, k) << 16, abide), rk(CAMILER, k + 1)); }
    }
  }
  hale = 0;
}
function kule(n, x, y, z) {                              // dönel gövde: (yarıçap, yükseklik, ton) dizisi
  if (!yer(x, y, z)) return;
  const s = KULELER[n];
  hale = 3;
  let r = mf(rk(s, 0) << 14, abide), h = mf(rk(s, 1) - 10 << 16, abide);
  for (let i = 3; i < s.length; i += 3) {
    const r1 = mf(rk(s, i) << 14, abide), h1 = mf(rk(s, i + 1) - 10 << 16, abide), t = rk(s, i + 2) & 7, p = rk(s, i + 2) >> 3;
    if (h1 !== h) { if (t === 7) cubuk(h, h1, 1); else dilim(r, h, r1, h1, t); }
    if (p && boy(r) > 6) for (let k = 0; k < p; k++) {   // pencere halkası: kasnakta kemerli gözler
      const u = CK[12 - bol(12 * k + 6, p)], b = h + (h1 - h >> 2), e = mf(65536 - mutlak(u), yas), w = boy(r) >> 4;
      np = 0; p2(mf(u, r), b - mf(r, e)); p2(mf(u, r), b + (h1 - h >> 1) - mf(r, e));
      for (let q = -w >> 1; q <= w >> 1; q++) cizgi(PX[0] + q, PY[0], PX[1] + q, PY[1] + mutlak(q), -1);
    }
    r = r1; h = h1;
  }
  hale = 0;
}
// Sur dilimi: kamera uzayında iki uç (SV); üstü mazgallı, başında burç
function sur(o, h) {
  for (let i = 0; i < 2; i++) { const q = o + i * 3; kosek(SV[q] + mf(h, M[2]), SV[q + 1] + mf(h, M[5]), SV[q + 2]); }
  kosek(SV[o + 3], SV[o + 4], SV[o + 5]); kosek(SV[o], SV[o + 1], SV[o + 2]);
  yuz(8 * 8 + 1, 0, 0);
  VX = SV[o]; VY = SV[o + 1]; VZ = SV[o + 2];
  if (VZ < 40 << 16) return;
  izdus();
  const k = mf(h, OL) >> 16, y = SY - (k * 5 >> 2) - 1, w = k * 5 >> 4;
  for (let i = 1; i < 3; i++) if (k > i * 5 - 1) cizgi(PX[0], PY[0] - i, PX[1], PY[1] - i, 0x33333333);
  if (k > 3) { cerceve(SX, SY, OL, 0); dilim(k8(h, 80), 0, k8(h, 80), h + (h >> 2), 3); if (k > 9) yaz(y, SX - w, SX + w, 0x33333333); }
}
// Şekil dizisi: boyuna düzlemdeki çokgen ve çizgiler (gemiler). a: bakış açısının daralttığı en
const KESIK = [-1, 0x55555555, 0x77777777];
function sekil(s, a, m, ince) {
  for (let i = 0; i < s.length;) {
    let n = rk(s, i);
    const d = rk(s, i + 1), c = n > 50;
    if (c) n -= 50;
    np = 0; i += 2;
    for (; np < n; i += 2) p2((rk(s, i) - 30) * a, (rk(s, i + 1) - 30) * m);
    if (c) { if (!d || !ince) for (let k = 1; k < n; k++) cizgi(PX[k - 1], PY[k - 1], PX[k], PY[k], KESIK[d]); }
    else cokgen(n, (d >> 3) * 16 + (ince && (d & 7) > 2 ? 7 : d & 7), ince ? 1 : 0);
  }
}
function gemi(n, x, y, yon) {
  if (!yer(x, y, 0)) return;
  const k = boy(40 << 16), c = sn(yon - S.yon);
  if (SX < -k * 3 || SX > EN + k * 3 || k < 2) return;
  sekil(GEMILER[n], (c < 0 ? -30000 : 30000) + mf(c, 101072), 131072, k < 9);
  for (let i = 0; i < 5; i++) yaz(oy + 2 + i * 2, ox - k + i * 3 + (karma(i + (S.zaman >> 3)) & 3), ox + k - i * 4, 0x7feffdf7); // sudaki yansısı
}
function kayik(yon, s) {                                 // ince uzun kürekli kayık
  const n = (mutlak(mf(s, sn(yon - S.yon))) * 5 >> 16) + (s >> 16), h = (s * 3 >> 18) + 1, x = SX, y = SY;
  if (n < 2) { yaz(y, x - 1, x + 1, -1); return; }
  for (let i = 0; i <= h; i++) yaz(y - i, x - n + ((h - i) * n >> 2 + (h >> 1)), x + n - ((h - i) * n >> 2 + (h >> 1)), -1);
  cizgi(x - n, y - h, x - n - (n >> 2) - 1, y - h * 2, -1); cizgi(x + n, y - h, x + n + (n >> 2) + 1, y - h * 2, -1);
  if (n > 4) for (let i = -1; i < 2; i++) {              // kürekçiler
    const X = x + (i * n >> 1), g = (s * 5 >> 18) + 1;
    for (let q = 0; q <= g; q++) yaz(y - h - q, X - (g - q >> 1), X + (g - q >> 1), -1);
    yaz(y - h - g - 2, X, X + (g > 2 ? 1 : 0), -1);
    cizgi(X, y - h - 1, X + (n >> 1), y + 2 + (g >> 1), -1);
  }
  yaz(y + 2, x - (n >> 1), x + n, 0x3f7eefdb); yaz(y + 4, x - n, x + (n >> 1), 0x0e3c01f0);
}
function kemer(x, y, yon) {                              // Bozdoğan Kemeri: iki tepe arasında iki sıra göz
  const s = sn(yon) * 48, c = ks(yon) * 48, ust = 60 * DAG;
  for (let i = -8; i < 8; i++) {
    const xa = x + s * i, ya = y + c * i;
    kose(xa, ya, ust); kose(xa + s, ya + c, ust);
    kose(xa + s, ya + c, zemin(xa + s >> 16, ya + c >> 16) - (8 << 16)); kose(xa, ya, zemin(xa >> 16, ya >> 16) - (8 << 16));
    if (!yuz(5 * 8 + 1, 0, 0)) continue;
    const g = PX[1] - PX[0], h = mutlak(g) >> 3;
    if (h) for (let k = 0; k < 6; k++) {
      const X = PX[0] + bol(g * (k % 3 * 2 + 1), 6), Y = PY[0] + 2 + (h >> 1) + (k > 2 ? h + 3 : 0);
      if (Y + h < PY[3]) { yaz(Y - 1, X - (h >> 2), X + (h >> 2), -1); for (let q = 0; q <= h; q++) yaz(Y + q, X - (h >> 1), X + (h >> 1), -1); }
    }
  }
}
function mutfak(x, y, z) {                               // Topkapı mutfakları: sıra sıra bacalar
  const m = 65536;
  kutu(x, y, z - 10 * m, 150 * m, 22 * m, 34 * m, 1500, 1, 1);
  hale = 3;
  for (let i = -5; i < 6; i++) if (yer(x + i * m, y + i * 27 * m, z + 22 * m)) { dilim(9 * m, 0, 8 * m, 14 * m, 3); dilim(8 * m, 14 * m, 3 * m, 40 * m, 3); kubbe(4 * m, 40 * m, 5 * m, 4); }
  hale = 0;
}
function insan(b) {                                      // kaftanlı, sarıklı bir seyirci
  const m = 98304, w = (b & 3) * 9000 + 52000;
  np = 0; p2(-w, 0); p2(w, 0); p2(w >> 1, 3 * m); p2(-w >> 1, 3 * m);
  cokgen(4, b & 4 ? 7 : b & 8 ? 67 : 0, 0);
  np = 0; p2(0, 7 * m >> 1);
  const r = boy(56000);
  if (r > 0) daire(PX[0], PY[0], r, 0, 0);
}
function meydan(x, y) {                                  // Doğancılar Meydanı: sancaklar ve halka olmuş halk
  const r = 74 << 16, m = 65536;
  for (let i = 0; i < 4; i++) kose(x + ((i + 1) & 2 ? r : -r), y + (i & 2 ? -r : r), zemin(x + ((i + 1) & 2 ? r : -r) >> 16, y + (i & 2 ? -r : r) >> 16));
  yuz(0, 0, 0);
  const g = kY > 0 ? 1 : -1;
  for (let k = 0; k < 64; k++) {                         // uzaktan yakına
    const h = karma(k * 31 + 9), a = (sY > 0 ? 0 : 32768) + (k >> 1) * 1024 + (k & 1 ? 0 : 0), q = 78 + (h >> 4 & 15);
    const u = k & 1 ? a : -a, X = x + ks(u - 0) * 0 + mf(sn(S.yon + u), q << 16), Y = y + mf(ks(S.yon + u), q << 16);
    if (!yer(X, Y, zemin(X >> 16, Y >> 16))) continue;
    if (k % 9 === 4) {
      cubuk(0, 30 * m, boy(m) ? 2 : 1);
      np = 0; p2(0, 30 * m); p2(16 * m, 27 * m + sn(S.zaman * 500 + k * 9000)); p2(0, 21 * m); cokgen(np, 7, 1);
    } else if (os > 26000) insan(h >> 8);
  }
}
function yapi(m) {
  const t = YT[m], n = YNO[m], x = YX[m], y = YY[m], z = YZ[m];
  if (t === 67) cami(n, x, y, z, YA[m]);
  else if (t === 75) kule(n, x, y, z);
  else if (t === 71) gemi(n, x, y, YA[m]);
  else if (t === 66) kemer(x, y, YA[m]);
  else if (t === 84) mutfak(x, y, z);
  else if (t === 68) meydan(x, y);
  else if (t === 83 && m + 1 < yn) {                     // Galata suru: bu noktadan sonrakine
    donus(x, y, z); SV[0] = VX; SV[1] = VY; SV[2] = VZ;
    donus(YX[m + 1], YY[m + 1], YZ[m + 1]); SV[3] = VX; SV[4] = VY; SV[5] = VZ;
    sur(0, 20 << 16);
  }
}

// ================================================================ nesneleri hücre hücre çiz
const LN_ = 64, LD = new Int32Array(LN_), LN = new Int32Array(LN_);
let ln = 0;
function sirala(d, m) {                                  // yapı bulunan hücrede uzaktan yakına sırala
  let i = ln;
  if (ln < LN_ - 1) ln++;
  while (i > 0 && LD[i - 1] < d) { LD[i] = LD[i - 1]; LN[i] = LN[i - 1]; i--; }
  LD[i] = d; LN[i] = m;
}
function duman(x, y, q, b) {                             // baca dumanı lodosla kuzeydoğuya yatar
  const w = sn(6000 - S.yon);
  for (let g = 0; g < 2; g++) for (let i = 0; i < 6; i++) {
    const t = ((S.zaman >> 2) + b + i * 43) & 255, r = mf(q, 22000 + t * 900) >> 16;
    if (r > 0) daire(x + (mf(mf(q, w), t * 9000) >> 16), y - (mf(q, t * 5200 - t * t * 8) >> 16), r, 0, g * 4);
  }
}
function kucuk(m) {                                      // ev, servi, ağaç, kayık, ot
  let x = NXX[m] - S.x, y = NYY[m] - S.y, k;
  const z = mf(x, sY) + mf(y, kY), b = NTT[m], t = b & 15;
  if (z < 10 << 16 || (z > 2400 << 16 && b & 64) || mutlak(mf(x, kY) - mf(y, sY)) > mf(z, kX) + (24 << 16)) return;
  donus(NXX[m], NYY[m], NZZ[m]); izdus();
  if (SY < 0 || SY > BOY + 80) return;
  const q = mf(OL, evk);
  let e = bol(S.z - NZZ[m], z >> 16);
  if (e > 46000) e = 46000;
  if (t === 0) {
    k = (q * 15) >> 16; x = (((b >> 4) & 15) << 12) - S.yon;
    if (k < 3) yaz(SY - 1, SX - 1, SX + ((b >> 7) & 1), -1);
    else if (k < 23) damga(((EVI[k] * 3 + (e < 7000 ? 0 : e < 17000 ? 1 : 2)) << 4) + ((x + 2048 >> 12) & 15), SX, SY);
    else { cerceve(SX, SY, q, e); ev(x, b >> 8); }
    if ((b >> 12 & 31) === 5 && q > 24000) duman(SX, SY - (q * 9 >> 16), q, b);
  } else if (t < 3) {
    k = (q * 27) >> 16;
    if (k < 3) return;
    if (k < 23) damga(t === 1 ? dSer + k - 3 : dAg + (k - 3) * 3 + bol(b >> 5 & 7, 3), SX, SY);
    else { cerceve(SX, SY, q, e); if (t === 1) servi(b >> 8); else agac(b >> 8); }
  } else if (t === 3) kayik(((b >> 4) & 15) << 12, q);
  else {                                                 // ot kümesi, taş, patika izi
    k = q >> 16;
    if (k < 1) return;
    if (k > 4) k = 4;
    x = SX; y = SY;
    cizgi(x - k * 2, y, x - k * 3, y - k * 2, -1); cizgi(x, y, x, y - k * 3, -1); cizgi(x + k * 2, y, x + k * 3, y - k * 2, -1);
    yaz(y + 1, x - k * (2 + (b >> 8 & 7)), x + k * (2 + (b >> 11 & 7)), 0x7bdf7def);
  }
}
const RA = new Int32Array(NY), RB = new Int32Array(NY);  // satırların kameraya katkısı
export function kare() {                                 // bir kare çiz
  let a, b, i, j, k, m, ci, cj;
  kareNo++; hale = 0;
  kamera(); isik(); gok(); su();
  const x = S.x >> 16, y = S.y >> 16;
  ci = ara(GX, NX, x); cj = ara(GY, NY, y);
  ILK.fill(-1);
  for (i = 0; i < yn; i++) {                             // yapıyı kameraya yakın kenarının hücresine as
    const dx = x - (YX[i] >> 16), dy = y - (YY[i] >> 16);
    a = mutlak(dx); b = mutlak(dy);
    k = (a > b ? a + (b >> 1) : b + (a >> 1)) + 1; m = YR[i] < k ? YR[i] : k;
    a = ara(GY, NY, (YY[i] >> 16) + bol(dy * m, k)) * NX + ara(GX, NX, (YX[i] >> 16) + bol(dx * m, k));
    YS[i] = ILK[a]; ILK[a] = i;
  }
  for (j = 0; j < NY - 1; j++) { a = (GY[j] + GY[j + 1] << 15) - S.y; RA[j] = mf(a, kY); RB[j] = mf(a, sY); }
  for (a = 0; a < NX - 1; a++) {                         // uzaktan yakına: sütunlar, sonra satırlar
    i = a < ci ? a : NX - 2 - (a - ci);
    m = (GX[i] + GX[i + 1] << 15) - S.x;
    const za = mf(m, sY), xa = mf(m, kY), ra = (GX[i + 1] - GX[i] << 15) + (60 << 16);
    for (b = 0; b < NY - 1; b++) {
      j = b < cj ? b : NY - 2 - (b - cj);
      const z = za + RA[j], r = ra + (GY[j + 1] - GY[j] << 15);
      if (z < -r || mutlak(xa - RB[j]) > (z > 0 ? mf(z, kX) : 0) + r) continue;
      const h = j * NX + i;
      sv = 0; ln = 0;
      hucre(i, j, ci, cj, h);
      if (z > 5600 << 16) continue;
      const ozel = sv || ILK[h] >= 0;                    // hücrede yapı ya da sur var: sırala
      for (m = 0; m < sv; m += 6) sirala((SV[m + 2] >> 1) + (SV[m + 5] >> 1), -100 - m);
      for (m = ILK[h]; m >= 0; m = YS[m]) sirala(mf(YX[m] - S.x, sY) + mf(YY[m] - S.y, kY), -1 - m);
      for (let s = 0; s < 5; s++) {                      // 5 x 5 küçük nesne: ızgara sırası zaten doğru sıradır
        const q = h * 5 + (kY > 0 ? 4 - s : s);
        for (k = HIL[q + 1] - HIL[q], m = sY > 0 ? HIL[q + 1] - 1 : HIL[q]; k > 0; k--) {
          if (ozel) sirala(mf(NXX[m] - S.x, sY) + mf(NYY[m] - S.y, kY), m); else kucuk(m);
          m += sY > 0 ? -1 : 1;
        }
      }
      for (k = 0; k < ln; k++) { m = LN[k]; if (m <= -100) sur(-100 - m, 20 << 16); else if (m < 0) yapi(-1 - m); else kucuk(m); }
    }
  }
  martilar();
  if (H.kip >= 0) kanatlar();
}

// ================================================================ martılar, Hezarfen
function martilar() {
  for (let i = 0; i < 7; i++) {                          // Sarayburnu–Kız Kulesi arasında dönen martılar
    const h = karma(i * 77 + 5), t = S.zaman * (60 + (h & 63)) + h, r = 60 + (h >> 8 & 127);
    donus((1500 + (h >> 16 & 1023) << 16) + sn(t) * r, (-900 + (h >> 20 & 511) << 16) + ks(t) * r, (50 + (h >> 12 & 63)) << 16);
    if (!gorunur()) continue;
    izdus();
    let k = OL * 3 >> 16;
    if (k < 1) k = 1;
    if (k > 14) k = 14;
    const w = k * sn(S.zaman * 2600 + h) >> 17;
    cizgi(SX - k * 2, SY + w, SX - k, SY - (k >> 1) - w, -1); cizgi(SX - k, SY - (k >> 1) - w, SX, SY, -1);
    cizgi(SX, SY, SX + k, SY - (k >> 1) - w, -1); cizgi(SX + k, SY - (k >> 1) - w, SX + k * 2, SY + w, -1);
  }
}
// Kanat modeli metre cinsinden (sağa x, ileri y, yukarı z); sol kanat aynadır. Aynı model hem
// arkadan (kip 1) hem de Hezarfen'in gözünden (kip 0) çizilir; yalnız bakış yeri değişir.
export const H = { yat: 0, burun: 0, esneme: 0, kip: 1 };
let hU = 0, hY = 0, hZ = 0, hO = 0, hS = 0, hK = 0, hB = 0;
function h3(x, y, z) {                                   // yerel nokta -> PX,PY
  const X = mf(x, hK) + mf(z, hS), Z = mf(z, hK) - mf(x, hS) + mf(y, hB) + hZ;
  let d = hU + y;
  if (d < 16000) d = 16000;
  const o = bol(hO << 20, d >> 4) << 8;                  // nokta / metre
  PX[np] = 180 + (mf(X, o) >> 16); PY[np] = hY - (mf(Z, o) >> 16); np++;
}
const TU = [0, 150, 232, 258], TV = [130, 256, 176, 40]; // tüyün yarı biçimi: boyuna, enine (1/256)
function tuy(s, x, y, z, a, uz, en, t, kip) {            // tüy: dipten uca, a yönünde (0 dışa, 16384 geriye)
  const c = ks(a), n = -sn(a);
  np = 0;
  for (let i = 0; i < 8; i++) {
    const k = i < 4 ? i : 7 - i, u = k8(uz, TU[k]), v = i < 4 ? k8(en, TV[k]) : -k8(en, TV[k]);
    h3(s * (x + mf(u, c) - mf(v, n)), y + mf(u, n) + mf(v, c), z + mf(mf(u, u), H.esneme) - mf(u, 5000));
  }
  const ax = (PX[0] + PX[7]) >> 1, ay = (PY[0] + PY[7]) >> 1, bx = (PX[3] + PX[4]) >> 1, by = (PY[3] + PY[4]) >> 1;
  cokgen(8, yonBul(bx - ax << 6, ay - by << 6) * 8 + t, kip);
  if (t && mutlak(bx - ax) + mutlak(by - ay) > 24) cizgi(ax, ay, bx, by, -1);
}
// Kanat iskeleti: omuz, dirsek, bilek, uç (x, y, z; 1/64 m)
const ISKELET = [12, 6, 4, 62, 34, 14, 112, 46, 24, 196, 22, 32];
function kemik(u, k) {                                   // iskelet üzerinde 0..768 arası yer
  const i = u >> 8 > 2 ? 2 : u >> 8, a = ISKELET[i * 3 + k], b = ISKELET[i * 3 + 3 + k];
  return (a << 10) + (b - a) * (u - (i << 8)) * 4;
}
function sira(s, n, u0, u1, a0, a1, b0, b1, en, t, kip) { // bir sıra tüy: iskeletin u0..u1 arası
  for (let i = n; i >= 0; i--) {
    const u = u0 + bol((u1 - u0) * i, n), z = H.esneme * (u >> 7);
    tuy(s, kemik(u, 0), kemik(u, 1) - 3000, kemik(u, 2) + z, a0 + bol((a1 - a0) * i, n), b0 + bol((b1 - b0) * i, n), en, t, kip);
  }
}
function kiris(s, i, e) { h3(s * kemik(i << 8, 0), kemik(i << 8, 1) + e, kemik(i << 8, 2) + H.esneme * i * 2); }
// Kulenin şerefe korkuluğu: Hezarfen üstünde durur. y: üst kenarın orta satırı
function yay(y, k, n) {                                  // kubbe biçimli yay: ortada yüksek, yanlarda alçak
  np = 0;
  for (let i = -n; i <= n; i++) { PX[np] = 180 + i * 40; PY[np++] = y + (i * i * k >> 4); }
}
export function korkuluk(y) {
  yay(y, 14, 6); PX[np] = 420; PY[np++] = 640; PX[np] = -60; PY[np++] = 640; cokgen(np, 0, 3);       // üst taşlar, güneşte
  for (let i = -6; i < 7; i++) cizgi(180 + i * 34, y + (i * i * 11 >> 4), 180 + i * 41, y + 17 + (i * i * 20 >> 4), -1);
  yay(y + 17, 18, 6); PX[np] = 420; PY[np++] = 640; PX[np] = -60; PY[np++] = 640; cokgen(np, 8 * 6 + 5, 0); // iç yüz, gölgede
  for (let k = 1; k < 4; k++) {                          // taş sıraları
    yay(y + 17 + k * 24, 18 + k * 2, 6);
    for (let i = 1; i < 13; i++) { cizgi(PX[i - 1], PY[i - 1], PX[i], PY[i], -1); cizgi(PX[i - 1], PY[i - 1] + 1, PX[i], PY[i] + 1, -1); }
    for (let i = k & 1; i < 13; i += 2) for (let q = 0; q < 2; q++) cizgi(PX[i] + q, PY[i] - 24, PX[i] + q, PY[i], -1);
  }
}
function kanatlar() {
  const d = sn(S.zaman * 900) >> 4;
  let i, s;
  hS = sn(H.yat); hK = ks(H.yat); hO = S.odak; hY = S.cy;
  if (H.kip) { hU = 13 << 16; hZ = -340000; hB = 24000 + H.burun; } else { hU = 105000; hZ = -60000; hO = 170; hY += 150; hB = H.burun; }
  for (s = -1; s < 2; s += 2) {
    sira(s, 8, 470, 768, 14500, -1500, 100000, 128000, 9500, 4, 3); // uç telekleri: koyu, parmak parmak
    sira(s, 9, 20, 480, 17200, 15000, 84000, 104000, 10500, 3, 3);  // kol telekleri
    sira(s, 11, 30, 740, 17400, 5200, 52000, 62000, 10500, 1, 0);   // büyük örtü tüyleri
    sira(s, 11, 10, 700, 17000, 8000, 25000, 30000, 9500, 0, 0);    // küçük örtü tüyleri
    for (i = 0; i < 3; i++) {                            // ön kiriş, üstünde beyaz bir ışık çizgisi
      np = 0; kiris(s, i, 8000); kiris(s, i + 1, 8000); kiris(s, i + 1, 0); kiris(s, i, 0); cokgen(4, 0, 1);
    }
    for (i = 0; i < 3; i++) {
      np = 0; kiris(s, i, 3500); kiris(s, i + 1, 3500); kiris(s, i + 1, i > 1 ? 1000 : -5000); kiris(s, i, -5000);
      cokgen(4, 7, 1);
    }
  }
  if (!H.kip) return;
  const g = (a, b, c, e, y0, y1, des, kip) => { np = 0; h3(a, y0, y0 >> 5); h3(b, y0, y0 >> 5); h3(e, y1, y1 >> 5); h3(c, y1, y1 >> 5); cokgen(4, des, kip); };
  for (s = -1; s < 2; s += 2) {
    g(s * 2000, s * 14000, s * 3500, s * 16000, -88000, -118000, 7, 1);                          // çizmeler
    np = 0; h3(s * 12000, 15000, 7000); h3(s * 60000, 33000, 13000); h3(s * 60000, 25000, 12000); h3(s * 13000, 3000, 6000); cokgen(4, 0, 0); // kolluk
    np = 0; h3(s * 58000, 35000, 14000); h3(s * 68000, 37000, 14000); h3(s * 68000, 25000, 14000); h3(s * 58000, 24000, 14000); cokgen(4, 7, 1); // el
  }
  g(-13000, -3000, d - 36000, d - 12000, -28000, -93000, 65, 0);                                 // kaftanın üç eteği
  g(3000, 13000, d + 12000, d + 35000, -28000, -96000, 66, 0);
  g(-5000, 5000, -d - 13000, -d + 14000, -28000, -101000, 0, 0);
  g(-18500, 18500, -11500, 11500, 15000, -22000, 66, 0);                                          // sırt, çapraz kayışlar, kuşak
  np = 0; h3(-15000, 14000, 0); h3(9000, -20000, 0); h3(15000, 14000, 0); h3(-9000, -20000, 0);
  for (i = 0; i < 2; i++) { cizgi(PX[0] + i, PY[0], PX[1] + i, PY[1], -1); cizgi(PX[2] + i, PY[2], PX[3] + i, PY[3], -1); }
  g(-12500, 12500, -12500, 12500, -20000, -30000, 7, 1);
  np = 0; h3(0, 25000, 0); h3(0, 34000, 3000); h3(0, 45500, 3000);                               // ense, sarık, kavuk
  const o = hO * 5042 >> 16, x = PX[1], y = PY[1], X = PX[2], Y = PY[2], e = PX[0], f = PY[0];   // o: nokta / m
  elips(x, y - 1, o * 23 >> 6, o * 18 >> 6, 0, 1);
  daire(e, f, o * 9 >> 6, 70, 0); daire(X, Y, o * 11 >> 6, 69, 0);
  elips(x, y, o * 17 >> 6, o * 11 >> 6, 0, 0);
  for (i = -1; i < 2; i++) cizgi(x - (o * (12 - i * 2) >> 6), y + (o * (4 + i * 6) >> 6), x + (o * (10 + i * 3) >> 6), y + (o * (i * 7 - 5) >> 6), -1);
}

// ================================================================ başlık
// HEZARFEN: göğe gerilmiş bir şerit üstünde oyma büyük harfler. Harfler vuruşlardan oluşur:
// 0 dik gövde (x, yarı kalınlık), 1 ucu tırnaklı kol (x0, x1, y), 2 eğik gövde (üst x, alt x, yarı
// kalınlık), 3 karın (x, en, boy), 4 yarım eğik bacak, 5 düz ayak (x0, x1, y)
const HARFLER = ['#,(##D(#$,D;', '#,(#$,C%$,=;$,EQ', '%D+)$E&%$)IQ', '%8*%%8F)(.AB($0P(<NP', "#,(#&,=>'7E)(@MP", '#,(#$,C%$,=;', '#*%##H%#%+G)'];
let hX = 0;
function n2(a, b) { PX[np] = hX + (a * 13 >> 4); PY[np++] = hY + (b * 13 >> 4); }
function dort(a, b, c, d, y0, y1, ton) { np = 0; n2(a, y0); n2(b, y0); n2(d, y1); n2(c, y1); cokgen(4, ton, 1); }
function vurus(t, a, b, c) {
  let i, k;
  if (t === 0) {
    np = 0; n2(a - b - 4, 0); n2(a + b + 4, 0); n2(a + b, 3); n2(a + b, 45); n2(a + b + 4, 48); n2(a - b - 4, 48); n2(a - b, 45); n2(a - b, 3);
    cokgen(8, 7, 1);
    if (b > 3) dort(a - 3, a - 1, a - 3, a - 1, 4, 44, 0);
  } else if (t === 1) {
    dort(a, b, a, b, c - 2, c + 1, 7);
    k = b > a ? -7 : 7;
    np = 0; n2(b, c < 9 ? 0 : c - 9); n2(b, c > 39 ? 48 : c + 9); n2(b + k, c); cokgen(3, 7, 1);
  } else if (t === 2) {
    dort(a - c, a + c, b - c, b + c, 0, 48, 7);
    if (c > 3) { k = bol((b - a) * 4, 48); dort(a - 3 + k, a - 1 + k, b - 3 - k, b - 1 - k, 4, 44, 0); }
  } else if (t === 3) for (k = 0; k < 2; k++) {
    np = 0;
    for (i = 6; i >= -6; i--) n2(a + ((b - k * 10) * CK[i < 0 ? -i : i] >> 16), (c >> 1) - ((c >> 1) - k * 3) * (i < 0 ? -SK[-i] : SK[i]) / 65536 | 0);
    cokgen(13, k ? 0 : 7, 1);
  } else if (t === 4) dort(a - c, a + c, b - c, b + c, 26, 48, 7);
  else dort(a, b, a, b, c, c + 3, 7);
}
export function baslik(y) {
  let i, k;
  for (i = -1; i < 2; i += 2) {                          // şeridin arkaya kıvrılan uçları
    const u = 180 + i * 176, v = 180 + i * 128, w = 180 + i * 150;
    np = 0; PX[0] = u; PY[0] = y + 26; PX[1] = v; PY[1] = y + 20; PX[2] = v; PY[2] = y + 74; PX[3] = u; PY[3] = y + 80; PX[4] = u - i * 14; PY[4] = y + 53;
    cokgen(5, 66, 3);
    np = 3; PX[0] = w; PY[0] = y + 62; PX[1] = v; PY[1] = y + 61; PX[2] = v; PY[2] = y + 74; cokgen(3, 7, 1);
  }
  for (i = -5; i < 5; i++) {                             // kubbe gibi hafif bombeli gövde
    const a = 180 + i * 30, p = y + (i * i * 9 >> 4), q = y + ((i + 1) * (i + 1) * 9 >> 4);
    PX[0] = a; PY[0] = p; PX[1] = a + 30; PY[1] = q; PX[2] = a + 30; PY[2] = q + 50; PX[3] = a; PY[3] = p + 50; cokgen(4, 0, 1);
    for (k = 0; k < 4; k++) { const o = k < 2 ? k * 3 : 44 + k * 2 + (k & 1); cizgi(a, p + o, a + 30, q + o, -1); }
  }
  cizgi(30, y + 14, 30, y + 64, -1); cizgi(330, y + 14, 330, y + 64, -1);
  hX = 38;
  for (i = 0; i < 8; i++) {                              // H E Z A R F E N
    const s = HARFLER[i === 6 ? 1 : i === 7 ? 6 : i], g = hX + 16 - 180;
    hY = y + 6 + (g * g * 9 >> 4) / 900 | 0;
    for (k = 0; k < s.length; k += 4) vurus(rk(s, k), rk(s, k + 1), rk(s, k + 2), rk(s, k + 3));
    hX += i === 5 ? 31 : i === 1 || i === 6 ? 34 : 37;
  }
}

// ---- sınama için içeriye kapılar
export const ic = { cami, kule, kamera, isik, ev, cerceve, daire, bulut, damga, gemi, kanatlar, korkuluk, cokgen, PX, PY, baslik };
