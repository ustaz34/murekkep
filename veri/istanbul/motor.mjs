// Hezarfen motoru: 1632 İstanbul'unu 360 x 512 noktalık, 1 bitlik ekrana oyma baskı (gravür)
// gibi çizer. Kurallar Mürekkep makinesininkiyle aynıdır: yalnız 32 bit işaretli tam sayı;
// kesirler 16.16; mf(x, y) = (x * y) >> 16 tek 64 bitlik işlemdir; kayan nokta yoktur.
// Kod, Kalem'e satır satır çevrilebilsin diye bilerek sade yazılmıştır: büyük harfle başlayan
// adlar geneldir, küçük harfle başlayanlar yereldir, seç(k, a, b) Kalem'de olmayan ?: yerinedir.
import { ALFABE, SÜTUN, DİZEK, HARİTA, YAPILAR, CAMİLER, KULELER, ŞEKİLLER, SURLAR, SEMTLER, SICAK, UFUK } from './dunya.mjs';

export const EN = 360, BOY = 512, SATIR = 12;
export const E = new Int32Array(SATIR * BOY);            // ekran: 1 = mürekkep, düşük bit solda

// ================================================================ sayılar
export function mf(x, y) { return (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0; }
export function bol(a, b) { return (a / b) | 0; }
export function seç(k, a, b) { return k ? a : b; }
export function mutlak(a) { return a < 0 ? -a : a; }
// Sinüs dizisi sisteminkinin (kaynak/sayilar.kalem) aynısıdır: tam tur 4096 öge, 16.16.
const Sinüs = new Int32Array(4096);
for (let i = 0; i < 1025; i++) {
  const x = i << 6, k = mf(x, x), s = mf(x, 102944 - mf(k, 42336 - mf(k, 5210 - mf(k, 282))));
  Sinüs[i] = Sinüs[2048 - i] = s; Sinüs[2048 + i] = Sinüs[4096 - i & 4095] = -s;
}
export function sn(a) { return Sinüs[a >> 4 & 4095]; }   // açılarda tam tur 65536
export function ks(a) { return Sinüs[(a >> 4) + 1024 & 4095]; }
export function karma(a) {
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d);
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39);
  return a ^ (a >>> 15);
}
// Kalem'de dizi bir adrestir. işaret(A, i): A'nın i. sözcüğünün adresi; A[p + 3], Kalem'de p[3] olur
// ve genel diziye erişmekten ucuzdur. kaydır: tek komutluk blok kopyası.
function işaret(A, i) { return i; }
function kaydır(A, hedef, kaynak, n) { A.copyWithin(hedef, kaynak, kaynak + n); }
function boyaSöz(A, i, v, n) { if (n > 0) A.fill(v, i, i + n); }
function rk(s, i) { const c = s.charCodeAt(i); return c - 35 - (c > 92 ? 1 : 0); } // veri dizilerindeki rakam: 0..90

// ================================================================ tarama
// Gravürün tonları koşut çizgilerdir: 16 yön x 8 ton x 64 evre, her öge 32 noktalık bir sözcük.
// des = yön * 8 + ton; ton 0 kâğıt, 7 düz mürekkep, arası sıklaşan ve kalınlaşan çizgiler.
const T = new Int32Array(8192), TA = new Int32Array(128), TB = new Int32Array(128);
const ARALIK = [8, 8, 6, 4, 3, 4, 3, 8], KALINLIK = [0, 1, 1, 1, 1, 2, 2, 8];
function tarama() {
  for (let d = 0; d < 128; d++) {
    const t = d & 7, k = KALINLIK[t] << 16, r = ARALIK[t];
    let x = sn(d >> 3 << 11), y = ks(d >> 3 << 11), b = mutlak(x);
    if (mutlak(y) > b) b = mutlak(y);
    x = bol(bol(x << 8, b >> 8), r); y = bol(bol(y << 8, b >> 8), r);
    TA[d] = x << 5; TB[d] = y;
    for (let f = 0; f < 64; f++) {
      let w = 0, g = (f << 10) + bol(32768, r);
      for (let i = 0; i < 32; i++) { if ((g & 65535) * r < k) w |= 1 << i; g += x; }
      T[(d << 6) + f] = ~w;
    }
  }
}

// ================================================================ satır koşuları
function koşu(y, a, b, p) {                              // y satırında a..b arasına p desenini ekle
  if (a < 0) a = 0;
  if (b >= EN) b = EN - 1;
  if (a > b || y >>> 9) return;
  const s = işaret(E, y * SATIR), m = p & (-1 << a), n = -1 >>> ~b, i = a >> 5, j = b >> 5;
  if (i === j) { E[s + i] |= m & n; return; }
  E[s + i] |= m;
  for (let k = i + 1; k < j; k++) E[s + k] |= p;
  E[s + j] |= p & n;
}
export function çizik(xa, ya, xb, yb, kes) {             // kes: 32 bitlik kesik çizgi deseni
  let x = xa, q = ya, a, b;
  if (ya > yb) { xa = xb; xb = x; ya = yb; yb = q; }
  const dx = xb - xa, dy = yb - ya;
  if (yb < 0 || ya >= BOY || dy > 4000 || mutlak(dx) > 4000) return;
  if (dy === 0) { if (dx < 0) koşu(ya, xb, xa, kes); else koşu(ya, xa, xb, kes); return; }
  const m = bol(dx << 16, dy);
  x = (xa << 16) + 32768;
  if (mutlak(dx) <= dy) {                                // dik: satır başına bir nokta
    if (ya < 0) { x -= m * ya; ya = 0; }
    if (yb >= BOY) yb = BOY - 1;
    let s = işaret(E, ya * SATIR);
    for (let y = ya; y <= yb; y++) {
      q = x >> 16;
      if (q >= 0 && q < EN && kes >> y & 1) E[s + (q >> 5)] |= 1 << q;
      x += m; s += SATIR;
    }
    return;
  }
  x += m >> 1;                                           // yatık: satır başına bir koşu
  const içte = ya >= 0 && yb < BOY && (xa | xb) >= 0 && xa < EN && xb < EN;
  let s = işaret(E, ya * SATIR);
  for (let y = ya; y <= yb; y++) {
    q = x >> 16;
    if (y === yb) q = xb + seç(m > 0, 1, -1);
    a = xa; b = q - 1;
    if (m < 0) { a = q + 1; b = xa; }
    if (içte && a >> 5 === b >> 5) E[s + (a >> 5)] |= (2 << b) - (1 << a) & kes; else koşu(y, a, b, kes);
    xa = q; x += m; s += SATIR;
  }
}

// ================================================================ çokgen
// Köşeler PX, PY'ye dizilir (N tane), oyma() çizer ve N'yi sıfırlar. Çokgen y-tekdüze olmalıdır:
// iki zincire ayrılır, her zincir satır başına kenarın kapladığı [lo, hi] aralığını K'ye yazar.
// Dış çizgi bu aralıktır; ayrıca çizgi çizmek gerekmez.
const PX = new Int32Array(64), PY = new Int32Array(64), K = new Int32Array(4 * BOY + 4);
let N = 0;
// kip: 0 dış çizgili, 1 çizgisiz, 2 saydam (yalnız mürekkep ekler), 3 dış çizgili + beyaz hale,
// 4 yalnız iç (üst üste binen yumakların ortak dış çizgisi böyle kalır)
function zincir(k, u, yön, n, alt) {                     // tepedeki u köşesinden alt satıra inen kenarlar; k: 0 sol, 2 sağ
  let xa = PX[u], ya = PY[u], lo = xa, hi = xa, p = işaret(K, ya * 4 + k);
  do {
    u += yön;
    if (u === n) u = 0;
    if (u < 0) u = n - 1;
    const xb = PX[u], yb = PY[u];
    if (yb < ya) break;
    if (yb === ya) { if (xb < lo) lo = xb; if (xb > hi) hi = xb; }
    else if (yb >= 0) {
      const m = bol(xb - xa << 16, yb - ya);
      let e = (xa << 16) + 32768 + (m >> 1), q;
      if (ya < 0) { e -= m * ya; xa = e - m >> 16; ya = 0; lo = xa; hi = xa; p = işaret(K, k); }
      let son = p + (yb - ya) * 4;
      if (yb >= BOY) son = işaret(K, BOY * 4);
      if (m >= 0) while (p < son) {
        q = e >> 16;
        if (q > hi) hi = q - 1;
        K[p] = lo; K[p + 1] = hi; lo = q; hi = q; e += m; p += 4;
      } else while (p < son) {
        q = e >> 16;
        if (q < lo) lo = q + 1;
        K[p] = lo; K[p + 1] = hi; lo = q; hi = q; e += m; p += 4;
      }
      if (yb >= BOY) return;
      lo = xb; hi = xb;
    }
    xa = xb; ya = yb;
  } while (ya < alt);
  K[p] = lo; K[p + 1] = hi;
}
export function oyma(des, kip) {
  const n = N;
  let u = 0, x = PX[0], y = PY[0], alt = y, üst = y, sol = x, sağ = x;
  N = 0;
  for (let i = 1; i < n; i++) {
    x = PX[i]; y = PY[i];
    if (y < üst) { üst = y; u = i; }
    if (y > alt) alt = y;
    if (x < sol) sol = x;
    if (x > sağ) sağ = x;
  }
  if (alt < 0 || üst >= BOY || sağ < 0 || sol >= EN) return;
  let i = u + 1, j = u - 1;                              // tepenin hangi komşusu solda?
  if (i === n) i = 0;
  if (j < 0) j = n - 1;
  x = PX[u];
  y = (PX[i] - x) * (PY[j] - üst) - (PX[j] - x) * (PY[i] - üst);
  if (!y) y = PX[i] - PX[j];
  i = seç(y > 0, 2, 0);
  zincir(i, u, 1, n, alt); zincir(2 - i, u, -1, n, alt);
  const çizgili = kip === 0 || kip > 2, taş = sol < 0 || sağ >= EN, tn = des & 7, doku = tn > 0 && tn < 7;
  const ex = TA[des], ey = TB[des], h = işaret(T, des << 6);
  let son = alt, p = seç(tn, 0, -1);                     // p: desenin kâğıt kalan noktaları
  y = üst;
  if (çizgili) {                                         // ilk ve son satırın içi yoktur
    if (y >= 0) K[y * 4 + 1] = 9999;
    if (son < BOY) K[son * 4 + 1] = 9999;
  }
  if (y < 0) y = 0;
  if (son >= BOY) son = BOY - 1;
  let l = işaret(K, (y - 1) * 4), s = işaret(E, (y - 1) * SATIR), f = ey * (y - 1);
  for (let i = y; i <= son; i++) {
    f = f + ey | 0; l += 4; s += SATIR;
    let a = K[l], d = K[l + 3], b = a, c = d;
    if (çizgili) { b = K[l + 1] + 1; c = K[l + 2] - 1; }
    if (taş) { if (a < 0) a = 0; if (b < 0) b = 0; if (c >= EN) c = EN - 1; if (d >= EN) d = EN - 1; }
    if (a > d) continue;
    const w = a >> 5;
    if (w === d >> 5) {                                  // tek sözcük: içi ve çizgisi bir yazmada
      let m = (2 << d) - (1 << a) | 0, q = m;
      if (çizgili) {
        q = 0;
        if (b <= c) q = (2 << c) - (1 << b) | 0;
        if (kip === 4) m = q;
        if (kip === 3) E[s + w] &= ~(m << 1 | m >>> 1);
      }
      if (doku) p = T[h + (f + ex * w >> 10 & 63)];
      if (kip === 2) E[s + w] |= m & ~p; else E[s + w] = (E[s + w] | m) ^ q & p;
    } else {
      if (kip === 3) {                                   // hale: iki yanda birer nokta kâğıt
        if (a > 0) E[s + (a - 1 >> 5)] &= ~(1 << a - 1);
        E[s + (d + 1 >> 5)] &= ~(1 << d + 1);
      }
      if (çizgili) {
        if (kip !== 4) {
          if (b > c) koşu(i, a, d, -1);
          else if (b - a + d - c > 9) { koşu(i, a, b - 1, -1); koşu(i, c + 1, d, -1); }
          else {
            for (let x = a; x < b; x++) E[s + (x >> 5)] |= 1 << x;
            for (let x = d; x > c; x--) E[s + (x >> 5)] |= 1 << x;
          }
        }
        a = b; d = c;
      }
      if (a <= d) {                                      // önce ara sözcükler, sonra iki uç
        const z = d >> 5;
        let k = a >> 5, m = -1 << a, g = f + ex * k | 0, t = 0;
        if (kip === 2) t = -1;
        if (doku) for (let j = k + 1; j < z; j++) { g = g + ex | 0; E[s + j] = E[s + j] & t | ~T[h + (g >> 10 & 63)]; }
        else boyaSöz(E, s + k + 1, ~p, z - k - 1);
        for (;;) {
          if (k === z) m &= (2 << d) - 1;
          if (doku) p = T[h + (f + ex * k >> 10 & 63)];
          if (kip === 2) E[s + k] |= m & ~p; else E[s + k] = (E[s + k] | m) ^ m & p;
          if (k === z) break;
          k = z; m = -1;
        }
      }
    }
  }
}
const CK = new Int32Array(25), SK = new Int32Array(25);  // 24'te bir turluk kosinüs, sinüs
function seyreklik(r) { return seç(r < 6, 3, seç(r < 15, 2, 1)); } // küçük daire az köşeyle çizilir
function yuvarlak(x, y, a, b, des, kip) {
  const adım = seyreklik(a);
  for (let i = 0; i < 24; i += adım) { PX[N] = x + (CK[i] * a + 32768 >> 16); PY[N++] = y - (SK[i] * b + 32768 >> 16); }
  oyma(des, kip);
}
function kırık(kes) { for (let i = 1; i < N; i++) çizik(PX[i - 1], PY[i - 1], PX[i], PY[i], kes); N = 0; }
function önden() {                                       // ekrandaki dönüş yönü: önü bize mi dönük?
  let a = 0;
  const x = PX[0], y = PY[0];
  for (let i = 1; i < N - 1; i++) a = a + Math.imul(PX[i] - x, PY[i + 1] - y) - Math.imul(PX[i + 1] - x, PY[i] - y) | 0;
  return a > 0;
}

