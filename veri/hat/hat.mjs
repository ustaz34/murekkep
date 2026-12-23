// hat.mjs — Mürekkep'in hattatı (ön örnek)
//
// Harfler çizilmiş birer resim değil, kesik uçlu bir kalemin izleyeceği yoldur. hat.txt her harfin
// iskeletini tutar; buradaki kod kalemi o iskeletin üstünde sürer. Kalemin ucu ince bir
// dikdörtgendir ve açısı hiç değişmez: aşağı inerken kalın, ucunun doğrultusunda çıkarken kıl
// gibi ince yazar. Kalınlık–incelik harflerde yazılı değildir, kalemden doğar.
//
// Bu dosya makineye birebir aktarılsın diye yalnızca 32 bitlik tam sayı ve
// carp16(x, y) = (x · y) >> 16 kullanır. Uzunluk birimi 1/256 noktadır (256 = bir nokta).

const XBOY = 24;          // iskelette küçük harf boyu; taban çizgisi 0'dır
const EGIM = 9;           // sağa yatıklık 9/64 (yaklaşık 8 derece)
const SOLX = 16;          // iskelet sayılarının başlangıcı: x -16'dan, y -30'dan başlar
const ALTY = 30;
const COK = 0x7fffffff;

// Makinenin 64 bit ara değerli tek komutu.
export function carp16(x, y) {
  return ((x >> 16) * y + Math.floor(((x & 65535) * y) / 65536)) | 0;
}

// Baskara'nın yedinci yüzyıldan kalma sinüs yaklaşımı: 0–180 derece alır, 1/16384 birimiyle verir.
function sinus(derece) {
  const p = Math.imul(derece, 180 - derece);
  return ((p << 16) / (40500 - p)) | 0;
}

// İki nokta arasının yaklaşık uzunluğu (yalnızca kalemin hızı için; yanılması yüzde 7'yi geçmez).
function uzunluk(dx, dy) {
  dx = dx < 0 ? -dx : dx;
  dy = dy < 0 ? -dy : dy;
  return dx > dy ? dx + (Math.imul(dy, 3) >> 3) : dy + (Math.imul(dx, 3) >> 3);
}

// ---- yazı kalıpları ----

let kalip = new Uint8Array(0);            // hat.txt'in baytları (Windows-1254)
const yer = new Int32Array(256);          // her harfin kalıptaki yeri; 0 = yok

