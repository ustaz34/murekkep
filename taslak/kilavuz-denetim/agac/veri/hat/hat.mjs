// hat.mjs — Mürekkep'in hattatı
//
// Buradaki harfler çizilmiş resimler değil, kesik uçlu bir kalemin izleyeceği yollardır. hat.txt
// her harfin iskeletini tutar; bu dosya kalemi o iskeletin üstünde sürer. Kalemin ucu ince bir
// dikdörtgendir ve açısı hiç değişmez: aşağı inerken kalın, ucunun doğrultusunda çıkarken kıl
// gibi ince yazar. Kalınlık ve incelik harflerde yazılı değildir, kalemden doğar.
//
// Makinedeki karşılığı kaynak/hat.kalem'dir; ikisi nokta nokta aynı yazar. Bu yüzden burada da
// yalnızca 32 bitlik tam sayı vardır; tek ayrıcalık, makinenin 64 bit ara değerli komutu olan
// carp16'dır. Bölme sıfıra doğru keser, sağa kaydırma işareti korur. Uzunluk birimi 1/256
// noktadır (256 = bir nokta); y aşağı doğru artar.

const XBOY = 24;          // iskelette küçük harf boyu; taban çizgisi 0'dır, y yukarı doğru artar
const EGIM = 9;           // sağa yatıklık 9/64, yaklaşık 8 derece; iskeletler dik çizilmiştir
const SOLX = 16;          // iskelet sayılarının başlangıcı: x -16'dan, y -30'dan başlar
const ALTY = 30;
const NOKTA = 64;         // bir çizgide en çok bu kadar denetim noktası olur
const COK = 0x7fffffff;

// (x · y) >> 16, 64 bit ara değerle
export function carp16(x, y) {
  return ((x >> 16) * y + Math.floor(((x & 65535) * y) / 65536)) | 0;
}

// Baskara'nın yedinci yüzyıldan kalma sinüs yaklaşımı: 0–180 derece alır, 1/16384 birimiyle verir.
function sinus(derece) {
  const p = Math.imul(derece, 180 - derece);
  return ((p << 16) / (40500 - p)) | 0;
}

// Yaklaşık uzunluk: yalnızca kalemin hızı için kullanılır, yanılması yüzde 7'yi geçmez.
function boyu(dx, dy) {
  dx = dx < 0 ? -dx : dx;
  dy = dy < 0 ? -dy : dy;
  return dx > dy ? dx + (Math.imul(dy, 3) >> 3) : dy + (Math.imul(dx, 3) >> 3);
}

// ---------------------------------------------------------------- yazı kalıpları

let kalip = new Uint8Array(0);            // hat.txt'in baytları (Windows-1254)
const yer = new Int32Array(256);          // her harfin kalıptaki yeri; 0 = yok