// ================================================================ kamera
// Eğim, gerçek dönme değil mercek kaydırmasıdır: oymacıların yaptığı gibi düşeyler hep koşut kalır.
export const S = { x: 0, y: 0, z: 0, yön: 0, eğim: 0, yat: 0, odak: 400, cy: 220, zaman: 0 };
const YAKIN = 3 << 16;
let Vx = 0, Vy = 0, Vz = 0, Sx = 0, Sy = 0, Ölçek = 0;   // son dönüşüm, izdüşüm, nokta/metre
let Ys = 0, Yk = 0, Rs = 0, Rk = 0, Açık = 0;            // yön ve yatış sinüsleri; yarım görüş açısı
let Ufuk = 0, Eğik = 0, Yatay = 0;                       // ufuk satırı, eğimi; ufka koşut tarama yönü
function kamera() {
  Ys = sn(S.yön); Yk = ks(S.yön); Rs = sn(S.yat); Rk = ks(S.yat);
  Açık = bol(192 << 16, S.odak);
  Eğik = -bol(Rs << 8, Rk >> 8);
  Ufuk = S.cy + bol((S.eğim >> 4) * S.odak, Rk >> 4);
  Yatay = (1024 - S.yat >> 11 & 15) * 8;
}
function dönüş(x, y, z) {                                // dünya -> kamera: Vx sağa, Vy yukarı, Vz ileri
  const s = Ys, k = Yk, t = Rs, u = Rk;
  x -= S.x; y -= S.y;
  Vz = mf(x, s) + mf(y, k);
  x = mf(x, k) - mf(y, s); z -= S.z + mf(S.eğim, Vz);
  Vx = mf(x, u) - mf(z, t);
  Vy = mf(x, t) + mf(z, u);
}
function izdüş() {
  Ölçek = bol(S.odak << 22, Vz >> 10);
  Sx = 180 + (mf(Vx, Ölçek) + 32768 >> 16);
  Sy = S.cy - (mf(Vy, Ölçek) + 32768 >> 16);
}
function görünür() { return Vz > YAKIN * 4 && mutlak(Vx) >> 2 < Vz && mutlak(Vy) >> 2 < Vz; }

// ---------------------------------------------------------------- kırpmalı 3B yüz
const C = new Int32Array(96), D = new Int32Array(96);
let Nk = 0;
function köşek(x, y, z) { C[Nk] = x; C[Nk + 1] = y; C[Nk + 2] = z; Nk += 3; }
function köşe(x, y, z) { dönüş(x, y, z); köşek(Vx, Vy, Vz); }
function düzlem(p, i) {                                  // p. kırpma düzlemine uzaklık
  if (p === 0) return C[i + 2] - YAKIN;
  const v = C[i + (p > 2 ? 1 : 0)] >> 3;
  return p & 1 ? C[i + 2] - v : C[i + 2] + v;
}
function yüz(des, kip) {
  let n = Nk, kes = 0, i, m;
  Nk = 0;
  for (i = 0; i < n; i += 3) {
    m = C[i + 2];
    if (m < YAKIN || mutlak(C[i]) >> 3 > m || mutlak(C[i + 1]) >> 3 > m) kes = 1;
  }
  if (kes) for (let p = 0; p < 5; p++) {                 // Sutherland–Hodgman
    let j = n - 3, dj = düzlem(p, j);
    m = 0;
    for (i = 0; i < n; i += 3) {
      const di = düzlem(p, i);
      if ((di ^ dj) < 0) {
        const t = bol(dj >> 12 << 14, dj - di >> 12) << 2;
        for (let k = 0; k < 3; k++) D[m++] = C[j + k] + mf(C[i + k] - C[j + k], t);
      }
      if (di >= 0) for (let k = 0; k < 3; k++) D[m++] = C[i + k];
      j = i; dj = di;
    }
    n = m;
    if (n < 9) return;
    for (i = 0; i < n; i++) C[i] = D[i];
  }
  for (i = 0; i < n; i += 3) {
    Vx = C[i]; Vy = C[i + 1]; Vz = C[i + 2];
    if (Vz < 65536) Vz = 65536;
    izdüş(); PX[N] = Sx; PY[N++] = Sy;
  }
  oyma(des, kip);
}

// ================================================================ nesne çerçevesi
// Her nesne, taban noktasının ekrandaki yeri ve metre başına nokta sayısıyla kurulan düz bir
// çerçevede çizilir: p2 (sağa a, yukarı b metre) ve yön verilmişse p3 (ileri u, yana v, yukarı b).
// Yakından bakılmadıkça gerçek perspektiften ayırt edilmez; çok daha ucuzdur.
let Ox = 0, Oy = 0, Os = 0, Rx = 0, Ry = 0, Bx = 0, By = 0, Yas = 0, Fs = 0, Fk = 0; // Yas: yere bakış eğimi
let Işık = 0, Sağda = 0, Gx = 0, Kenar = 0;              // ışığın görüşe göre yönü, gölgeli yan, gölge sınırı; oyma kipi
const GÜN = 42780, ANIT = 209715, EVLER = 111411, DAĞ = 117965; // güneş 235° (ikindi); büyütmeler: anıt 3,2, ev 1,7, arazi 1,8
function kur(x, y, s, e) { Ox = Bx = x; Oy = By = y; Os = s; Yas = e; Rx = mf(s, Rk); Ry = -mf(s, Rs); }
function yerleş(x, y, z, büyüt) {                        // çok yakınsa 0
  dönüş(x, y, z);
  if (Vz < 8 << 16) return 0;
  izdüş();
  let e = bol(S.z - z, Vz >> 16);
  if (e > 46000) e = 46000;
  if (e < -16000) e = -16000;
  kur(Sx, Sy, mf(Ölçek, büyüt), e);
  return 1;
}
function p2(a, b) {
  const n = N;
  PX[n] = Ox + (mf(a, Rx) + mf(b, Ry) + 32768 >> 16);
  PY[n] = Oy + (mf(a, Ry) - mf(b, Rx) + 32768 >> 16);
  N = n + 1;
}
function p3(u, v, b) { p2(mf(u, Fs) + mf(v, Fk), b + mf(mf(u, Fk) - mf(v, Fs), Yas)); }
function döndür(yön) { Fs = sn(yön); Fk = ks(yön); }
function eksen(u, v) { Ox = Bx; Oy = By; p3(u, v, 0); N = 0; Ox = PX[0]; Oy = PY[0]; }
function boy(m) { return mf(m, Os) >> 16; }              // metre -> nokta
function ışık(yön) {                                     // dönel gövdeler için gölge sınırı
  Işık = yön & 65535;
  Sağda = seç(Işık > 32768, 1, -1);
  Gx = ks(Işık);
  if (Gx > 36000) Gx = 36000;
  if (Gx < -40000) Gx = -40000;
  Gx *= -Sağda;
}

