// Sazende'nin sesi: makine kendi kendine taksim eder.
//
// Bu dosya Mürekkep makinesinin kurallarıyla yazılmıştır: yalnızca 32 bitlik taşan tam sayılar
// ve kesir(x, y) = (x · y) >> 16. Kayan nokta yoktur. Bütün diziler tek bir bellekte durur
// (B), adresler sayıdır; B[a + i] Kalem'deki a[i]'nin karşılığıdır. Büyük harfle başlayan
// adlar genel değişken ya da sabittir. Kuramı ve işleyişi OKU.md anlatır.

import { MAKAMLAR, KALIPLAR, PLANLAR, HÜCRELER, SÜSLER, ÇALGILAR } from './makamlar.mjs';

// ---------------------------------------------------------------- bellek ve sayılar

const B = new Int32Array(1 << 16);
let Boş = 0;
const yer = (n) => { const a = Boş; Boş += n; return a; };

const kesir = (x, y) => (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0;
const K = (x) => Math.round(x * 65536);               // yalnızca sabitler için: Kalem'de 0.35 gibi
const harf = (m, i) => m.charCodeAt(i) | 0;           // Kalem'de m{i}; metnin sonunda 0

let Tohum = 1206;
function rastgele(n) {
  let t = Tohum;
  t ^= t << 13; t ^= t >>> 17; t ^= t << 5;
  Tohum = t;
  return (t >>> 1) % n;
}
const mutlak = (x) => (x < 0 ? -x : x);
const arada = (x, a, b) => (x < a ? a : x > b ? b : x);

// Tam açı 4096 birimdir.
const Sinüs = yer(4096);
for (let i = 0; i < 1025; i++) {
  const x = i << 6, k = kesir(x, x);
  const s = kesir(x, K(1.5708) - kesir(k, K(0.646) - kesir(k, K(0.0795) - kesir(k, K(0.0043)))));
  B[Sinüs + i] = s;
  B[Sinüs + 2048 - i] = s;
  B[Sinüs + 2048 + i] = -s;
  B[Sinüs + (4096 - i & 4095)] = -s;
}
const sin = (a) => B[Sinüs + (a & 4095)];
const kos = (a) => B[Sinüs + (a + 1024 & 4095)];

// ---------------------------------------------------------------- perdeler

// Perdeler koma ile sayılır; bir sekizli 53 komadır. İnce ölçü 1/256 komadır ("ince").
// 0 koma rast perdesidir ve 146,83 Hz'dir; dizide RAST kadar kaydırılmış durur.
const RAST = 106, KOMA_SAYISI = 372;
const Periyot = yer(KOMA_SAYISI);                     // bir titreşimin süresi, örnek (16.16)
let P = 39366925;
for (let k = 0; k < KOMA_SAYISI; k++) {
  B[Periyot + k] = P;
  P -= kesir(P, 54497) >> 6;                          // 1 − 2^(−1/53) = 54497 / 2^22
}

// ---------------------------------------------------------------- gövde

// Telin gücü gövdeye bir basamak gibi biner. Gövdenin bu basamağa yanıtı baştan hesaplanır ve
// mızrap vuruşunun içine konur; böylece çalarken süzgeç gerekmez. Yanıt 48 kipin toplamıdır:
// kipler 1/8 sekizli arayla dizilir, tohumla hafifçe serpilir; genlikleri metindeki harflerdir
// (A 0 dB, her harf 1,5 dB aşağısı).
const GÖVDE = 2048, PAY = 512;
const Gövde = yer(PAY + GÖVDE + 64) + PAY;

function gövdeKur(kipler, q, tohum) {
  B.fill(0, Gövde - PAY, Gövde + GÖVDE + 64);
  Tohum = tohum;
  let u = 20 << 16;                                   // 1/4096 tur: 20 birim = 107,7 Hz
  for (let k = 0; k < 48; k++) {
    const v = u + kesir(u, (rastgele(256) - 128) * 46) + 32768 >> 16;
    let g = 1 << 22;
    let c = harf(kipler, k) - 65;
    if (c > 31) c -= 6;
    for (; c > 0; c--) g -= kesir(g, 10394);
    if (rastgele(2)) g = -g;
    const t = v * 25735 >> 8;                         // tur → radyan
    const r = 65536 - (t / q | 0), h = kesir(kos(v) * 2, 65536 - (t / q >> 1));
    let a = 0, b = kesir(g, sin(v));
    for (let n = 1; n < GÖVDE; n++) {
      B[Gövde + n] += b;
      const y = kesir(b, h) - kesir(a, r) | 0;
      a = b; b = y;
    }
    u = kesir(u, 71468);
  }
  for (let n = 0; n < 256; n++) {                     // sonu yumuşakça sıfıra insin
    const i = Gövde + GÖVDE - 1 - n;
    B[i] = (B[i] >> 8) * n;
  }
}

// ---------------------------------------------------------------- teller

const ÖBEK = 32;                                      // sesler 32 örneklik öbeklerle üretilir
const TEL = 6;                                        // 0 1 nağme çifti, 2 3 4 dem telleri, 5 boş
const GERİ = 1024, BANT = 4096;                       // telin belleği: geçmişi ve yazılacak yeri

// Bir telin kaydı
const HALKA = 0, PERDE = 1, HEDEF = 2, KAYMA = 3, BOY = 4, H0 = 5, H1 = 6, H2 = 7;
const SÖN = 8, KALAN = 9, VUR = 10, EN = 11, GÜÇ = 12, PARLAK = 13, SÜZ = 14;
const OYNAK = 15, TİTREK = 16, EVRE = 17, ETKİ = 18, AYRI = 19, CAN = 20, KAYIT = 21;

const Teller = yer(TEL * KAYIT);
for (let t = 0; t < TEL; t++) B[Teller + t * KAYIT + HALKA] = yer(GERİ + BANT);
const Karışım = yer(ÖBEK);
let Yaz = GERİ;                                       // bantta sıradaki örneğin yeri

// Çalgının telleri
let Kayıp = 0, Hava = 0, Boğuk = 0, Dar = 0, Oran = 0, Uç = 0, Kıvrak = 0;

// Telin boyunu verilen perdeye ayarlar. Halka üç musluklu tek bir süzgeçle kapanır: süzgeç
// hem gecikmenin kesirli kısmını (d), hem telin kaybını (g), hem tizlerin çabuk sönmesini
// (Boğuk) sağlar.
function telAyar(s, ince) {
  const k = ince >> 8;
  let p = B[Periyot + k];
  p += kesir(B[Periyot + k + 1] - p, (ince & 255) << 8);
  const n = p - 32768 >> 16, d = p - 65536 - (n << 16);
  const q = kesir(d, d), g = 65536 - Kayıp - kesir(p, Hava);
  B[s + BOY] = n;
  B[s + H0] = kesir(q - d + Boğuk >> 1, g);
  B[s + H1] = kesir(65536 - q - Boğuk, g);
  B[s + H2] = kesir(q + d + Boğuk >> 1, g);
}

// Telin i .. son arasındaki örneklerini üretir, karışıma katar.
function telYürüt(s, i, son, h0, h1, h2) {
  const y = B[s + HALKA] + Yaz, o = y - B[s + BOY], e = B[s + ETKİ];
  let b = B[o + i - 1], c = B[o + i - 2];
  for (; i < son; i += 2) {
    let k = B[Karışım + i];
    const a = B[o + i];
    let z = kesir(a, h0) + kesir(b, h1) + kesir(c, h2) + kesir(k, e) | 0;
    B[y + i] = z;
    B[Karışım + i] = k + z;
    k = B[Karışım + 1 + i];
    c = B[o + 1 + i];
    z = kesir(c, h0) + kesir(a, h1) + kesir(b, h2) + kesir(k, e) | 0;
    B[y + 1 + i] = z;
    B[Karışım + 1 + i] = k + z;
    b = c; c = a;
  }
  B[s + CAN] = B[y + son - 1];
}

function telÖbek(s) {
  if (B[s + VUR] < GÖVDE) {                           // mızrabın vuruşunu tele kat
    const v = Gövde + B[s + VUR], w = v - B[s + EN];
    const o = B[s + HALKA] + Yaz - B[s + BOY];
    const p = B[s + PARLAK], g = B[s + GÜÇ];
    let f = B[s + SÜZ];
    for (let i = 0; i < ÖBEK; i++) {
      f += kesir(B[v + i] - B[w + i] - f, p);
      B[o + i] += kesir(f, g);
    }
    B[s + SÜZ] = f;
    B[s + VUR] += ÖBEK;
  }
  let i = 0;
  while (i < ÖBEK) {
    let j = ÖBEK;
    if (B[s + PERDE] !== B[s + HEDEF] || B[s + OYNAK] || B[s + TİTREK]) {
      j = i + 16;                                     // perde kayıyor ya da titriyor
      const f = B[s + HEDEF] - B[s + PERDE], h = B[s + KAYMA];
      B[s + PERDE] += arada(f, -h, h);
      B[s + EVRE] += 18;                              // saniyede altı titreyiş
      B[s + TİTREK] += (B[s + OYNAK] << 7) - B[s + TİTREK] >> 7;    // giderek genişler
      telAyar(s, B[s + PERDE] + (kesir(B[s + TİTREK], sin(B[s + EVRE])) >> 7) + B[s + AYRI]);
    }
    let h0 = B[s + H0], h1 = B[s + H1], h2 = B[s + H2];
    if (B[s + SÖN]) {                                 // mızrap değdi: eski ses bir tur kısılır
      if (B[s + SÖN] < j - i) j = i + B[s + SÖN];
      B[s + SÖN] -= j - i;
      const k = B[s + KALAN];
      h0 = kesir(h0, k); h1 = kesir(h1, k); h2 = kesir(h2, k);
    }
    telYürüt(s, i, j, h0, h1, h2);
    i = j;
  }
}

// t telini "ince" perdesinde çeker. oynak: sesin kıvrımı, 1/256 koma; eksiyse önce pese iner,
// sonra tize döner. geç: vuruş kaç örnek sonra başlasın.
function çek(t, ince, şiddet, oynak, geç) {
  const s = Teller + t * KAYIT;
  B[s + KALAN] = B[s + HEDEF] === ince ? K(0.35) : K(0.1);
  B[s + PERDE] = ince;
  B[s + HEDEF] = ince;
  B[s + OYNAK] = oynak;
  B[s + TİTREK] = 0;
  B[s + EVRE] = 0;
  telAyar(s, ince + B[s + AYRI]);
  B[s + SÖN] = B[s + BOY] + 3 & -2;
  B[s + VUR] = -geç;
  B[s + SÜZ] = 0;
  B[s + EN] = Dar + (B[s + BOY] * Oran >> 8) + rastgele(3) + 1;
  B[s + GÜÇ] = şiddet * şiddet;
  B[s + PARLAK] = Uç + şiddet * 150;
}

// ---------------------------------------------------------------- yankı ve çıkış

// Küçük bir kubbe: yarım hızda dönen tek halka. Bellek hep aynı yönde kayar; bir yere yazılan
// örnek n adım sonra n ilerideki yerden okunur.
const YANKI = 1600;
const Yankı = yer(YANKI + 2048);
let Yy = 2048, Loş = 0, Önceki = 0, Taban = 0;

let Yankılık = 0;

function çıkış(t) {
  if (Yy < 16) { B.copyWithin(Yankı + 2048, Yankı + Yy, Yankı + Yy + YANKI); Yy = 2048; }
  // geçirgen süzgeçler: 0+41, 42+73, 116+107 | 224..: bant 1 (313) | 538+283 | 822: bant 2 (401)
  const Y = Yankı;
  let l = Loş, ö = Önceki, q = Taban, i = Yy;
  for (let j = 0; j < ÖBEK; j += 2) {
    i--;
    const x0 = B[Karışım + j], x1 = B[Karışım + 1 + j];
    let v = x0 + x1 >> 1;
    q += v - q >> 8;                                  // 7 Hz'in altı: duyulmaz, yer kaplar
    v = v - q >> 3;
    let d = B[Y + i + 41];
    v -= kesir(d, K(0.6)); B[Y + i] = v; v = d + kesir(v, K(0.6));
    d = B[Y + i + 115]; v -= kesir(d, K(0.71)); B[Y + i + 42] = v; v = d + kesir(v, K(0.71));
    v += kesir(B[Y + i + 1223], K(0.67));
    d = B[Y + i + 223]; v -= kesir(d, K(0.72)); B[Y + i + 116] = v; v = d + kesir(v, K(0.72));
    B[Y + i + 224] = v;
    l += kesir(B[Y + i + 537] - l, K(0.6));
    d = B[Y + i + 821]; v = l - kesir(d, K(0.53)); B[Y + i + 538] = v; v = d + kesir(v, K(0.53));
    B[Y + i + 822] = v;
    v = B[Y + i + 333] - B[Y + i + 895] + B[Y + i + 297] - B[Y + i + 935] - B[Y + i + 337] | 0;
    v = kesir(v, Yankılık);
    B[t + j] = kırp(x0 - q + (ö + v >> 1) >> 10);
    B[t + 1 + j] = kırp(x1 - q + v >> 10);
    ö = v;
  }
  Yy = i; Loş = l; Önceki = ö; Taban = q;
}

// Tavana yaklaşan sesi yumuşakça büker; hiçbir şey ±32767'yi aşamaz.
function kırp(x) {
  if (x > 20000) { x = arada(x - 20000, 0, 25534); return 20000 + x - Math.trunc(x * x / 51068); }
  if (x < -20000) { x = arada(-20000 - x, 0, 25534); return -20000 - x + Math.trunc(x * x / 51068); }
  return x;
}

function öbek(t) {
  B.fill(0, Karışım, Karışım + ÖBEK);
  if (Yaz === GERİ + BANT) {                          // bant bitti: geçmişi başa al
    for (let k = 0; k < TEL; k++) {
      const h = B[Teller + k * KAYIT + HALKA];
      B.copyWithin(h, h + BANT, h + BANT + GERİ);
    }
    Yaz = GERİ;
  }
  for (let k = 0; k < TEL; k++) telÖbek(Teller + k * KAYIT);
  Yaz += ÖBEK;
  çıkış(t);
}

// ---------------------------------------------------------------- makam

const ENPEST = 4;                                     // diziler durağın 4 perde altından başlar
const Çıkan = yer(16), İnen = yer(16), Geçki = yer(16);
let Durak = 0, Güçlü = 0, Tiz = 0, Plan = 0, Asma = '', Kayıt = '';

// m metninin c harfiyle ayrılmış n. parçasının başı
function parça(m, c, n) {
  let i = 0;
  for (; n > 0; i++) if (harf(m, i) === c) n--;
  return m.slice(i);
}

// Bu parçada kaç bölük var? Bölükler boşlukla ayrılır, parça '/' ya da metin sonuyla biter.
function bölükSay(m) {
  let n = 1;
  for (let i = 0; harf(m, i) && harf(m, i) !== 47; i++) if (harf(m, i) === 32) n++;
  return n;
}

// Bir bölüğün uzunluğu
function boy(m) {
  let i = 0;
  while (harf(m, i) > 32 && harf(m, i) !== 47) i++;
  return i;
}

// Nağme yazısındaki perde harfi → derece
const derece = (c) => (c < 58 ? c - 48 : c < 97 ? c - 55 : c - 123);

// "2-1" gibi üçlüleri diziye işler; okumayı bitirdiği yeri verir.
function farklar(m, dizi) {
  let i = 0;
  for (; harf(m, i) > 47; i += 3) {
    const f = harf(m, i + 2) - 48 << 7;
    B[dizi + ENPEST + derece(harf(m, i))] += harf(m, i + 1) === 45 ? -f : f;
  }
  return m.slice(i + 1);
}

function makamKur(m) {
  Kayıt = m;
  const y = parça(m, 47, 1), d = parça(m, 47, 2);
  Durak = RAST + harf(y, 0) - 48;
  Güçlü = harf(y, 1) - 48;
  Tiz = harf(y, 2) - 48;
  Plan = (harf(y, 4) - 48) * 2;
  Asma = y.slice(5);
  let k = 0;
  for (let i = 0; i < 16; i++) {
    B[Çıkan + i] = k << 8;
    const c = harf(d, i);
    k += c === 66 ? 4 : c === 83 ? 5 : c === 75 ? 8 : c === 84 ? 9 : 12;
  }
  k = B[Çıkan + ENPEST] - (Durak << 8);               // durak kendi yerine otursun
  for (let i = 0; i < 16; i++) {
    B[Çıkan + i] -= k;
    B[İnen + i] = B[Çıkan + i];
  }
  farklar(farklar(parça(m, 47, 3), Çıkan), İnen);
  for (let i = 0; i < 16; i++) B[Geçki + i] = B[İnen + i];
  farklar(parça(m, 47, 4), Geçki);
}

// ---------------------------------------------------------------- nağme: yazıdan notalara

const NOTA = 320;
const Nd = yer(NOTA), Nu = yer(NOTA), Nb = yer(NOTA); // derece, uzunluk (4 = bir birim), bayrak
const KALIŞ = 1, AKICI = 2, GEÇKİLİ = 4, VURGU = 8;
let Nn = 0, Açık = 0, Süs = '';

function nota(d, u, b) {
  if (Nn < NOTA) {
    B[Nd + Nn] = arada(d, -4, 11);
    B[Nu + Nn] = u;
    B[Nb + Nn] = b | Açık;
    Nn++;
  }
}

// a'dan b'ye giden geçit: h hücresini her basamakta bir kez çalar. a ve b yazılmaz.
// tartı 0: eşit   1: ilk sesi uzun   2: son sesi uzun. Yol uzunsa düz ve hızlı akar.
function geçit(a, b, h, tartı) {
  const s = b < a ? -1 : 1, hızlı = (b - a) * s > 4;
  const n = hızlı ? 1 : boy(h);
  for (let i = a + s; i !== b && i !== b + s; i += s) {
    for (let j = 0; j < n; j++) {
      nota(i + derece(harf(h, j)) * s,
        hızlı ? 2 : (tartı === 1 ? j === 0 : tartı === 2 && j === n - 1) ? 6 : 3,
        j ? AKICI : AKICI | VURGU);
    }
  }
}

function süsle(d) {
  for (let i = 0; i < boy(Süs); i++) nota(d + derece(harf(Süs, i)), 3, AKICI);
}

// Nağme yazısını okur, notalara çevirir.
function oku(m) {
  let taban = 0, yol = 0, ilk = 0;
  Nn = 0; Açık = 0;
  for (let i = 0; i < boy(m); i++) {
    const c = harf(m, i), son = Nn - 1;
    if (c === 68) taban = 0;                          // D
    else if (c === 71) taban = Güçlü;                 // G
    else if (c === 84) taban = Tiz;                   // T
    else if (c === 81) taban = derece(harf(Asma, rastgele(boy(Asma))));       // Q
    else if (c === 46) B[Nu + son] += 4;              // .
    else if (c === 39) B[Nu + son] = 2;               // '
    else if (c === 58) { B[Nu + son] = 16; B[Nb + son] |= KALIŞ; }            // :
    else if (c === 62) yol = 1;                       // >
    else if (c === 40) ilk = Nn;                      // (
    else if (c === 41) yol = 2;                       // )
    else if (c === 38) süsle(B[Nd + son]);            // &
    else if (c === 33) Açık ^= GEÇKİLİ;               // !
    else {
      const d = taban + derece(c);
      if (yol === 1) geçit(B[Nd + son], d, rastgele(4) ? seç(HÜCRELER, 14) : Süs, rastgele(3));
      if (yol === 2) {                                // motifi basamak basamak kaydır
        const n = Nn - ilk, a = B[Nd + ilk], s = d < a ? -1 : 1;
        for (let k = a + s; k !== d && k !== d + s; k += s) {
          for (let j = 0; j < n; j++) nota(B[Nd + ilk + j] + k - a, 3, j ? AKICI : AKICI | VURGU);
        }
      }
      yol = 0;
      nota(d, 4, 0);
    }
  }
}

// Boşlukla ayrılmış bölüklerden, hepsi bitmeden yinelemeden, birini seçer.
const Seçilen = yer(16);
function seç(m, havuz) {
  const n = bölükSay(m);
  let r = rastgele(n), s = B[Seçilen + havuz];
  if (s === (1 << n) - 1) s = 0;
  while (s >> r & 1) r = (r + 1) % n;
  B[Seçilen + havuz] = s | 1 << r;
  return parça(m, 32, r);
}

// ---------------------------------------------------------------- icra: notalardan olaylara

const OLAY = 1500;
const On = yer(OLAY), Oi = yer(OLAY), Oş = yer(OLAY), Os = yer(OLAY);  // ne, perde, şiddet, süre
const ÇEK = 1, BAĞ = 2, DEM = 3, TİTRE = 4;
let Osay = 0, Osıra = 0, Bekle = 0;
let Birim = 0;                                        // bir birimin süresi, öbek
let Tavır = 0;                                        // son kalışın biçimi

function olay(ne, ince, şiddet, süre) {
  if (Osay < OLAY) {
    B[On + Osay] = ne; B[Oi + Osay] = ince; B[Oş + Osay] = şiddet; B[Os + Osay] = süre;
    Osay++;
  }
}

// Cümle içinde zaman: ağır girer, ortada akar, sona doğru yayılır (256: olduğu gibi).
const Eğri = yer(9);
[330, 280, 244, 224, 216, 222, 240, 280, 350].forEach((x, i) => { B[Eğri + i] = x; });

// Kalış: bir seste oyalanma. süre öbek, oynak titremenin genişliği (1/256 koma)
function kalış(ince, süre, ş, oynak, komşu) {
  let r = rastgele(5);
  if (r === Tavır) r = (r + 1) % 5;
  Tavır = r;
  let a = Birim, kalan = süre;
  if (r === 0) {                                      // bir vuruş, uzun çınlama
    olay(ÇEK, ince, ş, a);
    olay(DEM, 0, ş >> 1, a);
    olay(TİTRE, 0, oynak, a * 2);
    olay(DEM, 1, ş >> 1, 0);
    olay(TİTRE, 0, oynak * 3 >> 1, arada(süre - a * 4, a, 700));
  } else if (r === 1) {                               // hızlanıp yavaşlayan mızrap
    olay(DEM, 0, ş >> 1, 0);
    a = a * 7 >> 3;
    while (kalan > a * 2) {
      olay(ÇEK, ince, ş + rastgele(16), a);
      kalan -= a;
      if (kalan * 5 > süre * 2) a = arada(a * 7 >> 3, 60, 400);
      else a = a * 9 >> 3;
      ş = arada(ş - 4, 70, 255);
    }
    olay(ÇEK, ince, ş + 24, a * 2);
    olay(TİTRE, 0, oynak, a);
  } else if (r === 2) {                               // ses, dem, ses, dem
    for (let j = 0; kalan > 0; j++) {
      if (j & 1) olay(DEM, j >> 1 & 1, ş * 5 >> 3, a);
      else olay(ÇEK, ince, ş - j * 5, a);
      kalan -= a;
      a += a >> 4;
    }
    olay(ÇEK, ince, ş - 30, a);
    olay(TİTRE, 0, oynak, a * 2);
  } else if (r === 3) {                               // düz vuruşlar, sonra çınlama
    olay(DEM, 0, ş >> 1, 0);
    for (let j = 3 + rastgele(3); j > 0; j--) { olay(ÇEK, ince, ş - (j & 1) * 24, a); ş -= 6; }
    olay(ÇEK, ince, ş + 10, a);
    olay(TİTRE, 0, oynak, a * 3);
  } else {                                            // komşusuyla dalgalanma
    olay(ÇEK, ince, ş, a);
    for (let j = 2 + rastgele(2); j > 0; j--) {
      olay(BAĞ, komşu, 60, a >> 1);
      olay(BAĞ, ince, 60, a >> 1);
    }
    olay(ÇEK, ince, ş - 20, a);
    olay(DEM, 0, ş >> 1, 0);
    olay(TİTRE, 0, oynak, a * 3);
  }
}

// j. notanın perdesi. Dizinin oynak perdeleri çıkarken tizleşir, inerken pestleşir.
function perde(j, d, yön) {
  return B[(B[Nb + j] & GEÇKİLİ ? Geçki : yön > 0 ? Çıkan : İnen) + ENPEST + arada(d, -4, 11)];
}

// i .. son arasındaki notaları çalınacak olaylara çevirir. hız 256 olağan; güç cümlenin şiddeti
function icraEt(i, son, hız, güç) {
  const baş = i, n = son - i;
  let önce = B[Nd + i];
  for (; i < son; i++) {
    const d = B[Nd + i], u = B[Nu + i], b = B[Nb + i];
    let s = i + 1;
    while (s < Nn && B[Nd + s] === d) s++;
    const yön = s < Nn ? B[Nd + s] - d : -1;
    const ince = perde(i, d, yön);
    let süre = u * Birim * B[Eğri + ((i - baş) * 9 / n | 0)] >> 10;
    süre = süre * hız >> 8;
    if (b & AKICI) süre = süre * 7 >> 3;
    let ş = güç + d * 3 + rastgele(20);
    if (b & VURGU || u > 4) ş += 20;
    else if (i - baş & 1) ş -= 14;
    ş = arada(ş, 60, 245);
    const duru = d === 0 || d === Güçlü || d === Tiz; // yapının direkleri dümdüz durur
    const oynak = duru ? 40 : 110 + rastgele(90);
    if (!duru && süre > 60) {                         // öteki perdeler kıvrılır; dönülen en çok
      const k = yön > 0 ? 200 : önce < d ? 800 : 450;
      ş |= -((k + rastgele(k)) * Kıvrak >> 8) << 8;
    }
    if (u > 4 && rastgele(3) === 0) olay(DEM, rastgele(2), (ş & 255) * 5 >> 3, 0);
    if (b & KALIŞ || i === son - 1) kalış(ince, süre, ş & 255, oynak, perde(i, d + 1, -1));
    else if (u > 4) {                                 // uzatılmış ses
      const r = rastgele(6);
      if (r === 0) {                                  // çarpma: üst komşudan bağla
        olay(ÇEK, perde(i, d + 1, -1), ş & 255, 28);
        olay(BAĞ, ince, 40, süre - 28);
      } else if (r === 1 && önce < d) {               // alttan kaydır
        olay(ÇEK, perde(i, d - 1, 1) + ince >> 1, ş & 255, 12);
        olay(BAĞ, ince, 8, süre - 12);
      } else if (r < 4) {                             // çift vuruş
        olay(ÇEK, ince, ş, süre >> 1);
        olay(ÇEK, ince, ş - 25, süre - (süre >> 1));
      } else if (r === 4) {                           // ses, dem
        olay(ÇEK, ince, ş, süre >> 1);
        olay(DEM, rastgele(2), (ş & 255) * 3 >> 2, süre - (süre >> 1));
      } else {
        olay(ÇEK, ince, ş, süre >> 1);
        olay(TİTRE, 0, oynak >> 1, süre - (süre >> 1));
      }
    } else if (süre > 90 && önce > d && rastgele(8) === 0) {
      olay(ÇEK, perde(i, d + 1, -1), ş & 255, 24);
      olay(BAĞ, ince, 48, süre - 24);
    } else olay(ÇEK, ince, ş, süre);
    if (yön) önce = d;
  }
}

// ---------------------------------------------------------------- taksim

let Sıra = 0, Bitti = 1, Bölüm = 0;

function cümle() {
  const c = harf(PLANLAR[Plan], Sıra), soluk = harf(PLANLAR[Plan], Sıra + 1) < 33;
  let m = '', hız = 262, güç = 140;
  Osay = 0; Osıra = 0; Bölüm = c;
  Sıra += soluk ? 2 : 1;
  if (!c) { Bitti = 1; return; }
  if (c === 97) {                                     // a: demler, sonra açılış
    for (let k = 0; k < 3; k++) olay(DEM, k, 100 + k * 15, 420 - k * 60);
    m = seç(parça(Kayıt, 47, 5), 0);
    hız = 290;
  } else if (c === 99) m = seç(parça(Kayıt, 47, 6), 1);        // c: makama özgü nağme
  else if (c === 109) m = seç(parça(Kayıt, 47, 7), 2);         // m: meyan
  else if (c === 114) { m = seç(parça(Kayıt, 47, 8), 3); hız = 300; }          // r: karar
  else m = seç(KALIPLAR[c === 90 ? 0 : c === 81 ? 1 : c === 71 ? 2 : c === 77 ? 3 : c === 78 ? 4 : 5], c - 70 & 15);
  if (c === 109 || c === 77 || c === 78) { hız = 236; güç = 175; }
  oku(m);
  if (!soluk) B[Nu + Nn - 1] = 8;                     // sonraki nağmeye bağlanacak
  if (c !== 114 && Nn > 9 && rastgele(5) < 2) {       // yarıda dur, baştan al
    let k = Nn >> 1;
    for (let i = Nn >> 2; i < Nn * 3 >> 2; i++) if (B[Nu + i] > B[Nu + k]) k = i;
    icraEt(0, k + 1, hız, güç - 15);
    olay(DEM, 1, 80, 60 + rastgele(160));
  }
  icraEt(0, Nn, hız, güç);
  if (c === 114) olay(TİTRE, 0, 20, 300);
  if (!soluk) return;
  const r = c === 114 ? 0 : rastgele(4);              // demleri tara, soluk al
  if (r < 3) olay(DEM, 0, 100, r * 60 + 26);
  if (r < 2) olay(DEM, 1, 90, r * 60 + 26);
  if (r !== 1) olay(DEM, 2, 85, 0);
  olay(TİTRE, 0, 0, c === 114 ? 3500 : 260 + rastgele(460));
}

// Sıradaki olayı yapar.
function yap() {
  if (Osıra === Osay) { cümle(); if (Bitti) return; }
  const o = Osıra++, ne = B[On + o], ince = B[Oi + o], ş = B[Oş + o];
  const süre = B[Os + o];
  if (İzle) İzle(ne, ince, ş, süre);
  Bekle += süre + (süre * (rastgele(41) - 20) >> 8);      // insan eli: yüzde sekiz oynar
  if (ne === ÇEK) { çek(0, ince, ş & 255, ş >> 8, 0); çek(1, ince, (ş & 255) * 7 >> 3, ş >> 8, 32); }
  else if (ne === DEM) çek(2 + ince, B[Teller + (2 + ince) * KAYIT + HEDEF], ş, 0, 0);
  else for (let t = 0; t < 2; t++) {
    const s = Teller + t * KAYIT;
    if (ne === BAĞ) { B[s + HEDEF] = ince; B[s + KAYMA] = ş * 2; }
    else B[s + OYNAK] = ş;
  }
}

// ---------------------------------------------------------------- dışarıya açılan işler

const Çıkış = yer(ÖBEK);
let Artan = 0;
let İzle = 0;                                         // yalnızca sınamalar için: olayları gözler

export function sazÇalgı(c) {
  gövdeKur(ÇALGILAR[c], 16 - 2 * c, c ? 37 : 15);
  Kayıp = c ? 900 : 229;
  Hava = c ? 4 : 2;
  Boğuk = c ? 10000 : 5657;
  Dar = c ? 0 : 17;
  Oran = c ? 22 : 11;
  Uç = c ? 30000 : 9000;
  Kıvrak = c ? 256 : 120;
}

export function sazKur(makam, tohum, çalgı = 0) {
  sazÇalgı(çalgı);
  makamKur(MAKAMLAR[makam % MAKAMLAR.length]);
  for (let t = 0; t < TEL; t++) {
    const s = Teller + t * KAYIT, h = B[s + HALKA];
    B.fill(0, h, h + GERİ + BANT);
    B[s + SÖN] = 0; B[s + OYNAK] = 0; B[s + TİTREK] = 0; B[s + VUR] = GÖVDE;
    B[s + AYRI] = t === 0 ? 6 : t === 1 ? -6 : 0;
    B[s + ETKİ] = t > 1 && t < 5 ? 160 : 0;
    B[s + HEDEF] = Durak + (t === 2 ? -53 : t === 3 ? harf(parça(Kayıt, 47, 1), 3) - 101 : 0) << 8;
    B[s + PERDE] = B[s + HEDEF];
    B[s + KALAN] = 65536;
    telAyar(s, B[s + HEDEF] + B[s + AYRI]);
  }
  B.fill(0, Yankı, Yankı + YANKI + 2048);
  Yaz = GERİ; Yy = 2048; Loş = 0; Önceki = 0; Taban = 0; Yankılık = K(0.5);
  Tohum = tohum * 7919 + 1206 | 1;
  for (let i = 0; i < 9; i++) rastgele(2);
  B.fill(0, Seçilen, Seçilen + 16);
  Birim = 92 + rastgele(24);
  Süs = seç(SÜSLER, 15);
  Plan += rastgele(2);
  Sıra = 0; Bitti = 0; Tavır = 0; Bekle = 30; Osay = 0; Osıra = 0; Artan = 0;
}

// t adresinden başlayarak n örnek yazar. Kalem'de t bir adrestir; burada bir dizi.
export function sazDoldur(t, n) {
  let y = 0;
  while (n > 0) {
    if (Artan === 0) {
      if (!Bitti) for (Bekle--; Bekle <= 0 && !Bitti;) yap();
      öbek(Çıkış);
      Artan = ÖBEK;
    }
    const k = n < Artan ? n : Artan;
    for (let i = 0; i < k; i++) t[y + i] = B[Çıkış + ÖBEK - Artan + i];
    y += k; n -= k; Artan -= k;
  }
  return Bitti ? 0 : 1;
}

export const makamAdları = () => MAKAMLAR.map((m) => m.slice(0, m.indexOf('/')));

export function telÇek(tel, koma, şiddet) { çek(tel, RAST + koma << 8, şiddet, 0, 0); }

export const sınama = {
  izle: (f) => { İzle = f; },
  oku, notalar: () => Array.from({ length: Nn }, (_, i) => [B[Nd + i], B[Nu + i], B[Nb + i]]),
  makamKur, B, Boş: () => Boş, Gövde, bölüm: () => Bölüm, durak: () => Durak, diziler: () => [Çıkan, İnen, Geçki],
};