const EK = { 'Ğ': 0xd0, 'İ': 0xdd, 'Ş': 0xde, 'ğ': 0xf0, 'ı': 0xfd, 'ş': 0xfe, 'ˆ': 0x88,
  '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97 };

export function kodla(dizge) {            // dizge -> Windows-1254 baytları; bilinmeyen harf ?
  return Uint8Array.from(dizge, (h) => EK[h] ?? (h.charCodeAt(0) < 256 ? h.charCodeAt(0) : 63));
}

export function hatYukle(dizge) {         // hat.txt'in içeriğini alır, harflerin yerini bulur
  kalip = kodla(dizge + '\n');
  yer.fill(0);
  let i = 0;
  while (i < kalip.length) {
    let k = kalip[i++];
    if (k === 94) k = kalip[i++] - 48;    // ^1 ... ^8: süsler (1–8 kodları)
    if (k !== 35 && k !== 10) yer[k] = i; // # ile başlayan satır açıklamadır
    if (k !== 10) while (kalip[i++] !== 10);
  }
}

function yolSayisi(i) {                   // bir karakterin sayısı: ( 0, ) 1, ... ~ 85; \ kullanılmaz
  const k = kalip[i];
  return k > 92 ? k - 41 : k - 40;
}

// ---------------------------------------------------------------- kalem

let T;                    // tuval: { en, boy, satir, veri }; satır başına `satir` bayt, düşük bit solda
let kx, ky;               // ucun ortası
let ux, uy, vx, vy;       // ucun yarım eni (u) ve yarım kalınlığı (v)
let olcek;                // bir iskelet biriminin boyu, 1/65536 nokta
let sure, ilk, son;       // geçen süre; boyamanın başladığı ve kalemin duracağı an
let hava;                 // kalem havadaysa kâğıttan yüksekliği, kâğıttaysa 0
const solu = new Int32Array(4096), sagi = new Int32Array(4096);     // tuval en çok 4096 satırdır
const nx = new Int32Array(NOKTA), ny = new Int32Array(NOKTA);

function yatay(a, b, y) {                 // y satırında a..b-1 noktalarını boyar
  if (a < 0) a = 0;
  if (b > T.en) b = T.en;
  if (a >= b) return;
  let p = Math.imul(y, T.satir) + (a >> 3), n = ((b - 1) >> 3) - (a >> 3), maske = 255 << (a & 7);
  for (; n > 0; n--) { T.veri[p++] |= maske; maske = 255; }
  T.veri[p] |= maske & (255 >> (7 - ((b - 1) & 7)));
}

function kenar(xa, ya, xb, yb) {          // çokgenin bir kenarı: geçtiği satırların uçlarını açar
  if (ya > yb) { let t = xa; xa = xb; xb = t; t = ya; ya = yb; yb = t; }
  let j = (ya + 127) >> 8, m = (yb + 127) >> 8;     // ortası kenarın boyu içinde kalan satırlar
  if (j < 0) j = 0;
  if (m > T.boy) m = T.boy;
  for (; j < m; j++) {
    const x = (xa + ((Math.imul((j << 8) + 128 - ya, xb - xa) / (yb - ya)) | 0) + 127) >> 8;
    if (x < solu[j]) solu[j] = x;
    if (x > sagi[j]) sagi[j] = x;
  }
}

// Ucun a'dan b'ye giderken süpürdüğü altıgeni boyar. p ve karşıtı ucun gidişe en dik iki
// köşesidir, yan kenarları onlar çizer; q öteki iki köşeden arkada kalanıdır.
function supur(xa, ya, xb, yb) {
  const dx = xb - xa, dy = yb - ya;
  let px = ux + vx, py = uy + vy, qx = vx - ux, qy = vy - uy;
  let e = Math.imul(dx, py) - Math.imul(dy, px), f = Math.imul(dx, qy) - Math.imul(dy, qx);
  if (e < 0) e = -e;
  if (f < 0) f = -f;
  if (f > e) { let t = px; px = qx; qx = t; t = py; py = qy; qy = t; }
  if (Math.imul(dx, qx) + Math.imul(dy, qy) > 0) { qx = -qx; qy = -qy; }
  const h = vy - uy;                      // ucun yarım yüksekliği
  let j = ((ya < yb ? ya : yb) - h) >> 8, m = ((ya > yb ? ya : yb) + h) >> 8;
  if (j < 0) j = 0;
  if (m >= T.boy) m = T.boy - 1;
  for (let i = j; i <= m; i++) { solu[i] = COK; sagi[i] = -COK; }
  kenar(xa + px, ya + py, xa + qx, ya + qy);
  kenar(xa + qx, ya + qy, xa - px, ya - py);
  kenar(xa - px, ya - py, xb - px, yb - py);
  kenar(xb - px, yb - py, xb - qx, yb - qy);
  kenar(xb - qx, yb - qy, xb + px, yb + py);
  kenar(xb + px, yb + py, xa + px, ya + py);
  for (; j <= m; j++) yatay(solu[j], sagi[j], j);
}

function kalemiSur(x, y, ek) {            // kalemi (x, y)'ye sürer; süre biterse yolda durur
  const dx = x - kx, dy = y - ky, u = boyu(dx, dy) + ek, k = son - sure;
  if (k <= 0) return;
  if (u > k) { x = kx + (Math.imul(dx, k) / u | 0); y = ky + (Math.imul(dy, k) / u | 0); }
  if (sure + u > ilk) supur(kx, ky, x, y);
  kx = x; ky = y;
  hava = 0;
  sure += u < k ? u : k;
}

function kalemiKaldir(x, y) {             // kalemi havadan (x, y)'ye götürür: iki kat hızlı gider
  const dx = x - kx, dy = y - ky, u = boyu(dx, dy) >> 1, k = son - sure;
  if (k <= 0) return;
  hava = 0;
  if (u > k) {
    const oran = ((k << 8) / u | 0) << 8;
    x = kx + carp16(dx, oran); y = ky + carp16(dy, oran);
    hava = k + k < u ? k : u - k;
  }
  kx = x; ky = y;
  sure += u < k ? u : k;
}

// Kalemi bulunduğu yerden (x2, y2)'ye, (x1, y1)'e doğru bükülerek sürer. Yol ne kadar
// bükülüyorsa o kadar yavaşlar: hattatın eli de dönüşlerde ağırlaşır.
function yay(x1, y1, x2, y2) {
  const x0 = kx, y0 = ky;
  x1 -= x0; y1 -= y0; x2 -= x0; y2 -= y0;
  const dx = x1 + x1 - x2, dy = y1 + y1 - y2;
  let d = (dx < 0 ? -dx : dx) + (dy < 0 ? -dy : dy), ek = d >> 1, n = 1, h = 16;
  while (d > 64) { d >>= 2; n <<= 1; h -= 2; }                 // kirişten sapma en çok 1/16 nokta
  while (boyu(x2, y2) > n << 14) { n <<= 1; h -= 2; }          // çarpımlar 32 bite sığsın
  ek = ek / n | 0;
  for (let i = 1; i <= n && sure < son; i++) {
    const p = Math.imul(i + i, n - i) << h, q = Math.imul(i, i) << h;
    kalemiSur(x0 + carp16(x1, p) + carp16(x2, q), y0 + carp16(y1, p) + carp16(y2, q), ek);
  }
}

// ---------------------------------------------------------------- harf

// Bir harfi yazar, enini döndürür. (sagX, yukY): başka bir harfin parçasıysa kayması
function harfiYaz(kod, x, y, sagX, yukY) {
  let i = yer[kod];
  if (i === 0) return 0;
  const en = yolSayisi(i++);
  while (kalip[i] === 32) {
    i++;
    if (kalip[i] === 38) {                // &harf x y: başka bir harfi parça olarak kullan
      harfiYaz(kalip[i + 1], x, y, sagX + yolSayisi(i + 2) - SOLX, yukY + yolSayisi(i + 3) - ALTY);
      i += 4;
      continue;
    }
    let n = 0;                            // bir çizgi: denetim noktaları
    while (kalip[i] > 32) {
      const gx = yolSayisi(i) - SOLX + sagX, gy = yolSayisi(i + 1) - ALTY + yukY;
      nx[n] = x + carp16((gx << 8) + (Math.imul(gy, EGIM) << 2), olcek);
      ny[n] = y - carp16(gy << 8, olcek);
      n++;
      i += 2;
    }
    kalemiKaldir(nx[0], ny[0]);           // sonra komşu noktaların ortalarından geçen düzgün eğri
    for (let k = 1; k < n - 2; k++) yay(nx[k], ny[k], (nx[k] + nx[k + 1]) >> 1, (ny[k] + ny[k + 1]) >> 1);
    if (n > 2) yay(nx[n - 2], ny[n - 2], nx[n - 1], ny[n - 1]);
    else yay((nx[0] + nx[1]) >> 1, (ny[0] + ny[1]) >> 1, nx[1], ny[1]);
  }
  return en;
}

// Ucun kalınlığı: ucun doğrultusunda çekilen kıl çizgi her sütunda tam k nokta tutsun; ne kopsun
// ne kabarsın. Olağan yazıda k = 1'dir, uç büyüdükçe ağır ağır artar.
function kalinlik(k, s, c) {
  return Math.imul(k < 1 ? 1 : k, c > s ? c : s) >> 6;
}

// Bir boya yaraşan kalem ucunun eni. Düz inişlerin izi boyun yedide biri kadar ve tam sayıda
// nokta kalınlığında olur; böylece 1 bitlik ekranda bütün dikey çizgiler eşit çıkar.
export function hatUcu(boyut, aci = 0) {
  const a = aci || 40, s = sinus(a), c = sinus(90 + a);
  let iz = ((boyut << 1) + 7) / 14 | 0;
  if (iz < 2) iz = 2;
  const t = kalinlik((iz + 2) / 5 | 0, s, c);
  return (((iz << 14) - (Math.imul(t, s + (Math.imul(c, EGIM) >> 6)) >> 8)) << 8) / (c - (Math.imul(s, EGIM) >> 6)) | 0;
}

// metin'i yazar.
//   x, y      yazının başladığı yer (nokta); y taban çizgisidir
//   boyut     x yüksekliği, yani kolsuz küçük harflerin boyu (nokta). Eksiyse yazı (x, y)
//             çevresinde yarım tur dönük, baş aşağı yazılır.
//   uc        ucun eni (1/256 nokta); 0 ise boyuta yaraşanı
//   aci       ucun açısı (derece, 20–70); 0 ise 40
//   ilerleme  yazmaya ayrılan süre; birimi, kalemin düz yolda bir nokta gitme süresidir. Eksiyse
//             yazının tamamı.
//   once      daha önce verilmiş ilerleme: o ana kadar sürülmüş mürekkep yeniden boyanmaz
// Kalemin yerini (x, y), havadaysa yüksekliğini (hava), geçen süreyi, yazının enini (kalem yarı
// yolda dursa da tamamının) ve bitip bitmediğini döndürür.
export function hatCiz(tuval, metin, x, y, boyut, uc = 0, aci = 0, ilerleme = -1, once = 0) {
  const m = typeof metin === 'string' ? kodla(metin) : metin;
  const b = boyut < 0 ? -boyut : boyut, a = aci || 40, s = sinus(a), c = sinus(90 + a), w = uc || hatUcu(b, a);
  const t = kalinlik(((Math.imul(w, c) >> 21) + 5) / 10 | 0, s, c);
  T = tuval;
  ux = Math.imul(w, c) >> 15; uy = -(Math.imul(w, s) >> 15);
  vx = Math.imul(t, s) >> 15; vy = Math.imul(t, c) >> 15;
  olcek = (((b << 8) - 2 * (vy - uy)) << 8) / XBOY | 0;
  let hx = ux + vx, hy = uy - vy;         // ilk harfin başlangıcı: uç tabana ve sol kenara dayalı
  if (boyut < 0) { hx = -hx; hy = -hy; olcek = -olcek; }
  hx += x << 8; hy += y << 8;
  kx = hx; ky = hy; hava = 0;
  sure = 0;
  ilk = once << 8;
  son = ilerleme < 0 ? COK : ilerleme << 8;
  for (let i = 0; i < m.length; i++) {
    const en = harfiYaz(m[i], (hx + 128) & -256, hy, 0, 0);
    hx += Math.imul(en, olcek) >> 8;
  }
  return { x: kx >> 8, y: ky >> 8, hava: (hava + 255) >> 8, sure: (sure + 255) >> 8, en: (hx >> 8) - x, bitti: sure < son };
}

// Hiçbir şey boyamadan ölçer: { en, sure }
export function hatOlc(metin, boyut, uc = 0, aci = 0) {
  return hatCiz({ en: 0, boy: 0, satir: 0, veri: solu }, metin, 0, 0, boyut, uc, aci, -1, COK >> 8);
}

export const IZGARA = { XBOY, EGIM, SOLX, ALTY, NOKTA };