// ---------------------------------------------------------------- şekiller (uret/sekiller.py)
// Art arda çokgenler ve kırık çizgiler: köşe sayısı (+30 çizgisiz, +60 kırık çizgi), tarama, köşeler
const KAYIK = 3, İNSAN = 4, SANCAK = 6, SERVİ = 7, AĞAÇ = 8, MARTI = 9, BEDEN = 10, BAŞ = 11, KORKULUK = 12, ŞEKİL = 13; // 0 kalyon, 1 kadırga, 2 su kemeri
const KESİK = [-1, 0x55555555, 0x77777777];
const ŞEK = new Int32Array(2000), ŞB = new Int32Array(24); // bütün şekiller, sayıya çevrilmiş (-30..60); her birinin başı
function şekil(no, a, b, uzak) {                         // a, b: yatay ve düşey birim (16.16 m)
  let p = işaret(ŞEK, ŞB[no]);
  const son = işaret(ŞEK, ŞB[no + 1]);
  while (p < son) {
    let n = ŞEK[p] + 30, d = ŞEK[p + 1] + 30, kip = seç(n > 30, 1, 0);
    const çizgi = n > 60;
    n %= 30; p += 2;
    for (; n > 0; n--) { p2(ŞEK[p] * a, ŞEK[p + 1] * b); p += 2; }
    if (çizgi) { if (d && uzak) N = 0; else kırık(KESİK[d]); continue; }
    if (uzak) { kip = 1; if ((d & 7) > 2) d = 7; }
    oyma((d >> 3) * 16 + (d & 7), kip);
  }
}

// ---------------------------------------------------------------- dönel gövdeler: kubbe, minare, kule
function halka(r, z, h, i, j, adım) { for (; i <= j; i += adım) p2(mf(CK[i], r), z + mf(SK[i], h)); }
function kubbe(r, z, h, ton) {                           // r yarıçap, z taban, h yükseklik
  const k = boy(r), e = mf(r, Yas), y = r * Sağda, g = mf(r, Gx), adım = seyreklik(k);
  halka(r, z, h, 0, 12, adım);
  if (k < 2) { oyma(7, 1); return; }
  if (boy(e) > 0) halka(r, z, e, 12 + adım, 23, adım);
  oyma(0, Kenar);
  if (k > 2) hilal(y, g, z, h, adım, ton);
  if (k > 7) hilal(y, g + (y - g >> 1), z, h, adım, ton + 2);
}
function hilal(y, g, z, h, adım, ton) {                  // gölge hilali, ufka koşut çizgilerle
  let i;
  for (i = 6; i >= 0; i -= adım) p2(mf(CK[i], y), z + mf(SK[i], h));
  for (i = 0; i < 6; i += adım) p2(mf(CK[i], g), z + mf(SK[i], h));
  oyma(Yatay + ton, 2);
}
function dilim(r0, z0, r1, z1, ton) {                    // koni ya da silindir: altta r0, üstte r1
  const k = boy(seç(r0 > r1, r0, r1)), e = mf(r0, Yas), adım = seyreklik(k * 3 >> 2);
  p2(-r1, z1); p2(r1, z1);
  if (k > 2 && boy(e) > 0) for (let i = 24; i >= 12; i -= adım) p2(mf(CK[i], r0), z0 + mf(SK[i], e));
  else { p2(r0, z0); p2(-r0, z0); }
  if (k < 1 || ton === 7) { oyma(7, Kenar); return; }
  oyma(0, Kenar);
  if (k < 2 || !ton) return;
  kuşak(Gx, r0, z0, r1, z1, ton);
  if (k > 5) kuşak(Sağda * 50000, r0, z0, r1, z1, ton + 1);
}
function kuşak(g, r0, z0, r1, z1, ton) {                 // gövdenin gölgeli yanı: g'den kenara, düşey çizgiler
  const y = Sağda << 16, e = seç(Yas > 0, mf(r0, Yas), 0);
  p2(mf(g, r1), z1); p2(mf(y, r1), z1); p2(mf(y, r0), z0);
  if (boy(e) > 1) p2(mf(g + y >> 1, r0), z0 - mf(e, 51200));
  p2(mf(g, r0), z0 - mf(e, seç(mutlak(g) > 45000, 38400, 60416)));
  oyma((Yatay + 64 & 127) + ton, 2);
}
function çubuk(z0, z1, k) {                              // k nokta kalınlığında düşey çizgi
  p2(0, z1); p2(0, z0); N = 0;
  for (let i = 0; i < k; i++) çizik(PX[0] + i, PY[0], PX[1] + i, PY[1], -1);
}
function minare(h, şerefe) {
  let z = mf(h, 14336), r = 117760, w = boy(r * 2);
  const külah = mf(h, 52480);
  if (w < 3) {                                           // uzakta: bir iki nokta kalınlığında, beyaz haleli çizgi
    w = seç(w < 2, 1, 2);
    p2(0, h); p2(0, 0);
    PX[2] = PX[1] + w; PY[2] = PY[1]; PX[3] = PX[0] + w; PY[3] = PY[0]; PX[0]--; PX[1]--; N = 4; oyma(0, 1);
    çubuk(0, külah, w); çubuk(külah, h, 1);
    if (boy(h) > 13) for (; şerefe; şerefe--) { p2(0, mf(h, 54272 - şerefe * 8448)); N = 0; koşu(PY[0], PX[0] - 1, PX[0] + w, -1); }
    return;
  }
  dilim(180000, 0, 147000, z, 3);
  for (; şerefe; şerefe--) {
    const s = mf(h, 54272 - şerefe * 8448), g = r + (r >> 1) + (r >> 2), d = mf(h, 1280);
    dilim(r, z, r, s, 3); dilim(r, s - d, g, s, 4); dilim(g, s, g, s + d, 1);
    z = s + d; r = mf(r, 57856);
  }
  dilim(r, z, r, külah, 3); dilim(r + (r >> 2), külah, 0, mf(h, 63232), 5); çubuk(mf(h, 62976), h, 1);
}

// ---------------------------------------------------------------- kutu gövdeler ve evler
function duvar(yön) {                                    // duvarın tonu: normali ile ışık arasındaki açıdan
  yön = yön - Işık & 65535;
  if (yön > 32768) yön = 65536 - yön;
  return seç(yön < 13000, 0, seç(yön < 19000, 1, seç(yön < 25000, 3, 4)));
}
function kos(i, u, a, b, z) { p3(u + seç(i + 1 & 2, -a, a), seç(i & 2, -b, b), z); } // kutunun i. köşesi
function gövde(u, a, b, z0, z1, yön, sıra) {             // u: eksen boyunca kayma; a, b yarı boylar; sıra: pencere
  let i;
  if (Yas > 0 && sıra !== 2) { for (i = 0; i < 4; i++) kos(i, u, a, b, z1); oyma(0, Kenar); }
  for (i = 0; i < 4; i++) {
    kos(i + 1, u, a, b, z1); kos(i, u, a, b, z1); kos(i, u, a, b, z0); kos(i + 1, u, a, b, z0);
    if (!önden()) { N = 0; continue; }
    const ton = duvar(yön + (i + 1 << 14)), xa = PX[3], ya = PY[3], xb = PX[2], yb = PY[2], h = ya - PY[0];
    oyma((Yatay + seç(ton > 2, 40, 64) & 127) + ton, Kenar);
    if (!sıra || h < 6) continue;
    const g = mutlak(xb - xa) + (mutlak(yb - ya) >> 1), w = h >> 4, q = seç(h > 40, 1, 0);
    let n = bol(seç(i & 1, b, a), 180000);
    if (n > bol(g, 5)) n = bol(g, 5);
    for (let k = 1; k < n * 2; k += 2) for (let r = 1; r < sıra * 2; r += 2) { // pencereler
      const x = xa + bol((xb - xa) * k, n * 2), y = ya + bol((yb - ya) * k, n * 2) - bol(h * r, sıra * 2);
      for (let j = 0; j <= w; j++) koşu(y - j, x - q, x + q, -1);
    }
  }
}
function ev(yön, b) {                                    // yön: görüşe göre; b: biçim bitleri
  const w = 9 + (b & 3) << 15, d = 13 + (b >> 2 & 3) << 15, h = 9 + (b >> 4 & 3) * 3 << 15, c = h + 163840, r = d - (w >> 1) - (w >> 2), pk = boy(d * 2);
  let i;
  döndür(yön); Kenar = seç(pk > 9, 0, 1);
  for (i = 0; i < 4; i++) if (duvar(yön + (i + 1 << 14)) > 2) { // yere düşen gölge: sola ve arkaya
    kos(i, 0, d, w, 0); kos(i + 1, 0, d, w, 0);
    for (let k = 1; k >= 0; k--) { PX[N] = PX[k] - boy(c); PY[N] = PY[k] - boy(mf(c, Yas) >> 1); N++; }
    oyma(3, 2);
  }
  gövde(0, d, w, -131072, h, yön, 2);
  for (i = 0; i < 4; i++) {                              // kırma çatı
    const g = duvar(yön + (i + 1 << 14)) > 2;
    kos(i + 1, 0, r, 0, c); kos(i, 0, r, 0, c); kos(i, 0, d + 65536, w + 65536, h); kos(i + 1, 0, d + 65536, w + 65536, h);
    if (önden()) oyma(seç(i & 1, 48, 0) + seç(pk < 10, seç(g, 7, 0), seç(g, 5, 3)), 0);
    N = 0;
  }
}