const EK = { 'Ğ': 0xd0, 'İ': 0xdd, 'Ş': 0xde, 'ğ': 0xf0, 'ı': 0xfd, 'ş': 0xfe, 'ˆ': 0x88,
  '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97 };

export function kodla(dizge) {            // JS dizgesi -> Windows-1254 baytları
  return Uint8Array.from(dizge, (h) => EK[h] ?? (h.charCodeAt(0) < 256 ? h.charCodeAt(0) : 63));
}

export function hatYukle(dizge) {
  kalip = kodla(dizge + '\n');
  yer.fill(0);
  let i = 0;
  while (i < kalip.length) {
    let k = kalip[i++];
    if (k === 94) k = kalip[i++] - 48;    // ^1 ... ^8: süsler
    if (k !== 35 && k !== 10) yer[k] = i; // # ile başlayan satır açıklamadır
    if (k !== 10) while (kalip[i++] !== 10);
  }
}

// Bir karakterin gösterdiği sayı: '(' 0, ')' 1, ... '~' 85. Ters bölü (92) kullanılmaz.
function sayi(i) {
  const k = kalip[i];
  return k > 92 ? k - 41 : k - 40;
}

// ---- kalem ----

let T;                    // tuval: { en, boy, satir, veri }, her satır `satir` bayt, düşük bit solda
let kx, ky;               // ucun ortası
let ux, uy, vx, vy;       // ucun yarım eni (u) ve yarım kalınlığı (v)
let olcek;                // bir iskelet biriminin boyu (1/65536 nokta)
let yol, ilk, son;        // gidilen yol; boyamanın başladığı ve kalemin duracağı yer
let basili;               // kalem kâğıda değiyor mu
const solu = new Int32Array(4096), sagi = new Int32Array(4096);
const nx = new Int32Array(64), ny = new Int32Array(64);

function yatay(y, a, b) {                 // y satırında a..b-1 noktalarını boyar
  if (a < 0) a = 0;
  if (b > T.en) b = T.en;
  if (a >= b) return;
  const s = Math.imul(y, T.satir);
  let p = s + (a >> 3);
  const q = s + ((b - 1) >> 3);
  const bas = 255 << (a & 7), bit = 255 >> (7 - ((b - 1) & 7));
  if (p === q) { T.veri[p] |= bas & bit; return; }
  T.veri[p] |= bas;
  while (++p < q) T.veri[p] = 255;
  T.veri[q] |= bit;
}

function kenar(xa, ya, xb, yb) {          // çokgenin bir kenarı: değdiği satırların uçlarını genişletir
  if (ya > yb) { let t = xa; xa = xb; xb = t; t = ya; ya = yb; yb = t; }
  let j = (ya + 127) >> 8, m = (yb + 127) >> 8;
  if (j < 0) j = 0;
  if (m > T.boy) m = T.boy;
  for (; j < m; j++) {
    const x = (xa + ((Math.imul((j << 8) + 128 - ya, xb - xa) / (yb - ya)) | 0) + 127) >> 8;
    if (x < solu[j]) solu[j] = x;
    if (x > sagi[j]) sagi[j] = x;
  }
}

function boya(xa, ya, xb, yb) {           // uç a'dan b'ye giderken süpürdüğü altıgen
  let h = uy < 0 ? -uy : uy;
  h += vy;
  let j = ((ya < yb ? ya : yb) - h) >> 8, m = ((ya > yb ? ya : yb) + h) >> 8;
  if (j < 0) j = 0;
  if (m >= T.boy) m = T.boy - 1;
  for (let i = j; i <= m; i++) { solu[i] = COK; sagi[i] = -COK; }
  let px = ux + vx, py = uy + vy;         // köşeler: u+v, v-u, -u-v, u-v
  let qx = vx - ux, qy = vy - uy;
  for (let i = 0; i < 4; i++) {
    kenar(xa + px, ya + py, xa + qx, ya + qy);
    kenar(xb + px, yb + py, xb + qx, yb + qy);
    kenar(xa + px, ya + py, xb + px, yb + py);
    const tx = px, ty = py;
    px = qx; py = qy; qx = -tx; qy = -ty;
  }
  for (; j <= m; j++) yatay(j, solu[j], sagi[j]);
}

function sur(x, y) {                      // kalemi (x, y)'ye sürer; ilerleme biterse yolda durur
  const dx = x - kx, dy = y - ky, u = uzunluk(dx, dy), k = son - yol;
  if (k <= 0) return;
  if (u > k) { x = kx + ((Math.imul(dx, k) / u) | 0); y = ky + ((Math.imul(dy, k) / u) | 0); }
  if (yol + u > ilk) boya(kx, ky, x, y);
  basili = 1;
  kx = x; ky = y;
  yol += u < k ? u : k;
}

function kaldir(x, y) {                   // kalemi havadan (x, y)'ye götürür; hava yolu yarı sayılır
  const dx = x - kx, dy = y - ky, u = uzunluk(dx, dy) >> 1, k = son - yol;
  if (k <= 0) return;
  if (u > k) { x = kx + carp16(dx, ((k << 8) / u << 8) | 0); y = ky + carp16(dy, ((k << 8) / u << 8) | 0); }
  basili = 0;
  kx = x; ky = y;
  yol += u < k ? u : k;
}

function yay(x1, y1, x2, y2) {            // bulunduğu yerden (x2, y2)'ye, (x1, y1)'e doğru bükülen yay
  const x0 = kx, y0 = ky, dx = x0 - x1 - x1 + x2, dy = y0 - y1 - y1 + y2;
  let d = (dx < 0 ? -dx : dx) + (dy < 0 ? -dy : dy), n = 1, b = 0;
  while (d > 64) { d >>= 2; n <<= 1; b += 2; }
  while (uzunluk(x2 - x0, y2 - y0) > n << 14) { n <<= 1; b += 2; }
  for (let i = 1; i <= n && yol < son; i++) {
    const p = Math.imul(n - i, n - i), q = Math.imul(i + i, n - i), r = Math.imul(i, i);
    sur((Math.imul(x0, p) + Math.imul(x1, q) + Math.imul(x2, r)) >> b,
        (Math.imul(y0, p) + Math.imul(y1, q) + Math.imul(y2, r)) >> b);
  }
}

// ---- harf ----

function harf(kod, x, y, sagX, yukY) {    // (sagX, yukY): başka harfin parçasıysa kayması
  let i = yer[kod];
  if (i === 0) return 0;
  const en = sayi(i++);
  while (kalip[i] === 32) {
    i++;
    if (kalip[i] === 43) {                // +harf x y: başka bir harfi parça olarak kullan
      harf(kalip[i + 1], x, y, sagX + sayi(i + 2) - SOLX, yukY + sayi(i + 3) - ALTY);
      i += 4;
      continue;
    }
    let n = 0;
    while (kalip[i] > 32) {
      const gx = sayi(i) - SOLX + sagX, gy = sayi(i + 1) - ALTY + yukY;
      nx[n] = x + carp16((Math.imul(gx, 64) + Math.imul(gy, EGIM)) << 2, olcek);
      ny[n++] = y - carp16(gy << 8, olcek);
      i += 2;
    }
    kaldir(nx[0], ny[0]);
    for (let k = 1; k < n - 2; k++) yay(nx[k], ny[k], (nx[k] + nx[k + 1]) >> 1, (ny[k] + ny[k + 1]) >> 1);
    if (n > 2) yay(nx[n - 2], ny[n - 2], nx[n - 1], ny[n - 1]);
    else yay((nx[0] + nx[n - 1]) >> 1, (ny[0] + ny[n - 1]) >> 1, nx[n - 1], ny[n - 1]);
  }
  return en;
}

// Ucun kalınlığı: ucun doğrultusunda çekilen kıl çizgi her sütunda tam 1 (iri yazıda 2, 3 ...)
// nokta tutsun; ne kopar ne de kabarır.
function kalinlik(iz, s, c) {
  let k = (iz + 2) / 5 | 0;
  if (k < 1) k = 1;
  return Math.imul(k, c > s ? c : s) >> 6;
}

// Bir boya yaraşan kalem ucu: düz inişlerin izi tam sayıda nokta kalınlığında olur, böylece
// 1 bitlik ekranda bütün dikey çizgiler eşit çıkar.
export function hatUcu(boyut, aci) {
  const a = aci || 40, s = sinus(a), c = sinus(90 + a);
  let iz = ((boyut << 1) + 7) / 14 | 0;   // boyutun yedide biri kadar nokta
  if (iz < 2) iz = 2;
  const t = kalinlik(iz, s, c);
  return (((iz << 14) - (Math.imul(t, s + (Math.imul(c, EGIM) >> 6)) >> 8)) << 8) / (c - (Math.imul(s, EGIM) >> 6)) | 0;
}

// metin'i yazar. (x, y): ilk harfin sol alt köşesi, taban çizgisi üstünde (nokta).
//   boyut     x yüksekliği (nokta): küçük harfler tam bu kadar satır tutar
//   uc        ucun eni (1/256 nokta); 0 ise boyuta yaraşanı
//   aci       ucun açısı (derece); 0 ise 40
//   ilerleme  kalemin alacağı yol (nokta); verilmezse ya da eksiyse sonuna dek
//   once      daha önce boyanmış yol (nokta); canlandırmada her karede yalnız yeni parça boyanır
// Kalemin yerini, kâğıda değip değmediğini, aldığı yolu ve yazının enini döndürür.
export function hatCiz(tuval, metin, x, y, boyut, uc = 0, aci = 0, ilerleme = -1, once = 0) {
  const m = typeof metin === 'string' ? kodla(metin) : metin;
  const a = aci || 40, s = sinus(a), c = sinus(90 + a);
  const w = uc || hatUcu(boyut, a);
  const t = kalinlik(Math.imul(w, c) >> 22, s, c);
  T = tuval;
  ux = Math.imul(w, c) >> 15; uy = -(Math.imul(w, s) >> 15);
  vx = Math.imul(t, s) >> 15; vy = Math.imul(t, c) >> 15;
  olcek = (((boyut << 8) - 2 * (vy - uy)) << 8) / XBOY | 0;
  let hx = (x << 8) + ux + vx;
  const hy = (y << 8) - vy + uy;
  kx = hx; ky = hy; basili = 0;
  yol = 0;
  ilk = once << 8;
  son = ilerleme < 0 ? COK : ilerleme << 8;
  for (let i = 0; i < m.length; i++) {
    const en = harf(m[i], (hx + 128) & -256, hy, 0, 0);
    hx += Math.imul(en, olcek) >> 8;
  }
  return { x: kx >> 8, y: ky >> 8, basili, bitti: yol < son, yol: (yol + 255) >> 8, en: (hx >> 8) - x };
}

const BOS = { en: 0, boy: 0, satir: 0, veri: new Uint8Array(0) };

// Hiçbir şey boyamadan ölçer: { en, yol }.
export function hatOlc(metin, boyut, uc = 0, aci = 0) {
  return hatCiz(BOS, metin, 0, 0, boyut, uc, aci, -1, COK >> 8);
}

export const IZGARA = { XBOY, EGIM, SOLX, ALTY };