// ================================================================ mühürler
// Küçük evler, serviler ve ağaçlar yukarıdaki işlevlerle bir kez çizilip saklanır; oyunda
// satır başına on küsur komutla basılır. Mühür: 32 satır x (maske, mürekkep).
const MB = 32, MS = 64, MÜHÜR = 768, Mh = new Int32Array(MÜHÜR * MS), ME = new Int32Array(MÜHÜR * 3); // ME: taban sütunu, boy, sağdaki boşluk
const BOYLAR = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22], Boyu = new Int32Array(24), BAKIŞ = [2600, 11000, 24000]; // 15 m'lik evin nokta boyları
let Mn = 0;
function bitki(tür, b) {                                 // tür 1 servi, 2 ağaç (çınar)
  if (tür === 1) şekil(SERVİ, 24000 + (b & 7) * 1500, 19000 + (b & 15) * 1100, boy(131072) < 2);
  else şekil(AĞAÇ, 28000 + (b & 3) * 5000, 23000 + (b & 3) * 4000, boy(131072) < 2);
}
function mühürle(tür, a, b, s, e) {                      // iki zemine çiz: değişmeyen nokta nesnenindir
  const n = işaret(Mh, Mn * MS), k = işaret(ME, Mn * 3);
  let y, m = 0, h = MB, sol = 0, g;
  for (g = 0; g < 2; g++) {
    for (y = 0; y < MB; y++) E[y * SATIR] = -g;
    kur(16, 28, s, e);
    if (tür) bitki(tür, b); else ev(a, b);
    for (y = 0; y < MB; y++) {
      if (g) { Mh[n + y * 2] = ~(Mh[n + y * 2 + 1] ^ E[y * SATIR]); m |= Mh[n + y * 2]; }
      else Mh[n + y * 2 + 1] = E[y * SATIR];
    }
  }
  while (sol < 31 && !(m >> sol & 1)) sol++;
  for (y = 0; y < MB && !Mh[n + y * 2]; y++) h--;
  for (y = 0; y < MS; y++) Mh[n + y] >>>= sol;
  m >>>= sol; g = 0;
  while (m) { m >>>= 1; g++; }
  ME[k] = 16 - sol; ME[k + 1] = h; ME[k + 2] = 32 - g; Mn++;
}
function mühürler() {
  let i, a, y;
  Rk = 65536; Rs = 0; Yatay = 0; ışık(25000);
  for (i = 0; i < 14; i++) for (y = 0; y < 3; y++) for (a = 0; a < 16; a++) mühürle(0, a << 12, a * 37 + i * 5 & 63, bol(BOYLAR[i] << 16, 15), BAKIŞ[y]);
  i = 0;
  for (a = 0; a < 24; a++) { if (i < 13 && BOYLAR[i + 1] <= a) i++; Boyu[a] = i; }
  for (a = 1; a < 3; a++) for (i = 0; i < 20; i++) for (y = 0; y < 2; y++) mühürle(a, 0, y * 3, bol(i + 3 << 16, 27), 6000);
}
function bas(n, x, y) {                                  // mührü taban noktası (x, y)'ye bas
  const k = işaret(ME, n * 3);
  let h = ME[k + 1], o = işaret(Mh, n * MS + (MB - h) * 2);
  x -= ME[k]; y -= h - 4;
  const w = x >> 5, b = x & 31, t = 32 - b;
  if (w < -1 || w >= SATIR || y >= BOY) return;
  if (y < 0) { o -= y * 2; h += y; y = 0; }
  if (y + h > BOY) h = BOY - y;
  let e = işaret(E, y * SATIR + w);
  if (b <= ME[k + 2]) {                                  // tek sözcüğe sığıyor
    if (w >= 0) for (; h > 0; h--) { E[e] = E[e] & ~(Mh[o] << b) | Mh[o + 1] << b; e += SATIR; o += 2; }
    return;
  }
  for (; h > 0; h--) {
    const m = Mh[o], p = Mh[o + 1];
    if (w >= 0) E[e] = E[e] & ~(m << b) | p << b;
    if (w < SATIR - 1) E[e + 1] = E[e + 1] & ~(m >>> t) | p >>> t;
    e += SATIR; o += 2;
  }
}

// ================================================================ dünya
// Harita, aralıkları değişen bir ızgaradır: her düğüm bir harf. Karada harf yükseklik basamağı,
// kıyı suyunda karaya uzaklıktır (kenarın sekizde biri); açık deniz boşluktur.
const NX = SÜTUN.length + 1, NY = DİZEK.length + 1, HÜCRE = NX * NY;
const GX = new Int32Array(NX), GY = new Int32Array(NY);  // ızgara çizgileri (m)
// düğüm kaydı (21 sözcük): yükseklik, su payı, kıyı işlevi (> 0 kara), dönüştürüldüğü kare, kameradaki
// ve ekrandaki yeri; kuzeydoğusundaki hücrenin tonu, yokuşu, bakışı, ilk yapısı, beş sırasının
// ilk küçük nesneleri ile sonuncunun ardı (NESNESİ .. NESNESİ + 5), rastgele tohumu
const SU = 1, KIYI = 2, KARE = 3, VX = 4, VY = 5, VZ = 6, EX = 7, EY = 8, TONU = 9, YOKUŞ_X = 10, YOKUŞ_Y = 11, YÜZÜ = 12, YAPISI = 13, NESNESİ = 14, TOHUM = 20;
const YANDA = 21, ÜSTTE = NX * YANDA, DÜĞ = new Int32Array(HÜCRE * YANDA), YOK = -9999;
// küçük nesne kaydı: x, y, z, tür (0 ev, 1 servi, 2 ağaç, 3 kayık) + rastgele bitler
const NN = 12000, NES = new Int32Array(NN * 4);
// adlı yapı kaydı: tür harfi, numara, x, y, z, yön, çevresindeki boşluk, aynı hücredeki sonraki,
// asıldığı hücre
const YN = 200, YAP = new Int32Array(YN * 10);
const Sx_ = new Int32Array(24), Sy_ = new Int32Array(24); // semtlerin yeri
export const SICAKLIK = 20, SICAKLAR = new Int32Array(SICAKLIK); // sıcak hava: x, y, yarıçap (m), güç (1/4 m/s)
let Nn = 0, Yn = 0, Zf = 0, Gi = 0, Gj = 0;
function kon(s, i) { return (rk(s, i) * 91 + rk(s, i + 1) - 4140) * 2; }
function ara(g, x, i) {                                  // x hangi aralıkta? aramaya i'den başla: komşular hep yakındır
  while (g[i] > x) i--;
  while (g[i + 1] <= x) i++;
  return i;
}
export function zemin(x, y) { Gi = ara(GX, x, Gi); Gj = ara(GY, y, Gj); return zeminde(x, y, Gi, Gj); }
function zeminde(x, y, i, j) {                           // (m) -> yükseklik (16.16); Zf: kıyı işlevi
  const u = bol(x - GX[i] << 16, GX[i + 1] - GX[i]), v = bol(y - GY[j] << 16, GY[j + 1] - GY[j]);
  const a = işaret(DÜĞ, (j * NX + i) * YANDA), c = a + ÜSTTE + YANDA;
  let o = a + YANDA, p = u - v, q = v;                   // hücre köşegenle iki üçgene bölünür
  if (u <= v) { o = a + ÜSTTE; p = v - u; q = u; }
  Zf = DÜĞ[a + KIYI] + mf(DÜĞ[o + KIYI] - DÜĞ[a + KIYI], p) + mf(DÜĞ[c + KIYI] - DÜĞ[a + KIYI], q);
  return DÜĞ[a] + mf(DÜĞ[o] - DÜĞ[a], p) + mf(DÜĞ[c] - DÜĞ[a], q);
}
export function kara() { return Zf > 0; }                // son zemin() sorgusu karada mıydı?
function yakın(x, y, r) { return x < r && x > -r && y < r && y > -r && x * x + y * y < r * r; }
function yapıEkle(tür, no, x, y, yön, boşluk) {
  const p = işaret(YAP, Yn++ * 10);
  YAP[p] = tür; YAP[p + 1] = no; YAP[p + 2] = x << 16; YAP[p + 3] = y << 16; YAP[p + 4] = zemin(x, y); YAP[p + 5] = yön; YAP[p + 6] = boşluk;
  YAP[p + 8] = Gi; YAP[p + 9] = Gj;
  if (Zf < 0) YAP[p + 4] = 0;
}
const CAMİ = 67, KULE = 75, GEMİ = 71, SUR = 83, MEYDAN = 68; // tür harfleri: C K G S D
export function dünyaKur() {
  let i, j, k, h, t, x, y, z;
  for (i = 0; i < 25; i++) { CK[i] = ks(bol(i << 16, 24)); SK[i] = sn(bol(i << 16, 24)); }
  tarama();
  k = 0;
  for (i = 0; i < ŞEKİL; i++) {
    ŞB[i] = k;
    for (j = 0; j < ŞEKİLLER[i].length; j++) { ŞEK[k] = rk(ŞEKİLLER[i], j) - 30; k++; }
  }
  ŞB[i] = k;
  GX[0] = GY[0] = -15500;
  for (i = 1; i < NX; i++) GX[i] = GX[i - 1] + rk(SÜTUN, i - 1) * 50;
  for (j = 1; j < NY; j++) GY[j] = GY[j - 1] + rk(DİZEK, j - 1) * 50;
  for (h = 0; h < HÜCRE; h++) {
    t = HARİTA[NY - 1 - bol(h, NX)].charCodeAt(h % NX);
    k = 0;
    while (ALFABE.charCodeAt(k) !== t) k++;
    const a = işaret(DÜĞ, h * YANDA);
    DÜĞ[a + TOHUM] = h * 7919; DÜĞ[a + YAPISI] = -1;
    if (k > 7) { k -= 7; DÜĞ[a] = seç(k > 24, k * 16 - 288, k * 4) * DAĞ; DÜĞ[a + KIYI] = 65536; }
    else { if (!k) k = 8; DÜĞ[a + SU] = k; DÜĞ[a + KIYI] = seç(k === 8, -1 << 19, -bol(k << 16, 8 - k)); }
  }
  for (j = 0; j < NY - 1; j++) for (i = 0; i < NX - 1; i++) { // tonlar: güneşe doğru yükselen yamaç gölgededir
    const a = işaret(DÜĞ, (j * NX + i) * YANDA), b = DÜĞ[a + YANDA] - DÜĞ[a + ÜSTTE], c = DÜĞ[a + ÜSTTE + YANDA] - DÜĞ[a];
    x = bol(b + c >> 1, GX[i + 1] - GX[i]); y = bol(c - b >> 1, GY[j + 1] - GY[j]);
    k = mf(x, sn(GÜN)) + mf(y, ks(GÜN));
    DÜĞ[a + YOKUŞ_X] = x; DÜĞ[a + YOKUŞ_Y] = y; DÜĞ[a + TONU] = (k > 3000 ? 1 : 0) + (k > 7000 ? 1 : 0) + (k > 12000 ? 1 : 0);
  }
  for (i = 0; i < YAPILAR.length; i += 7) {
    t = YAPILAR.charCodeAt(i); k = rk(YAPILAR, i + 1);
    yapıEkle(t, k, kon(YAPILAR, i + 2), kon(YAPILAR, i + 4), bol(rk(YAPILAR, i + 6) << 16, 90), seç(t === CAMİ, seç(k < 6, 130, 60), seç(t === MEYDAN, 100, 40)));
  }
  j = 0;
  for (i = 0; i < SICAK.length; i += 6) {
    SICAKLAR[j] = kon(SICAK, i); SICAKLAR[j + 1] = kon(SICAK, i + 2); SICAKLAR[j + 2] = rk(SICAK, i + 4) * 10; SICAKLAR[j + 3] = rk(SICAK, i + 5);
    j += 4;
  }
  for (i = 0; i < SURLAR.length - 4; i += 4) {           // surlar: ardışık noktalar; x = -8280 hattı bitirir
    x = kon(SURLAR, i); y = kon(SURLAR, i + 2); h = kon(SURLAR, i + 4); j = kon(SURLAR, i + 6) - y;
    if (x < -8000) continue;
    if (h < -8000) { yapıEkle(0, 0, x, y, 0, 0); continue; }
    h -= x; t = bol(mutlak(h) + mutlak(j), 110) + 1;
    for (k = 0; k < t; k++) yapıEkle(SUR, 0, x + bol(h * k, t), y + bol(j * k, t), 0, 16);
  }
  for (i = 0; i < SEMTLER.length; i += 7) { Sx_[bol(i, 7)] = kon(SEMTLER, i); Sy_[bol(i, 7)] = kon(SEMTLER, i + 2); }
  for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) for (k = 0; k < 26; k++) { // küçük nesneleri serp: 5 x 5
    const a = işaret(DÜĞ, (j * NX + i) * YANDA);
    if (k % 5 === 0) DÜĞ[a + NESNESİ + bol(k, 5)] = Nn;
    if (k > 24 || i < 3 || j < 3 || i > NX - 4 || j > NY - 4) continue;
    const w = GX[i + 1] - GX[i], v = GY[j + 1] - GY[j], q = karma(j * 104729 + i * 7919 + k * 31 + 7), r = q >>> 16 & 15;
    x = GX[i] + bol(w * ((k % 5 << 8) + 38 + ((q & 255) * 180 >> 8)), 1280); y = GY[j] + bol(v * ((bol(k, 5) << 8) + 38 + ((q >> 8 & 255) * 180 >> 8)), 1280);
    z = zeminde(x, y, i, j);
    t = -1;
    if (Zf > 9000) {
      h = 0; let s = 0;                                  // semtin ev ve ağaç yoğunluğu
      while (h < SEMTLER.length && !yakın(x - Sx_[s], y - Sy_[s], rk(SEMTLER, h + 4) * 20)) { h += 7; s++; }
      let ev = 0, ağaç = 4;
      if (h < SEMTLER.length) { ev = rk(SEMTLER, h + 5) * 2; ağaç = rk(SEMTLER, h + 6) * 2; }
      if (r < ev) t = 0; else if ((q >>> 20 & 15) < ağaç) t = seç(q >>> 24 & 3, 1, 2);
      if (t >= 0) for (h = 0; h < Yn; h++) {
        const p = işaret(YAP, h * 10);
        if (yakın(x - (YAP[p + 2] >> 16), y - (YAP[p + 3] >> 16), YAP[p + 6])) t = -1;
      }
    } else if (Zf < -20000 && w < 400 && v < 400 && !r) { t = 3; z = 0; }
    if (t < 0 || Nn >= NN) continue;
    const n = işaret(NES, Nn++ * 4);
    NES[n] = x << 16; NES[n + 1] = y << 16; NES[n + 2] = z; NES[n + 3] = t | q & 0xfffff0;
  }
  mühürler(); bulutlar(); dalgalar();
  E.fill(0);
}
export function sayılar() { return { nesne: Nn, yapı: Yn, mühür: Mn }; }

// ================================================================ gök
const BW = 7, BH = 72, BN = 6, Bulut = new Int32Array(BN * BW * BH * 2); // bulutlar: (maske, mürekkep)
const BAZ = [62000, 5000, 17000, 29000, 38500, 51000], BYK = [150, 95, 165, 110, 175, 90]; // yönleri, yükseklikleri
function bulutlar() {                                    // bulutları bir kez çizip sakla
  for (let n = 0; n < BN; n++) for (let k = 0; k < 2; k++) { // iki zemin: maske için
    let i, g, h;
    for (i = 0; i < BH * SATIR; i++) E[i] = -k;
    for (g = 0; g < 3; g++) for (i = 0; i < 9; i++) {    // dış çizgiler, içler, altların ufka koşut taraması
      h = karma(n * 97 + i * 13 + 5);
      const u = i * 2 - 8, e = 64 - u * u, x = 110 + u * (9 + (n & 1)) + (h & 7) - 3, r = 9 + (e * (12 + (h >> 4 & 15)) >> 6), y = 53 - (e * (4 + (h >> 8 & 15)) >> 6);
      if (g < 2) { yuvarlak(x, y, r, r, 0, g * 4); continue; }
      kur(x, y, 65536, 0);
      halka(r - 2 << 16, 0, r - 2 << 16, 13 + (i & 1), 23, 1); oyma(3, 2);
      if (i & 1) { halka(r - 8 << 16, 0, r - 8 << 16, 4, 9, 1); kırık(-1); }
    }
    for (i = 62; i < BH; i++) boyaSöz(E, işaret(E, i * SATIR), -k, 7);
    for (i = 0; i < BH * BW; i++) {
      g = (n * BH * BW + i) * 2; h = E[bol(i, BW) * SATIR + i % BW];
      if (k) Bulut[g] = ~(Bulut[g + 1] ^ h); else Bulut[g + 1] = h;
    }
  }
}
function bulut(n, x, y) {                                // geniş mühür: BW sözcük x BH satır
  const b = x & 31, w = x >> 5, t = 32 - b;
  let o = n * BH * BW * 2;
  for (let r = 0; r < BH; r++, y++) {
    if (y >>> 9) { o += BW * 2; continue; }
    let i = y * SATIR + w, m = 0, p = 0;
    for (let k = w; k <= w + BW; k++, i++) {
      let g = 0, h = 0;
      if (k < w + BW) { g = Bulut[o]; h = Bulut[o + 1]; o += 2; }
      if (k >= 0 && k < SATIR) E[i] = b ? (E[i] & ~(g << b | m >>> t)) | h << b | p >>> t : (E[i] & ~g) | h;
      m = g; p = h;
    }
  }
}
function ufki(y, a, b) {                                 // ufka koşut çizgi; y: orta sütundaki satır (16.16)
  if (a < 0) a = 0;
  if (b >= EN) b = EN - 1;
  y += Eğik * (a - 180);
  if (a <= b) çizik(a, y >> 16, b, y + Eğik * (b - a) >> 16, -1);
}
function yönden(a) { return ((a << 16 >> 16) * S.odak >> 8) * 402 >> 14; } // yön farkı -> yatay nokta
let Gün = 0;                                             // güneşin sütunu
function gök() {
  const kay = yönden(S.yön);
  let e = 66, k, a, x, y, g, h;
  E.fill(0);
  for (k = 0; e < 540; k++) {                            // yukarı çıktıkça sıklaşan çizgiler; boşlukları çapraz ışık yolları olur
    h = karma(k * 71 + 3);
    y = (Ufuk - e << 16) + 32768;
    g = seç(e < 260, 300 - e >> 1, 20 - (e >> 5));
    if (g < 5) g = 5;
    a = seç(e < 260, 240, 190 + (h & 63));
    for (x = -((kay + k * 31 + (h >> 8 & 31)) % a + a) % a; x < EN; x += a) ufki(y, x, x + a - g);
    e += seç(e < 160, 11, seç(e < 300, 9, seç(e < 400, 7, 6)));
  }
  a = GÜN - S.yön << 16 >> 16;
  Gün = -9999;
  if (mutlak(a) < 9000) {                                // güneş
    Gün = 180 + bol(bol(sn(a) << 8, ks(a) >> 8) * S.odak >> 4, 4096);
    y = Ufuk + (Eğik * (Gün - 180) >> 16) - (S.odak * 70 >> 8);
    yuvarlak(Gün, y, 62, 62, 0, 1);
    for (k = 0; k < 48; k++) {
      h = karma(k) & 7;
      const u = ks(k * 1365), v = sn(k * 1365), r = seç(k & 1, 36 + h, seç(k & 2, 50 + h, 74 + h * 2));
      çizik(Gün + (u * 29 >> 16), y - (v * 29 >> 16), Gün + (u * r >> 16), y - (v * r >> 16), KESİK[k & 1]);
    }
    yuvarlak(Gün, y, 24, 24, 0, 0); yuvarlak(Gün, y, 21, 21, 0, 0);
  }
  for (k = 0; k < BN; k++) {                             // bulutlar yavaşça kayar
    a = BAZ[k] + (S.zaman >> 2) - S.yön << 16 >> 16;
    if (mutlak(a) > 13000) continue;
    x = yönden(a); y = BYK[k];
    bulut(k, 70 + (x * Rk + y * Rs >> 16), Ufuk - 60 - (x * Rs + y * Rk >> 16));
  }
  ufki((Ufuk << 16) + 32768, 0, EN);
  g = 0;
  for (k = 0; k < UFUK.length; k += 2) {                 // ufkun ardı: Adalar, Uludağ
    h = rk(UFUK, k + 1);
    x = 180 + yönden((rk(UFUK, k) << 8) + 24000 - S.yön); y = Ufuk + (Eğik * (x - 180) >> 16) - h;
    if (g + h) çizik(a, e, x, y, KESİK[seç(k > 21, 1, 0)]);
    a = x; e = y; g = h;
  }
}

// ================================================================ su
// Dalgacıklar, kendini yineleyen nokta bulutlarıdır: dünyaya sabittirler, böylece uçarken
// altımızdan akarlar. Her kat kendi uzaklık kuşağında görünür. Noktalar titrek bir ızgarada
// durur; ızgaraya yayılan ağır dalga (SG) suyu durgun ve çırpıntılı yamalara böler.
const SK_ = 22, SN = 484, SUX = new Int32Array(SN), SUY = new Int32Array(SN), SG = new Int32Array(SN);
const KAT = [6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 12, 13];
function dalgalar() {
  for (let k = 0; k < SN; k++) {
    const h = karma(k * 40503 + 11), u = k % SK_, v = bol(k, SK_);
    SUX[k] = bol((u << 16) + (h & 65535), SK_); SUY[k] = bol((v << 16) + (h >>> 16), SK_);
    const a = sn(bol(u * 2 + v << 16, SK_)) + sn(bol(u - v * 3 << 16, SK_) + 9000) + (sn(bol(u * 3 + v * 2 << 16, SK_) + 30000) >> 1);
    SG[k] = seç(a < -50000, 0, seç(a < 0, 1, seç(a < 60000, 2, 3)));
  }
}
function su() {
  for (let c = 0; c < 12; c++) {
    const b = KAT[c], m = (1 << b + 16) - 1, uz = 1 << b + 15, dx = (c * 9973 << b) - S.x, dy = (c * 7919 << b) - S.y, q = bol(S.z, uz >> 16) * S.odak;
    if (q >> 16 > BOY - Ufuk || q < 170000) continue;    // kuşak ekranın altında ya da ufka yapışık
    for (let k = 0; k < SN; k++) {
      const g = SG[k];
      if (!g) continue;
      const x = ((SUX[k] << b) + dx & m) - uz, y = ((SUY[k] << b) + dy & m) - uz, z = mf(x, Ys) + mf(y, Yk);
      if (z < uz >> 2 || z > uz) continue;
      const v = mf(x, Yk) - mf(y, Ys), w = mf(z, Açık);
      if (v > w || v < -w) continue;
      dönüş(S.x + x, S.y + y, 0); izdüş();
      if (Sy >= BOY) continue;
      let r = mf(mf(Ölçek, 2 + g * 2 + (k & 3) << b + 7), 44000 + (sn(S.zaman * 300 + k * 5309) >> 2)) >> 16;
      const e = mutlak(Sx - Gün), Y = (Sy << 16) + 32768 - Eğik * (Sx - 180);
      if (k & 7 && e < 12 + (Sy - Ufuk >> 2)) r = seç(e & 1, 0, r >> 2); // güneş yolu: çizgiler seyrelir
      if (r > 30) r = 30;
      if (r < 6) { if (r || k & 1) ufki(Y, Sx - r, Sx + r); continue; }
      ufki(Y, Sx - r + 3, Sx + r - 3);                   // yakın dalga: uçları yukarı kıvrık mercek
      ufki(Y - 65536, Sx - r, Sx - r + 2); ufki(Y - 65536, Sx + r - 2, Sx + r);
      if (g > 1) ufki(Y + 65536, Sx - (r >> 1), Sx + (r >> 1) + g);
      if (g > 2 && r > 14) ufki(Y + 131072, Sx - (r >> 2), Sx + (r >> 2));
    }
  }
}

// ================================================================ arazi
const Kıyı = new Int32Array(6);
let KareNo = 0, Kn = 0;
function düğüm(a, i, j) {                                // düğümü karede bir kez dönüştür
  if (DÜĞ[a + KARE] === KareNo) return;
  dönüş(GX[i] << 16, GY[j] << 16, DÜĞ[a]);
  DÜĞ[a + KARE] = KareNo; DÜĞ[a + VX] = Vx; DÜĞ[a + VY] = Vy; DÜĞ[a + VZ] = Vz; DÜĞ[a + EX] = YOK;
  if (görünür()) { izdüş(); DÜĞ[a + EX] = Sx; DÜĞ[a + EY] = Sy; }
}
function yönü(a, b) {                                    // ekran doğrultusu (sağa, yukarı) -> 16 yönden biri
  if (b < 0) { a = -a; b = -b; }
  const c = mutlak(a);
  let t = seç(c > b, bol(b << 6, (c >> 2) + 1), bol(c << 6, (b >> 2) + 1)), k = (t > 25 ? 1 : 0) + (t > 78 ? 1 : 0) + (t > 137 ? 1 : 0) + (t > 210 ? 1 : 0);
  if (c <= b) k = 8 - k;
  return (a < 0 ? 16 - k : k) & 15;
}
function köşed(a) { köşek(DÜĞ[a + VX], DÜĞ[a + VY], DÜĞ[a + VZ]); }
function uçKöşe(a, b) {                                  // a-b kenarının kara parçası; varsa kıyı noktası
  if (!DÜĞ[a + SU]) köşed(a);
  if (!DÜĞ[a + SU] === !DÜĞ[b + SU]) return;
  const w = seç(DÜĞ[a + SU], a, b), l = seç(DÜĞ[a + SU], b, a), t = DÜĞ[w + SU] << 13, h = DÜĞ[l];
  Vx = DÜĞ[w + VX] + mf(DÜĞ[l + VX] + mf(h, Rs) - DÜĞ[w + VX], t);
  Vy = DÜĞ[w + VY] + mf(DÜĞ[l + VY] - mf(h, Rk) - DÜĞ[w + VY], t);
  Vz = DÜĞ[w + VZ] + mf(DÜĞ[l + VZ] - DÜĞ[w + VZ], t);
  köşek(Vx, Vy, Vz);
  if (görünür()) { izdüş(); Kıyı[Kn] = Sx; Kıyı[Kn + 1] = Sy; Kn += 2; }
}
function üçgen(a, b, c, des) {                           // kıyı hücresinin yarısı
  Kn = 0;
  uçKöşe(a, b); uçKöşe(b, c); uçKöşe(c, a);
  if (Nk < 9) { Nk = 0; return; }
  const x = Kıyı[0], y = Kıyı[1], u = Kıyı[2] - x, v = Kıyı[3] - y, kıyılı = Kn === 4;
  if (kıyılı) {                                          // kıyının suda dağılan yansısı
    let h = mf(Ölçek, 34 << 16) >> 16, n = mutlak(u) >> 1;
    if (h > 22) h = 22;
    if (n > 40) n = 40;
    for (; n > 0; n--) {
      const k = karma(DÜĞ[a + TOHUM] + n * 17), t = k & 1023, q = k >> 16 & 255, r = 2 + (k >> 24 & 7), s = x + (u * t >> 10);
      koşu(y + (v * t >> 10) + 1 + ((q * q >> 8) * h >> 8), s - r, s + r, -1);
    }
  }
  yüz(des, 1);
  if (kıyılı) çizik(x, y, x + u, y + v, -1);
}
function toprak(i, j, a) {                               // yakın hücrede ot, taş, sürülmüş yer: toprağın dokusu
  const w = GX[i + 1] - GX[i], v = GY[j + 1] - GY[j], z = DÜĞ[a], b = DÜĞ[a + YANDA] - z, d = DÜĞ[a + ÜSTTE] - z, c = DÜĞ[a + ÜSTTE + YANDA] - z - b - d;
  let h = DÜĞ[a + TOHUM];
  for (let k = 0; k < 80; k++) {
    h = karma(h + k);
    const p = h & 65535, q = h >>> 16;
    dönüş((GX[i] << 16) + w * p, (GY[j] << 16) + v * q, z + mf(b, p) + mf(d, q) + mf(mf(c, p), q));
    if (!görünür() || Vz > 420 << 16) continue;
    izdüş();
    let n = Ölçek * 5 >> 17;
    const r = 3 + (h >> 12 & 7) + n, x = Sx, y = Sy;
    if (n > 5) n = 5;
    if (h & 0x300) { koşu(y, x - r, x + r, -1); koşu(y + n, x - (r >> 1), x + r + n, -1); if (h & 0x400) koşu(y + n + n, x, x + r, -1); }
    else { çizik(x - n, y, x - n - (n >> 1), y - n, -1); çizik(x, y, x, y - n - 1, -1); çizik(x + n, y, x + n + (n >> 1), y - n, -1); }
  }
}
function sırt(a, b, kes) { çizik(DÜĞ[a + EX], DÜĞ[a + EY], DÜĞ[b + EX], DÜĞ[b + EY], kes); }
function hücre(i, j, ci, cj, a) {
  const b = a + YANDA, d = a + ÜSTTE, c = d + YANDA, s = DÜĞ[a + SU] + DÜĞ[b + SU] + DÜĞ[c + SU] + DÜĞ[d + SU], y = KareNo * 2;
  DÜĞ[a + YÜZÜ] = y + 1;
  if (s === 32) return;                                  // açık deniz
  düğüm(a, i, j); düğüm(b, i + 1, j); düğüm(c, i + 1, j + 1); düğüm(d, i, j + 1);
  const uz = DÜĞ[a + VZ] >> 16;
  let t = DÜĞ[a + TONU], des = 0;
  if (uz > 2600 && t) t--;
  if (uz > 5200) des = Yatay + seç(t, 2, 1);             // uzak dağlar: açık, ufka koşut çizgiler
  else if (t) {                                          // yamaç taraması: çizgiler iniş yönünde
    const x = DÜĞ[a + YOKUŞ_X], v = DÜĞ[a + YOKUŞ_Y];
    dönüş(S.x + x, S.y + v, S.z + mf(x, x) + mf(v, v));
    des = yönü(Vx, Vy) * 8 + t;
  }
  if (s) { üçgen(a, b, c, des); üçgen(a, c, d, des); return; }
  if (DÜĞ[a + EX] === YOK || DÜĞ[b + EX] === YOK || DÜĞ[c + EX] === YOK || DÜĞ[d + EX] === YOK) {
    köşed(a); köşed(b); köşed(c); yüz(des, 1); köşed(a); köşed(c); köşed(d); yüz(des, 1);
    toprak(i, j, a);
    return;
  }
  koy(a); koy(d); koy(c); koy(b);
  if (!önden()) { N = 0; DÜĞ[a + YÜZÜ] = y; return; }
  oyma(des, 1);
  if (uz < 420) toprak(i, j, a);
  // sırt çizgisi: arkadaki komşu hücre öte yana bakıyorsa ortak kenar bir ufuktur
  const kes = KESİK[seç(uz > 5200, 1, seç(uz > 3000, 2, 0))];
  if (i < ci && i > 0 && DÜĞ[a - YANDA + YÜZÜ] === y) sırt(a, d, kes);
  if (i > ci && DÜĞ[b + YÜZÜ] === y) sırt(b, c, kes);
  if (j < cj && j > 0 && DÜĞ[a - ÜSTTE + YÜZÜ] === y) sırt(a, b, kes);
  if (j > cj && DÜĞ[d + YÜZÜ] === y) sırt(d, c, kes);
}

// ================================================================ yapılar
const PAR = new Int32Array(256);                         // cami parçası kaydı: uzaklık, tür, u, v
let Pn = 0;
function koy(a) { PX[N] = DÜĞ[a + EX]; PY[N++] = DÜĞ[a + EY]; }
function parça(tür, u, v, öne) {                         // cami parçası: kıble ekseninde yeri; uzaktan yakına sıralı
  const d = mf(u, Fk) - mf(v, Fs) + öne, son = işaret(PAR, Pn++ * 4);
  let p = son;
  while (p > işaret(PAR, 0) && PAR[p - 4] < d) p -= 4;
  kaydır(PAR, p + 4, p, son - p);
  PAR[p] = d; PAR[p + 1] = tür; PAR[p + 2] = u; PAR[p + 3] = v;
}
function cami(n, yön) {
  n *= 12;
  const R = rk(CAMİLER, n) << 14, H = rk(CAMİLER, n + 1) << 16, a = rk(CAMİLER, n + 2) << 16, b = rk(CAMİLER, n + 3) << 16, mb = rk(CAMİLER, n + 4) << 16; // kubbe yarıçapı, yükseklik, gövde, minare aralığı
  const yk = rk(CAMİLER, n + 5), av = rk(CAMİLER, n + 6) << 15, mm = rk(CAMİLER, n + 7), avl = -a - av, k = boy(R); // yarım kubbeler, avlu, minareler
  if (k < 1 || Ox + k * 9 < 0 || Ox - k * 9 > EN) return;
  let i, u, v, t;
  döndür(yön); Pn = 0;
  parça(1, 0, 0, seç(a > b, a, b)); parça(2, 0, 0, seç(a > b, a, b) * 3 >> 2); parça(6, 0, 0, 0); // alt gövde, üst gövde, orta kubbe
  if (av) parça(3, avl, 0, seç(av > b, av, b));          // avlu ve revak kubbeleri
  if (av && k > 5) for (i = -2; i < 3; i++) { u = avl + bol(av * 2 * i, 5); v = b - (b >> 4); parça(4, u, v, 0); parça(4, u, -v, 0); parça(4, avl - av + (av >> 3), bol(b, 3) * i, 0); }
  for (i = 0; i < 4; i++) {
    u = seç(i & 1, -1, 1); v = seç(i & 2, -1, 1);
    if (yk >> i & 1) parça(5, seç(i < 2, R * u, 0), seç(i < 2, 0, seç(i > 2, -R, R)), 0); // yarım kubbeler
    if (k > 3) parça(7, a * u * 27 >> 5, b * v * 27 >> 5, 0); // köşe kubbeleri
    if (k > 6) { parça(7, a * u * 27 >> 5, b * v * 9 >> 5, 0); parça(7, a * u * 9 >> 5, b * v * 27 >> 5, 0); }
    if (k > 7) parça(8, R * u * 35 >> 5, R * v * 35 >> 5, 0); // ağırlık kuleleri
  }
  for (i = 0; i < 6; i++) if (mm >> i & 1) parça(seç(i < 4, 8 + 1, 10), seç(i < 2, -a - 65536, seç(i < 4, a + 65536, avl - av)), seç(i & 1, -mb, mb), 0);
  const z1 = H * 5 >> 4, z2 = (H >> 1) - (H >> 5), zk = H - R + (R >> 4), zy = zk - (R * 13 >> 4), r = R - (R >> 4), ze = z1 * 21 >> 5;
  Kenar = 3;
  for (i = 0; i < Pn; i++) {
    t = PAR[i * 4 + 1]; eksen(PAR[i * 4 + 2], PAR[i * 4 + 3]);
    if (t === 1) gövde(0, a, b, -400000, z1, yön, seç(k > 4, 3, 0));
    else if (t === 2) gövde(0, a * 11 >> 4, b * 11 >> 4, z1, z2, yön, seç(k > 7, 1, 0));
    else if (t === 3) gövde(0, av, b, -400000, ze, yön, seç(k > 7, 1, 0));
    else if (t === 4) kubbe(R >> 2, ze, R * 3 >> 4, 3);
    else if (t === 5) { dilim(r, z2, r, zy, 2); kubbe(r, zy, R * 13 >> 4, 3); }
    else if (t === 6) { gövde(0, R, R, z2, zk - (R >> 3), yön, 0); dilim(R + (R >> 5), zk - (R >> 2), R + (R >> 5), zk, 2); kubbe(R, zk, r, 3); çubuk(H, H + (R >> 2) + (R >> 4), 1); }
    else if (t === 7) kubbe(R * 5 >> 4, z1, R * 5 >> 4, 3);
    else if (t === 8) { dilim(R * 3 >> 4, z2, R * 3 >> 4, zk, 3); kubbe(R * 3 >> 4, zk, R >> 2, 3); }
    else { u = n + seç(t === 9, 8, 10); minare(rk(CAMİLER, u) << 16, rk(CAMİLER, u + 1)); }
  }
}
function kule(n) {                                       // dönel gövde: (yarıçap, yükseklik, ton + 8 * pencere) dizisi
  const s = KULELER[n];
  let r = rk(s, 0) << 14, h = rk(s, 1) - 10 << 16;
  Kenar = 3;
  for (let i = 3; i < s.length; i += 3) {
    const r1 = rk(s, i) << 14, h1 = rk(s, i + 1) - 10 << 16, t = rk(s, i + 2), p = t >> 3, w = boy(r) >> 5;
    if (h1 !== h) { if (t === 7) çubuk(h, h1, 1); else dilim(r, h, r1, h1, t & 7); }
    if (p && boy(r) > 6) for (let k = 0; k < p; k++) {   // kasnakta pencere halkası
      const u = CK[12 - bol(12 * k + 6, p)], e = mf(mf(65536 - mutlak(u), Yas), r), b = h + (h1 - h >> 2) - e;
      p2(mf(u, r), b); p2(mf(u, r), b + (h1 - h >> 1)); N = 0;
      for (let q = -w; q <= w; q++) çizik(PX[0] + q, PY[0], PX[1] + q, PY[1] + mutlak(q), -1);
    }
    r = r1; h = h1;
  }
}
function sur(p) {                                        // bu noktadan sonrakine mazgallı duvar, başında burç
  const h = 20 << 16, x = YAP[p + 2], y = YAP[p + 3], z = YAP[p + 4], u = YAP[p + 12], v = YAP[p + 13], w = YAP[p + 14];
  köşe(x, y, z + h); köşe(u, v, w + h); köşe(u, v, w); köşe(x, y, z);
  yüz(Yatay + 65 & 127, 0);
  const xa = PX[0], ya = PY[0], xb = PX[1], yb = PY[1];
  if (!yerleş(x, y, z, 65536)) return;
  const k = boy(h);
  for (let i = 1; i < 3; i++) if (k > i * 5 - 1) çizik(xa, ya - i, xb, yb - i, 0x33333333);
  Kenar = 0;
  if (k > 3) { dilim(400000, 0, 400000, h + (h >> 2), 3); if (k > 9) koşu(PY[0] - 1, PX[0], PX[1], 0x33333333); }
}
function gemi(n, yön) {                                  // bakış açısı şeklin boyunu daraltır
  const c = sn(yön - S.yön), k = boy(80 << 16), a = seç(c < 0, -30000, 30000) + mf(c, 101072);
  if (Ox > -k * 6 && Ox < EN + k * 6 && k > 1) şekil(n, seç(n > 1, a << 3, a), 131072, k < 18);
}
function insan(b) { şekil(İNSAN + (b & 1), 7000 + (b & 3) * 500, 7000 + (b & 7) * 200, boy(65536) < 3); }
function meydan(x, y) {                                  // Doğancılar Meydanı: sancaklar, halka olmuş halk
  let k, r;
  for (r = 74; r > 0; r -= 24) {                         // iniş yeri: iç içe daireler
    for (k = 0; k < 24; k++) { const X = x - CK[k] * r, Y = y + SK[k] * r; köşe(X, Y, zemin(X >> 16, Y >> 16)); }
    yüz(seç(r === 50, Yatay + 1, 0), 0);
  }
  for (k = 0; k < 64; k++) {                             // uzaktan yakına
    const h = karma(k * 31 + 9), a = S.yön + (k >> 1) * seç(k & 1, 1024, -1024), q = 78 + (h >> 4 & 15), X = x + sn(a) * q, Y = y + ks(a) * q;
    if (!yerleş(X, Y, zemin(X >> 16, Y >> 16), EVLER)) continue;
    if (k % 9 === 4) şekil(SANCAK, 24000 + (sn(S.zaman * 300 + k * 9000) >> 4), 34000, boy(65536) < 3);
    else if (boy(65536) > 0) insan(h >> 8);
  }
}
function yapı(p) {
  const t = YAP[p], n = YAP[p + 1], x = YAP[p + 2], y = YAP[p + 3], yön = YAP[p + 5];
  if (!t) return;
  if (t === SUR) { sur(p); return; }
  if (t === MEYDAN) { meydan(x, y); return; }
  if (!yerleş(x, y, YAP[p + 4], seç(t === GEMİ, 65536, ANIT))) return;
  if (t === GEMİ) { gemi(n, yön); return; }
  ışık(GÜN - S.yön);
  if (t === CAMİ) cami(n, yön - S.yön); else kule(n);
}

// ================================================================ küçük nesneler ve sıra
function duman(x, y, q, b) {                             // baca dumanı lodosla kuzeydoğuya yatar
  const w = sn(6000 - S.yön);
  for (let g = 0; g < 8; g += 4) for (let i = 0; i < 6; i++) {
    const t = (S.zaman >> 2) + b + i * 43 & 255, r = mf(q, 22000 + t * 900) >> 16;
    if (r > 0) yuvarlak(x + (mf(mf(q, w), t * 9000) >> 16), y - (mf(q, t * 5200 - t * t * 8) >> 16), r, r, 0, g);
  }
}
function küçük(p) {                                      // ev, servi, ağaç, kayık
  let x = NES[p] - S.x, y = NES[p + 1] - S.y, z = mf(x, Ys) + mf(y, Yk);
  const yer = NES[p + 2], b = NES[p + 3], t = b & 15;
  if (z < 10 << 16 || z > 2400 << 16 && b & 64) return;
  x = mf(x, Yk) - mf(y, Ys); y = mf(z, Açık) + (24 << 16);
  if (x > y || x < -y) return;
  Ölçek = bol(S.odak << 22, z >> 10);                    // dönüş ile izdüşün kısa yolu
  x = mf(x, Ölçek); y = mf(yer - S.z - mf(S.eğim, z), Ölçek);
  const sx = 180 + (mf(x, Rk) - mf(y, Rs) + 32768 >> 16);
  y = S.cy - (mf(x, Rs) + mf(y, Rk) + 32768 >> 16); x = sx;
  if (y < 0 || y > BOY + 80) return;
  const q = mf(Ölçek, EVLER), k = q * (15 + (t > 0 ? 1 : 0) * 12) >> 16;
  let e = bol(S.z - yer, z >> 16);
  if (e > 46000) e = 46000;
  if (t === 3) {
    kur(x, y, q, e); z = sn((b >> 4 << 12) - S.yön);
    şekil(KAYIK, seç(z < 0, -9000, 9000) + (z >> 2), 20000, k < 9); return;
  }
  if (k > 22) {
    kur(x, y, q, e); ışık(25000);
    if (t) bitki(t, b >> 8); else ev((b >> 4 << 12) - S.yön, b >> 8);
  } else if (k > 2) {
    if (t) bas(632 + t * 40 + (k - 3) * 2 + (b >> 5 & 1), x, y);
    else bas(Boyu[k] * 48 + ((e > 6999 ? 1 : 0) + (e > 16999 ? 1 : 0)) * 16 + ((b >> 4 << 12) - S.yön + 2048 >> 12 & 15), x, y);
  } else if (!t) koşu(y - 1, x - 1, x + (b >> 7 & 1), -1);
  if (!t && (b >> 12 & 31) === 5 && q > 24000) duman(x, y - (q * 9 >> 16), q, b);
}
const SRA = new Int32Array(128), RA = new Int32Array(NY), RB = new Int32Array(NY);
let Ln = 0;
function sırala(d, m) {                                  // yapı bulunan hücrede uzaktan yakına sırala
  const son = işaret(SRA, Ln * 2);
  let p = son;
  if (Ln < 63) Ln++;
  while (p > işaret(SRA, 0) && SRA[p - 2] < d) p -= 2;
  kaydır(SRA, p + 2, p, son - p);
  SRA[p] = d; SRA[p + 1] = m;
}
function martılar() {                                    // yükselen havanın üstünde dönerler: kanat çırpmadan yükselmenin yerini gösterirler
  for (let i = 0; i < SICAKLIK; i += 4) for (let k = 0; k < 4; k++) {
    const h = karma(i + k * 7), t = S.zaman * (90 + (h & 31)) + (h >> 8), r = SICAKLAR[i + 2] * (4 + k) >> 3;
    if (!yerleş((SICAKLAR[i] << 16) + sn(t) * r, (SICAKLAR[i + 1] << 16) + ks(t) * r, 90 + k * 28 + (h >> 4 & 15) << 16, 65536)) continue;
    if (Os < 80000) Os = 80000;                          // uzakta da seçilsinler
    kur(Ox, Oy, Os, 0); şekil(MARTI, 9000, 7000 + (sn(S.zaman * 1500 + h) >> 3), 0);
  }
}
function hepsi(a, k) {                                   // k = 1: hücredeki küçük nesneleri çiz, 0: sıraya kat
  if (DÜĞ[a + NESNESİ] === DÜĞ[a + NESNESİ + 5]) return;
  for (let s = 0; s < 5; s++) {
    const n = a + NESNESİ + seç(Yk > 0, 4 - s, s), i = DÜĞ[n], j = DÜĞ[n + 1];
    let p = işaret(NES, i * 4), t = 4;
    if (Ys > 0) { p = işaret(NES, j * 4 - 4); t = -4; }
    for (let m = i; m < j; m++) {
      if (k) küçük(p); else sırala(mf(NES[p] - S.x, Ys) + mf(NES[p + 1] - S.y, Yk), p);
      p += t;
    }
  }
}
export function sahne() {                                // görünen her şeyi E'ye çiz
  let a, b, i, j, k, m, p;
  KareNo++;
  kamera(); gök(); su();
  for (b = 0; b < Yn; b++) {                             // geçen karenin asılı yapılarını indir
    p = işaret(YAP, b * 10);
    const h = işaret(DÜĞ, (YAP[p + 9] * NX + YAP[p + 8]) * YANDA);
    DÜĞ[h + YAPISI] = -1;
  }
  const x = S.x >> 16, y = S.y >> 16;
  for (b = 0; b < Yn; b++) {                             // yapıyı kameraya yakın kenarının hücresine as
    p = işaret(YAP, b * 10);
    const kx = YAP[p + 2] >> 16, ky = YAP[p + 3] >> 16, dx = x - kx, dy = y - ky;
    a = mutlak(dx); k = mutlak(dy);
    k += a + 1; m = YAP[p + 6];
    if (m > k) m = k;
    i = ara(GX, kx + bol(dx * m, k), YAP[p + 8]); j = ara(GY, ky + bol(dy * m, k), YAP[p + 9]);
    const h = işaret(DÜĞ, (j * NX + i) * YANDA);
    YAP[p + 8] = i; YAP[p + 9] = j; YAP[p + 7] = DÜĞ[h + YAPISI]; DÜĞ[h + YAPISI] = p;
  }
  Gi = ara(GX, x, Gi); Gj = ara(GY, y, Gj);
  const ci = Gi, cj = Gj;
  for (j = 0; j < NY - 1; j++) { a = (GY[j] + GY[j + 1] << 15) - S.y; RA[j] = mf(a, Yk); RB[j] = mf(a, Ys); }
  for (m = 0; m < NX - 1; m++) {                         // uzaktan yakına: sütunlar, sonra satırlar
    i = seç(m < ci, m, NX - 2 - m + ci);
    k = (GX[i] + GX[i + 1] << 15) - S.x;
    const za = mf(k, Ys), xa = mf(k, Yk), ra = (GX[i + 1] - GX[i] << 15) + (60 << 16);
    for (b = 0; b < NY - 1; b++) {
      j = b;
      if (b >= cj) j = NY - 2 - b + cj;
      const z = za + RA[j], r = ra + (GY[j + 1] - GY[j] << 15);
      if (z < -r) continue;
      let u = xa - RB[j], v = r;
      if (u < 0) u = -u;
      if (z > 0) v += mf(z, Açık);
      if (u > v) continue;
      const h = işaret(DÜĞ, (j * NX + i) * YANDA);
      hücre(i, j, ci, cj, h);
      if (z > 5600 << 16) continue;
      p = DÜĞ[h + YAPISI];
      if (p < 0) { hepsi(h, 1); continue; }              // hücrede yapı yoksa ızgara sırası zaten doğrudur
      Ln = 0;
      while (p >= 0) { sırala(mf(YAP[p + 2] - S.x, Ys) + mf(YAP[p + 3] - S.y, Yk), ~p); p = YAP[p + 7]; }
      hepsi(h, 0);
      for (k = 0; k < Ln; k++) { p = SRA[k * 2 + 1]; if (p < 0) yapı(~p); else küçük(p); }
    }
  }
  martılar();
}

// ================================================================ Hezarfen
// Kanat modeli metre cinsindendir (sağa x, ileri y, yukarı z); sol kanat aynadır. Aynı model hem
// arkadan (kip 1) hem de Hezarfen'in gözünden (kip 0) çizilir; yalnız bakış yeri değişir.
// eğim: burnun yukarılığı (16.16; korkulukta dik dururken 0,7), esneme: kanat uçlarının kalkıklığı
export const H = { yat: 0, burun: 0, esneme: 900, kip: 1 };
let Hu = 0, Hy = 0, Hz = 0, Ho = 0, Hs = 0, Hk = 0, Hb = 0; // uzaklık, satır, yükseklik, odak, yatış sinüsleri, burun
const İSKELET = [12, 6, 4, 62, 34, 14, 112, 46, 24, 196, 22, 32]; // omuz, dirsek, bilek, uç (x, y, z; 1/64 m)
const TU = [0, 38000, 59000, 66000], TV = [33000, 65536, 45000, 10000]; // tüyün yarı biçimi: boyuna, enine
function h3(x, y, z) {                                   // kanat noktası -> PX, PY
  const a = mf(x, Hk) + mf(z, Hs), b = mf(z, Hk) - mf(x, Hs) + mf(y, Hb) + Hz;
  let d = Hu + y;
  if (d < 16000) d = 16000;
  d = bol(Ho << 20, d >> 4) << 8;                        // nokta / metre
  PX[N] = 180 + (mf(a, d) >> 16); PY[N++] = Hy - (mf(b, d) >> 16);
}
function tüy(s, x, y, z, yön, uz, en, ton, kip) {        // dipten uca, yönünde (0 dışa, 16384 geriye)
  const c = ks(yön), d = -sn(yön);
  for (let i = 0; i < 8; i++) {
    const k = seç(i < 4, i, 7 - i), u = mf(uz, TU[k]), v = mf(en, seç(i < 4, TV[k], -TV[k]));
    h3(s * (x + mf(u, c) - mf(v, d)), y + mf(u, d) + mf(v, c), z + mf(mf(u, u), H.esneme) - mf(u, 5000));
  }
  const a = PX[0] + PX[7] >> 1, b = PY[0] + PY[7] >> 1, e = PX[3] + PX[4] >> 1, f = PY[3] + PY[4] >> 1;
  oyma(yönü(e - a << 6, b - f << 6) * 8 + ton, kip);
  if (ton && mutlak(e - a) + mutlak(f - b) > 24) çizik(a, b, e, f, -1);
}
function kemik(u, k) {                                   // iskeletin 0..767 arası yerinde k. koordinat
  const i = (u >> 8) * 3 + k;
  return (İSKELET[i] << 10) + (İSKELET[i + 3] - İSKELET[i]) * (u & 255) * 4;
}
function sıra(s, n, u, v, a, b, uz, uzv, en, ton, kip) { // bir sıra tüy: iskeletin u..v arası, dıştan içe
  for (let i = n; i >= 0; i--) {
    const k = u + bol((v - u) * i, n);
    tüy(s, kemik(k, 0), kemik(k, 1) - 3000, kemik(k, 2) + H.esneme * (k >> 7), a + bol((b - a) * i, n), uz + bol((uzv - uz) * i, n), en, ton, kip);
  }
}
function kiriş(s, u, e) { h3(s * kemik(u, 0), kemik(u, 1) + e, kemik(u, 2) + H.esneme * (u >> 7)); }
function kiriş4(s, u, v, a, b, c, d, ton) { kiriş(s, u, a); kiriş(s, v, b); kiriş(s, v, c); kiriş(s, u, d); oyma(ton, seç(ton, 1, 0)); }
export function hezarfen() {
  Hs = sn(H.yat); Hk = ks(H.yat); Ho = S.odak; Hy = S.cy; Hu = 13 << 16; Hz = -340000; Hb = 24000 + H.burun;
  if (!H.kip) { Hu = 105000; Hz = -60000; Ho = 170; Hy += 150; Hb = H.burun; }
  for (let s = -1; s < 2; s += 2) {
    sıra(s, 8, 470, 767, 14500, -1500, 100000, 128000, 9500, 4, 3); // uç telekleri: koyu, parmak parmak
    sıra(s, 9, 20, 480, 17200, 15000, 84000, 104000, 10500, 3, 3);  // kol telekleri
    sıra(s, 9, 30, 740, 17400, 5200, 52000, 62000, 12500, 1, 0);   // büyük örtü tüyleri
    sıra(s, 8, 10, 700, 17000, 8000, 25000, 30000, 12500, 0, 0);    // küçük örtü tüyleri
    for (let i = 0; i < 6; i++) {                        // ön kiriş; üstünde beyaz bir ışık çizgisi
      const u = (i % 3) << 8, g = i < 3;
      kiriş(s, u, seç(g, 8000, 3500)); kiriş(s, u + 255, seç(g, 8000, 3500)); kiriş(s, u + 255, seç(g, 0, seç(i > 4, 1000, -5000))); kiriş(s, u, seç(g, 0, -5000));
      oyma(seç(g, 0, 7), 1);
    }
    kiriş4(s, 0, 240, 6000, -1500, -9000, -8000, 0); kiriş4(s, 235, 275, 1500, 1500, -10000, -10000, 7); // kolluk, el
  }
  if (!H.kip) return;
  h3(0, 0, 0); h3(0, 34000, 3000); N = 0;
  const o = bol(Ho << 16, 13), x = PX[1], y = PY[1];     // o: nokta / m
  Ox = PX[0]; Oy = PY[0]; Rx = mf(o, Hk); Ry = -mf(o, Hs);
  şekil(BEDEN, 2048, -26000 - Hb >> 5, 0);
  yuvarlak(x, y - 1, o * 23 >> 22, o * 18 >> 22, 0, 1);
  Ox = x; Oy = y;
  şekil(BAŞ, 2048, -2400, 0);
}

export function korkuluk(y) {                            // kule şerefesinin korkuluğu; y: üst kenarının satırı
  Ox = 180; Oy = y; Rx = 65536; Ry = 0;
  şekil(KORKULUK, 6 << 16, -65536, 0);
}

// ---- sınama için içeriye kapılar
export const iç = { cami, kule, kamera, ışık, ev, kur, döndür, yuvarlak, bulut, bas, şekil, bitki, oyma, PX, PY, yapı, YAP };
