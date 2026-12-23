// Sazende'nin sesi: makine kendi kendine taksim eder.
//
// Mürekkep makinesinin kurallarıyla yazılmıştır: yalnızca 32 bitlik taşan tam sayılar ve
// kesir(x, y) = (x · y) >> 16. Bütün diziler tek bellekte (B) durur, adresler sayıdır. Aynı
// işin Kalem ile yazılmışı saz.kalem dosyasındadır; ikisi son örneğine kadar aynı sesi verir
// (sina.mjs bunu denetler). Orada a[i] neyse burada B[a + i] odur, kesir_böl neyse kesirBöl o.
// Kuramı ve işleyişi OKU.md anlatır.

import { MAKAMLAR, KALIPLAR, PLANLAR, HÜCRELER, SÜSLER, ÇALGILAR } from './makamlar.mjs';

// ---------------------------------------------------------------- bellek ve sayılar

const B = new Int32Array(1 << 16);
let Boş = 0;
const yer = (n) => { const a = Boş; Boş += n; return a; };
const kopyala = (hedef, kaynak, n) => { B.copyWithin(hedef, kaynak, kaynak + n); };
const sıfırla = (a, n) => { B.fill(0, a, a + n); };

const kesir = (x, y) => (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0;
const K = (x) => Math.round(x * 65536);               // sabitler için: Kalem'de yalnızca 0.35
const harf = (m, i) => m.charCodeAt(i) | 0;           // Kalem'de m{i}; metnin sonunda 0
const arada = (x, a, b) => (x < a ? a : x > b ? b : x);

let Tohum = 1206;
function rastgele(n) {
  let t = Tohum;
  t ^= t << 13; t ^= t >>> 17; t ^= t << 5;
  Tohum = t;
  return (t >>> 1) % n;
}

const Sinüs = yer(4096);                              // tam açı 4096 birimdir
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

// Perdeler koma ile sayılır; bir sekizli 53 komadır. Hesaplarda "ince" ölçü geçer: 1/256 koma.
// 0 koma, 146,83 Hz'lik rast perdesidir; dizilerde RAST kadar kaydırılmış durur.
const RAST = 106, KOMALAR = 372;
const Periyot = yer(KOMALAR);                         // bir titreşim kaç örnek sürer (16.16)

function perdeleriKur() {
  let p = 39366925;
  for (let k = 0; k < KOMALAR; k++) {
    B[Periyot + k] = p;
    p -= kesir(p, 54497) >> 6;                        // 1 − 2^(−1/53) = 54497 / 2^22
  }
}

// ---------------------------------------------------------------- gövde

// Tel, gücünü gövdeye bir basamak gibi bindirir. Gövdenin bu basamağa yanıtı baştan hesaplanır
// ve mızrabın vuruşuna katılır; çalarken ayrıca süzgeç gerekmez. Yanıt 48 kipin toplamıdır:
// kipler sekizde bir sekizli arayla dizilir, tohumla hafifçe serpilir. Genlikleri "kipler"
// metnindeki harflerdir: A 0 dB, sonraki her harf 1,5 dB aşağısı.
const GÖVDE = 2052, GÖVDE_PAYI = 512;                 // 2052 = 57 öbek
const Gövde = yer(GÖVDE_PAYI + GÖVDE) + GÖVDE_PAYI;

function gövdeKur(kipler, q, tohum) {
  sıfırla(Gövde, GÖVDE);
  Tohum = tohum;
  let u = 20 << 16;                                   // 1/4096 tur: 20 birim = 107,7 Hz
  for (let k = 0; k < 48; k++) {
    const v = u + kesir(u, (rastgele(256) - 128) * 46) + 32768 >> 16;
    let g = 1 << 22, c = harf(kipler, k) - 65;
    if (c > 31) c -= 6;                               // Z'den sonra a gelir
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

const ÖBEK = 36;                                      // sesler 36 örneklik öbeklerle üretilir
const TEL = 6;                                        // 0 1 ezginin çift teli, 2 3 4 dem, 5 boşta
const GERİ = 1024, BANT = 3600;                       // telin bandı: geçmişi, yazılacak yeri

// Bir telin kaydı
const T_BANT = 0, T_PERDE = 1, T_HEDEF = 2, T_KAYMA = 3, T_BOY = 4, T_H0 = 5, T_H1 = 6, T_H2 = 7;
const T_SÖN = 8, T_KALAN = 9, T_VUR = 10, T_EN = 11, T_GÜÇ = 12, T_PARLAK = 13, T_SÜZ = 14;
const T_OYNAK = 15, T_TİTREK = 16, T_EVRE = 17, T_ETKİ = 18, T_AYRI = 19, T_CAN = 20, TEL_BOYU = 21;

const Teller = yer(TEL * TEL_BOYU);
for (let t = 0; t < TEL; t++) B[Teller + t * TEL_BOYU + T_BANT] = yer(GERİ + BANT);
const Karışım = yer(ÖBEK);
let Bant_yeri = 0;                                    // bantlarda sıradaki örneğin yeri

// Çalgının huyu
let Kayıp = 0, Hava = 0, Boğuk = 0;                   // telin sönümü
let Dar = 0, Oran = 0, Uç = 0, Gür = 0, Kalın = 0;    // mızrabın vuruşu
let Kıvrak = 0;                                       // perdeler ne kadar bükülür

// Telin boyunu perdeye ayarlar. Halka üç musluklu tek bir süzgeçle kapanır: hem gecikmenin
// kesirli kısmını (d), hem kaybı (g), hem tizlerin çabuk sönmesini (Boğuk) o sağlar.
function telAyar(s, ince) {
  const k = ince >> 8;
  let p = B[Periyot + k];
  p += kesir(B[Periyot + k + 1] - p, (ince & 255) << 8);
  const n = p - 32768 >> 16, d = p - 65536 - (n << 16);
  const q = kesir(d, d), g = 65536 - Kayıp - kesir(p, Hava);
  B[s + T_BOY] = n;
  B[s + T_H0] = kesir(q - d + Boğuk >> 1, g);
  B[s + T_H1] = kesir(65536 - q - Boğuk, g);
  B[s + T_H2] = kesir(q + d + Boğuk >> 1, g);
}

// Telin i .. son arasındaki örneklerini üretir, karışıma katar. En sıcak döngü budur; üçer üçer
// açılmıştır, çünkü a b c üç örnekte bir başa döner. Dem telleri karışımla da titreşir (ETKİ).
function telYürüt(s, i, son, h0, h1, h2) {
  const y = B[s + T_BANT] + Bant_yeri, o = y - B[s + T_BOY], e = B[s + T_ETKİ], x = Karışım;
  let b = B[o + i - 1], c = B[o + i - 2], a = 0, k = 0, z = 0;
  if (e) {
    for (; i < son; i += 3) {
      k = B[x + i]; a = B[o + i];
      z = kesir(a, h0) + kesir(b, h1) + kesir(c, h2) + kesir(k, e) | 0;
      B[y + i] = z; B[x + i] = k + z;
      k = B[x + 1 + i]; c = B[o + 1 + i];
      z = kesir(c, h0) + kesir(a, h1) + kesir(b, h2) + kesir(k, e) | 0;
      B[y + 1 + i] = z; B[x + 1 + i] = k + z;
      k = B[x + 2 + i]; b = B[o + 2 + i];
      z = kesir(b, h0) + kesir(c, h1) + kesir(a, h2) + kesir(k, e) | 0;
      B[y + 2 + i] = z; B[x + 2 + i] = k + z;
    }
  } else {
    for (; i < son; i += 3) {
      a = B[o + i]; z = kesir(a, h0) + kesir(b, h1) + kesir(c, h2) | 0; B[y + i] = z; B[x + i] += z;
      c = B[o + 1 + i]; z = kesir(c, h0) + kesir(a, h1) + kesir(b, h2) | 0; B[y + 1 + i] = z; B[x + 1 + i] += z;
      b = B[o + 2 + i]; z = kesir(b, h0) + kesir(c, h1) + kesir(a, h2) | 0; B[y + 2 + i] = z; B[x + 2 + i] += z;
    }
  }
  B[s + T_CAN] += (z < 0 ? -z : z) - B[s + T_CAN] >> 3;
}

function telÖbek(s) {
  if (B[s + T_VUR] < GÖVDE) {                         // mızrabın vuruşunu tele kat
    const v = Gövde + B[s + T_VUR], w = v - B[s + T_EN];
    const o = B[s + T_BANT] + Bant_yeri - B[s + T_BOY], p = B[s + T_PARLAK], g = B[s + T_GÜÇ];
    let f = B[s + T_SÜZ];
    for (let i = 0; i < ÖBEK; i++) {
      f += kesir(B[v + i] - B[w + i] - f, p);
      B[o + i] += kesir(f, g);
    }
    B[s + T_SÜZ] = f;
    B[s + T_VUR] += ÖBEK;
  } else if (B[s + T_CAN] < 1024 && !B[s + T_ETKİ]) return;                     // susmuş tel uyur
  let i = 0;
  while (i < ÖBEK) {
    let j = ÖBEK;
    if (B[s + T_PERDE] !== B[s + T_HEDEF] || B[s + T_OYNAK] || B[s + T_TİTREK] + 128 >> 8) {
      if (i < 18) j = i + 18;                         // perde kayıyor ya da titriyor
      const h = B[s + T_KAYMA];
      B[s + T_PERDE] += arada(B[s + T_HEDEF] - B[s + T_PERDE], -h, h);
      B[s + T_EVRE] += 20;                            // saniyede altı titreyiş
      B[s + T_TİTREK] += (B[s + T_OYNAK] << 7) - B[s + T_TİTREK] >> 7;          // giderek genişler
      telAyar(s, B[s + T_PERDE] + (kesir(B[s + T_TİTREK], sin(B[s + T_EVRE])) >> 7) + B[s + T_AYRI]);
    }
    let h0 = B[s + T_H0], h1 = B[s + T_H1], h2 = B[s + T_H2];
    const n = B[s + T_SÖN];
    if (n) {                                          // mızrap değdi: eski ses bir tur kısılır
      if (n < j - i) j = i + n;
      B[s + T_SÖN] = n - (j - i);
      const k = B[s + T_KALAN];
      h0 = kesir(h0, k); h1 = kesir(h1, k); h2 = kesir(h2, k);
    }
    telYürüt(s, i, j, h0, h1, h2);
    i = j;
  }
}

// t telini "ince" perdesinde çeker. şiddet 0 .. 255; oynak: sesin kıvrımı, 1/256 koma (eksiyse
// önce pese iner, sonra tize döner); gecik: vuruş kaç örnek sonra başlasın (ÖBEK'in katı).
export function telÇek(t, ince, şiddet, oynak, gecik) {
  const s = Teller + t * TEL_BOYU;
  if (Susan >> t & 1) return;
  B[s + T_KALAN] = B[s + T_HEDEF] === ince ? K(0.35) : K(0.1);
  B[s + T_PERDE] = ince;
  B[s + T_HEDEF] = ince;
  B[s + T_OYNAK] = oynak;
  B[s + T_TİTREK] = 0;
  B[s + T_EVRE] = 0;
  telAyar(s, ince + B[s + T_AYRI]);
  B[s + T_SÖN] = ((B[s + T_BOY] + 4) / 3 | 0) * 3;
  B[s + T_VUR] = -gecik;
  B[s + T_SÜZ] = 0;
  B[s + T_EN] = Dar + (B[s + T_BOY] * Oran >> 8) + rastgele(3) + 1;
  B[s + T_GÜÇ] = şiddet * şiddet * (Gür + B[s + T_BOY] * Kalın) >> 7;
  B[s + T_PARLAK] = Uç + şiddet * 150;
}

// Çalan teli çekmeden başka perdeye kaydırır; hız: 18 örnekte kaç 1/256 koma.
export function telKaydır(t, ince, hız) {
  const s = Teller + t * TEL_BOYU;
  B[s + T_HEDEF] = ince;
  B[s + T_KAYMA] = hız;
}

// ---------------------------------------------------------------- yankı ve çıkış

// Küçük bir kubbe: yarım hızda dönen tek halka. Bant hep geriye doğru yürür; bir yere yazılan
// örnek, n adım sonra n ilerideki yerden okunur. Süzgeçlerin bant üzerindeki yerleri:
//   0+41, 42+73, 116+107 geçirgen | 224+313 bekleyen | 538+283 geçirgen | 822+401 bekleyen
const YANKI = 1224, YANKI_YOLU = 3600;
const Yankı = yer(YANKI + YANKI_YOLU);
let Yankı_yeri = 0, Yankı_loş = 0, Yankı_önce = 0, Çıkış_tabanı = 0, Kubbe = 0;

// Tavana yaklaşan sesi yumuşakça büker: hiçbir örnek ±32767'yi aşamaz.
function kırp(x) {
  if (x > 16383) { x = arada(x - 16384, 0, 32766); return 16384 + x - (x * x >> 16); }
  if (x < -16384) { x = arada(-16384 - x, 0, 32766); return (x * x >> 16) - 16384 - x; }
  return x;
}

function yankıla(t) {
  if (!Yankı_yeri) {
    kopyala(Yankı + YANKI_YOLU, Yankı, YANKI);
    Yankı_yeri = YANKI_YOLU;
  }
  let y = Yankı + Yankı_yeri, l = Yankı_loş, ö = Yankı_önce, q = Çıkış_tabanı;
  const x = Karışım, g = Kubbe;
  for (let j = 0; j < ÖBEK; j += 2) {
    y--;
    const x0 = B[x + j], x1 = B[x + 1 + j];
    let v = x0 + x1 >> 1;
    q += v - q >> 8;                                  // 7 Hz'in altı duyulmaz, yalnızca yer kaplar
    v = v - q >> 3;
    let d = B[y + 41];
    v -= kesir(d, K(0.6)); B[y] = v; v = d + kesir(v, K(0.6));
    d = B[y + 115];
    v -= kesir(d, K(0.71)); B[y + 42] = v; v = d + kesir(v, K(0.71));
    v += kesir(B[y + 1223], K(0.67));
    d = B[y + 223];
    v -= kesir(d, K(0.72)); B[y + 116] = v; B[y + 224] = d + kesir(v, K(0.72));
    l += kesir(B[y + 537] - l, K(0.6));
    d = B[y + 821];
    v = l - kesir(d, K(0.53)); B[y + 538] = v; B[y + 822] = d + kesir(v, K(0.53));
    v = kesir(B[y + 333] - B[y + 895] + B[y + 297] + B[y + 935] - B[y + 337] | 0, g);
    B[t + j] = kırp(x0 - q + (ö + v >> 1) >> 10);
    B[t + 1 + j] = kırp(x1 - q + v >> 10);
    ö = v;
  }
  Yankı_yeri = y - Yankı; Yankı_loş = l; Yankı_önce = ö; Çıkış_tabanı = q;
}

function sazÖbek(t) {
  sıfırla(Karışım, ÖBEK);
  if (Bant_yeri === GERİ + BANT) {                    // bantların sonu: geçmişi başa al
    for (let k = 0; k < TEL; k++) {
      const h = B[Teller + k * TEL_BOYU + T_BANT];
      kopyala(h, h + BANT, GERİ);
    }
    Bant_yeri = GERİ;
  }
  for (let k = 0; k < TEL; k++) telÖbek(Teller + k * TEL_BOYU);
  Bant_yeri += ÖBEK;
  yankıla(t);
}

// ---------------------------------------------------------------- makam

const ENPES = 4;                                      // diziler durağın 4 perde altından başlar
const Çıkan = yer(16), İnen = yer(16), Geçki = yer(16);
let Makam = '', Asma = '', Durak = 0, Güçlü = 0, Tiz = 0;

// m metninde n tane c harfini atladıktan sonraki yer
function atlat(m, c, n) {
  let i = 0;
  for (; n > 0; i++) if (harf(m, i) === c) n--;
  return m.slice(i);
}

// Bölük: '/' ile ayrılmış alanların içinde, boşlukla ayrılmış parça
function bölükBoyu(m) {
  let i = 0;
  while (harf(m, i) > 32 && harf(m, i) !== 47) i++;
  return i;
}

function bölükSayısı(m) {
  let n = 1;
  for (let i = 0; harf(m, i) && harf(m, i) !== 47; i++) if (harf(m, i) === 32) n++;
  return n;
}

// Nağme yazısındaki perde harfi → derece
const derece = (c) => (c < 58 ? c - 48 : c < 97 ? c - 55 : c - 123);

// "2-1" gibi üçlüleri diziye işler; okumayı bitirdiği yeri verir.
function farkları(m, dizi) {
  let i = 0;
  for (; harf(m, i) > 47; i += 3) {
    let f = harf(m, i + 2) - 48 << 7;
    if (harf(m, i + 1) === 45) f = -f;
    B[dizi + ENPES + derece(harf(m, i))] += f;
  }
  return m.slice(i + 1);
}

function makamKur(m) {
  Makam = m;
  const y = atlat(m, 47, 1), d = atlat(m, 47, 2);
  Durak = RAST + harf(y, 0) - 48 << 8;
  Güçlü = harf(y, 1) - 48;
  Tiz = harf(y, 2) - 48;
  Asma = y.slice(5);
  let k = 0;
  for (let i = 0; i < 16; i++) {
    B[Çıkan + i] = k << 8;
    const c = harf(d, i);
    k += c === 66 ? 4 : c === 83 ? 5 : c === 75 ? 8 : c === 84 ? 9 : 12;        // B S K T A
  }
  k = B[Çıkan + ENPES] - Durak;                       // durak kendi yerine otursun
  for (let i = 0; i < 16; i++) B[Çıkan + i] -= k;
  kopyala(İnen, Çıkan, 16);
  farkları(farkları(atlat(m, 47, 3), Çıkan), İnen);
  kopyala(Geçki, İnen, 16);
  farkları(atlat(m, 47, 4), Geçki);
}

// ---------------------------------------------------------------- nağme: yazıdan notalara

const NOTA = 320;
const Nota_d = yer(NOTA), Nota_u = yer(NOTA), Nota_b = yer(NOTA);  // derece, uzunluk, bayrak
const KALIŞ = 1, AKICI = 2, GEÇKİLİ = 4, VURGU = 8;
let Nota_sayısı = 0, Geçkide = 0, Süs = '';

// Uzunluğun birimi çeyrektir: 4 = bir birim.
function notaEkle(d, u, b) {
  const n = Nota_sayısı;
  if (n < NOTA) {
    B[Nota_d + n] = arada(d, -4, 11);
    B[Nota_u + n] = u;
    B[Nota_b + n] = b | Geçkide;
    Nota_sayısı = n + 1;
  }
}

// a'dan b'ye giden geçit: "hücre"yi her basamakta bir kez çalar. a ve b yazılmaz. Yol uzunsa
// düz ve hızlı akar. tartı 0: eşit, 1: ilk sesi uzun, 2: son sesi uzun
function geçitEkle(a, b, hücre, tartı) {
  const s = b < a ? -1 : 1;
  let n = bölükBoyu(hücre), u = 3;
  if ((b - a) * s > 4) { n = 1; u = 2; tartı = 0; }
  for (let i = 1; i < (b - a) * s; i++) {
    for (let j = 0; j < n; j++) {
      notaEkle(a + (i + derece(harf(hücre, j))) * s, tartı === 1 && j === 0 || tartı === 2 && j === n - 1 ? 6 : u,
        j ? AKICI : AKICI | VURGU);
    }
  }
}

// Nağme yazısını (makamlar.mjs) okur, notalara çevirir.
function nağmeOku(m) {
  const boy = bölükBoyu(m);
  let taban = 0, yol = 0, ilk = 0;
  Nota_sayısı = 0; Geçkide = 0;
  for (let i = 0; i < boy; i++) {
    const c = harf(m, i), son = Nota_sayısı - 1;
    if (c === 68) taban = 0;                          // D
    else if (c === 71) taban = Güçlü;                 // G
    else if (c === 84) taban = Tiz;                   // T
    else if (c === 81) taban = derece(harf(Asma, rastgele(bölükBoyu(Asma))));   // Q
    else if (c === 46) B[Nota_u + son] += 4;          // .
    else if (c === 39) B[Nota_u + son] = 2;           // '
    else if (c === 58) { B[Nota_u + son] = 16; B[Nota_b + son] |= KALIŞ; }      // :
    else if (c === 62) yol = 1;                       // >
    else if (c === 40) ilk = son + 1;                 // (
    else if (c === 41) yol = 2;                       // )
    else if (c === 33) Geçkide ^= GEÇKİLİ;            // !
    else if (c === 38) {                              // &
      const d = B[Nota_d + son];
      for (let j = 0; j < bölükBoyu(Süs); j++) notaEkle(d + derece(harf(Süs, j)), 3, AKICI);
    } else {
      const d = taban + derece(c);
      if (yol === 1) geçitEkle(B[Nota_d + son], d, rastgele(4) ? nağmeSeç(HÜCRELER, 14) : Süs, rastgele(3));
      if (yol === 2) {                                // motif, sonu hedefe varana dek kayar
        const n = son + 1 - ilk, s = d < B[Nota_d + ilk] ? -1 : 1;
        while ((d - B[Nota_d + Nota_sayısı - 1]) * s > 0 && Nota_sayısı < NOTA - 9) {
          for (let j = 0; j < n; j++) notaEkle(B[Nota_d + Nota_sayısı - n] + s, 3, j ? AKICI : AKICI | VURGU);
        }
      }
      yol = 0;
      notaEkle(d, 4, 0);
    }
  }
}

// Boşlukla ayrılmış bölüklerden birini seçer; hepsi çalınmadan hiçbirini yinelemez.
const Seçilen = yer(16);
function nağmeSeç(m, havuz) {
  const n = bölükSayısı(m);
  let r = rastgele(n), s = B[Seçilen + havuz];
  if (s === (1 << n) - 1) s = 0;
  while (s >> r & 1) r = (r + 1) % n;
  B[Seçilen + havuz] = s | 1 << r;
  return atlat(m, 32, r);
}

// ---------------------------------------------------------------- icra: notalardan olaylara

const OLAY = 1500;
const Olay_ne = yer(OLAY), Olay_ince = yer(OLAY), Olay_şiddet = yer(OLAY), Olay_süre = yer(OLAY);
const ÇEK = 1, BAĞ = 2, DEM = 3, TİTRE = 4;
let Olay_sayısı = 0, Olay_yeri = 0, Bekleme = 0;
let Birim = 0;                                        // bir birimin süresi, öbek
let Tavır = 0;                                        // son kalışın biçimi

function olayEkle(ne, ince, şiddet, süre) {
  const n = Olay_sayısı;
  if (n < OLAY) {
    B[Olay_ne + n] = ne;
    B[Olay_ince + n] = ince;
    B[Olay_şiddet + n] = şiddet;
    B[Olay_süre + n] = süre;
    Olay_sayısı = n + 1;
  }
}

// Kalış: bir seste oyalanma. süre öbek; oynak titremenin genişliği; komşu bir üstteki perde
function kalışEkle(ince, süre, ş, oynak, komşu) {
  let r = rastgele(5), a = Birim;
  if (r === Tavır) r = (r + 1) % 5;
  Tavır = r;
  if (r === 0) {                                      // bir vuruş, uzun çınlama
    olayEkle(ÇEK, ince, ş, a);
    olayEkle(DEM, 0, ş >> 1, a);
    olayEkle(TİTRE, 0, oynak, a * 2);
    olayEkle(DEM, 1, ş >> 1, 0);
    olayEkle(TİTRE, 0, oynak * 3 >> 1, arada(süre - a * 4, a, 620));
  } else if (r === 1) {                               // hızlanıp yavaşlayan mızrap
    olayEkle(DEM, 0, ş >> 1, 0);
    a = a * 7 >> 3;
    let kalan = süre;
    while (kalan > a * 2) {
      olayEkle(ÇEK, ince, ş + rastgele(16), a);
      kalan -= a;
      if (kalan * 5 > süre * 2) a = arada(a * 7 >> 3, 54, 360);
      else a = a * 9 >> 3;
      ş = arada(ş - 4, 70, 239);
    }
    olayEkle(ÇEK, ince, ş + 10, a * 2);
    olayEkle(TİTRE, 0, oynak, a);
  } else if (r === 2) {                               // ses, dem, ses, dem
    for (let j = 0; süre > 0; j++) {
      if (j & 1) olayEkle(DEM, j >> 1 & 1, ş * 5 >> 3, a);
      else olayEkle(ÇEK, ince, ş - j * 5, a);
      süre -= a;
      a += a >> 4;
    }
    olayEkle(ÇEK, ince, ş - 30, a);
    olayEkle(TİTRE, 0, oynak, a * 2);
  } else if (r === 3) {                               // düz vuruşlar, sonra çınlama
    olayEkle(DEM, 0, ş >> 1, 0);
    for (let j = 3 + rastgele(3); j > 0; j--) { olayEkle(ÇEK, ince, ş - (j & 1) * 24, a); ş -= 6; }
    olayEkle(ÇEK, ince, ş + 10, a);
    olayEkle(TİTRE, 0, oynak, a * 3);
  } else {                                            // komşusuyla dalgalanma
    olayEkle(ÇEK, ince, ş, a);
    for (let j = 2 + rastgele(2); j > 0; j--) {
      olayEkle(BAĞ, komşu, 120, a >> 1);
      olayEkle(BAĞ, ince, 120, a >> 1);
    }
    olayEkle(ÇEK, ince, ş - 20, a);
    olayEkle(DEM, 0, ş >> 1, 0);
    olayEkle(TİTRE, 0, oynak, a * 3);
  }
}

// i. notanın çevresinde d derecesinin perdesi. Oynak perdeler çıkarken tizleşir, inerken pesleşir.
function perdesi(i, d, yön) {
  let p = İnen;
  if (B[Nota_b + i] & GEÇKİLİ) p = Geçki;
  else if (yön > 0) p = Çıkan;
  return B[p + ENPES + arada(d, -4, 11)];
}

// Cümlede zaman: ağır girer, ortada akar, sona doğru yayılır (256: olduğu gibi).
const EĞRİ = [330, 280, 244, 224, 216, 222, 240, 280, 350];

// 0 .. son arasındaki notaları çalınacak olaylara çevirir. hız 256 olağan; güç: cümlenin şiddeti
function icraEt(son, hız, güç) {
  let önce = B[Nota_d];
  for (let i = 0; i < son; i++) {
    const d = B[Nota_d + i], u = B[Nota_u + i], b = B[Nota_b + i];
    let s = i + 1;                                    // ezgi nereye gidiyor?
    while (s < Nota_sayısı && B[Nota_d + s] === d) s++;
    const yön = s < Nota_sayısı ? B[Nota_d + s] - d : -1;
    const ince = perdesi(i, d, yön), üst = perdesi(i, d + 1, -1);
    let süre = (u * Birim * EĞRİ[i * 9 / son | 0] >> 10) * hız >> 8;
    if (b & AKICI) süre = süre * 7 >> 3;
    let ş = güç + d * 3 + rastgele(20);
    if (b & VURGU || u > 4) ş += 20;
    else if (i & 1) ş -= 14;
    ş = arada(ş, 60, 245);
    const duru = d === 0 || d === Güçlü || d === Tiz; // yapının direkleri dümdüz durur
    const oynak = duru ? 40 : 110 + rastgele(90);
    if (u > 4 && !rastgele(3)) olayEkle(DEM, rastgele(2), ş * 5 >> 3, 0);
    if (b & KALIŞ || i === son - 1) { kalışEkle(ince, süre, ş, oynak, üst); continue; }
    let kıvrım = 0;                                   // ötekiler bükülür, en çok da dönülen perde
    if (!duru && süre > 54) {
      const k = yön > 0 ? 200 : önce < d ? 800 : 450;
      kıvrım = -((k + rastgele(k)) * Kıvrak >> 8) << 8;
    }
    const r = rastgele(7);
    if (u > 4 && r === 0 || u < 5 && süre > 80 && önce > d && r === 0) {
      olayEkle(ÇEK, üst, ş, 23);                      // çarpma: üst komşudan bağla
      olayEkle(BAĞ, ince, 90, süre - 23);
    } else if (u < 5) olayEkle(ÇEK, ince, ş | kıvrım, süre);
    else if (r === 1 && önce < d) {                   // alttan kaydır
      olayEkle(ÇEK, perdesi(i, d - 1, 1) + ince >> 1, ş, 11);
      olayEkle(BAĞ, ince, 18, süre - 11);
    } else {
      olayEkle(ÇEK, ince, ş | kıvrım, süre >> 1);     // uzun ses: ikinci yarısında
      if (r < 4) olayEkle(ÇEK, ince, ş - 25 | kıvrım, süre >> 1);               // bir daha vur
      else if (r === 4) olayEkle(DEM, rastgele(2), ş * 3 >> 2, süre >> 1);      // deme vur
      else olayEkle(TİTRE, 0, oynak >> 1, süre >> 1);                           // titret
    }
    if (yön) önce = d;
  }
}

// ---------------------------------------------------------------- taksim

let Plan = '', Bölüm = 0, Taksim = 0;                 // Taksim: sürüyor mu?

// Planın sıradaki nağmesini kurar.
function cümleKur() {
  const c = harf(Plan, 0), soluk = harf(Plan, 1) < 33;
  let m = '', hız = 262, güç = 140;
  Olay_sayısı = 0; Olay_yeri = 0; Bölüm = c;
  if (!c) { Taksim = 0; return; }
  Plan = Plan.slice(soluk && harf(Plan, 1) ? 2 : 1);
  if (c === 97) {                                     // a: demler, sonra açılış
    for (let k = 0; k < 3; k++) olayEkle(DEM, k, 100 + k * 15, 370 - k * 50);
    m = nağmeSeç(atlat(Makam, 47, 5), 0);
    hız = 290;
  } else if (c === 99) m = nağmeSeç(atlat(Makam, 47, 6), 1);                    // c: özgü
  else if (c === 109) m = nağmeSeç(atlat(Makam, 47, 7), 2);                     // m: meyan
  else if (c === 114) { m = nağmeSeç(atlat(Makam, 47, 8), 3); hız = 300; }      // r: karar
  else {
    let k = 0;                                        // ötekiler her makamda ortak
    while (harf('ZQGMNY', k) !== c) k++;
    m = nağmeSeç(KALIPLAR[k], 4 + k);
  }
  if (c === 109 || c === 77 || c === 78) { hız = 236; güç = 175; }              // meyan coşar
  nağmeOku(m);
  const n = Nota_sayısı;
  if (!soluk) B[Nota_u + n - 1] = 8;                  // sonraki nağmeye bağlanacak
  if (c !== 114 && n > 9 && rastgele(5) < 2) {        // yarıda dur, baştan al
    let k = n >> 1;
    for (let i = n >> 2; i < n * 3 >> 2; i++) if (B[Nota_u + i] > B[Nota_u + k]) k = i;
    icraEt(k + 1, hız, güç - 15);
    olayEkle(DEM, 1, 80, 50 + rastgele(140));
  }
  icraEt(n, hız, güç);
  if (!soluk) return;
  let r = rastgele(4);                                // demleri tara, soluk al
  if (c === 114) { olayEkle(TİTRE, 0, 20, 270); r = 0; }
  if (r < 3) olayEkle(DEM, 0, 100, r * 54 + 23);
  if (r < 2) olayEkle(DEM, 1, 90, r * 54 + 23);
  if (r !== 1) olayEkle(DEM, 2, 85, 0);
  olayEkle(TİTRE, 0, 0, c === 114 ? 3100 : 230 + rastgele(410));
}

// Sıradaki olayı yapar.
function olayYap() {
  if (Olay_yeri === Olay_sayısı) cümleKur();
  if (!Taksim) return;
  const o = Olay_yeri, ne = B[Olay_ne + o], ince = B[Olay_ince + o], ş = B[Olay_şiddet + o], süre = B[Olay_süre + o];
  if (İzle) İzle(ne, ince, ş, süre);
  Olay_yeri = o + 1;
  Bekleme += süre + (süre * (rastgele(41) - 20) >> 8);                          // insan eli
  if (ne === ÇEK) { telÇek(0, ince, ş & 255, ş >> 8, 0); telÇek(1, ince, (ş & 255) * 7 >> 3, ş >> 8, ÖBEK); }
  else if (ne === BAĞ) { telKaydır(0, ince, ş); telKaydır(1, ince, ş); }
  else if (ne === DEM) telÇek(2 + ince, B[Teller + (2 + ince) * TEL_BOYU + T_HEDEF], ş, 0, 0);
  else { B[Teller + T_OYNAK] = ş; B[Teller + TEL_BOYU + T_OYNAK] = ş; }         // TİTRE
}

// ---------------------------------------------------------------- dışarıya açılan işler

const Artık = yer(ÖBEK);
let Artık_n = 0;                                      // çalınmayı bekleyen örnek
let Susan = 0, İzle = null;                           // yalnızca sınamalar için

// Çalgı seçer: 0 tanbur, 1 ud
export function sazÇalgı(ç) {
  if (ç) {
    gövdeKur(ÇALGILAR[1], 14, 37);
    Kayıp = 900; Hava = 4; Boğuk = 10000;
    Dar = 0; Oran = 22; Uç = 30000; Gür = 380; Kalın = 0;
    Kıvrak = 256;
  } else {
    gövdeKur(ÇALGILAR[0], 16, 15);
    Kayıp = 229; Hava = 2; Boğuk = 5657;
    Dar = 17; Oran = 11; Uç = 9000; Gür = 40; Kalın = 1;
    Kıvrak = 120;
  }
}

// Makamı kurar, telleri akort eder, taksimi başlatır. Aynı makam ve tohum aynı taksimi verir.
export function sazKur(makam, tohum, çalgı = 0) {
  sazÇalgı(çalgı);
  makamKur(MAKAMLAR[makam]);
  for (let t = 0; t < TEL; t++) {
    const s = Teller + t * TEL_BOYU, h = B[s + T_BANT];
    sıfırla(h, GERİ + BANT);
    sıfırla(s + 1, TEL_BOYU - 1);
    B[s + T_VUR] = GÖVDE;
    if (t < 2) B[s + T_AYRI] = 6 - t * 12;            // çift tel ±6/256 koma ayrık: canlı durur
    else if (t < 5) B[s + T_ETKİ] = 160;              // demler ezgiyle birlikte titreşir
    let ince = Durak;
    if (t === 2) ince -= 53 << 8;
    if (t === 3) ince += harf(atlat(Makam, 47, 1), 3) - 101 << 8;
    B[s + T_PERDE] = ince;
    B[s + T_HEDEF] = ince;
    telAyar(s, ince + B[s + T_AYRI]);
  }
  sıfırla(Yankı, YANKI + YANKI_YOLU);
  Bant_yeri = GERİ; Yankı_yeri = YANKI_YOLU; Yankı_loş = 0; Yankı_önce = 0; Çıkış_tabanı = 0;
  Kubbe = K(0.5);
  Tohum = tohum * 7919 + 1206 | 1;
  for (let i = 0; i < 9; i++) rastgele(2);
  sıfırla(Seçilen, 16);
  Birim = 82 + rastgele(22);
  Süs = nağmeSeç(SÜSLER, 15);
  Plan = PLANLAR[(harf(atlat(Makam, 47, 1), 4) - 48) * 2 + rastgele(2)];
  Taksim = 1; Tavır = 0; Olay_sayısı = 0; Olay_yeri = 0; Bekleme = 27; Artık_n = 0;
}

// Taksimi bırakır; teller çınlamayı sürdürür, telÇek ile elle çalınabilir.
export function sazBırak() { Taksim = 0; }

// t adresine n örnek yazar (−32767 .. 32767). Kalem'de t bir adrestir, burada bir dizi.
// Taksim sürdükçe 1 döndürür.
export function sazDoldur(t, n) {
  let y = 0;
  while (n > 0) {
    if (!Artık_n) {
      Bekleme--;
      while (Taksim && Bekleme <= 0) olayYap();
      sazÖbek(Artık);
      Artık_n = ÖBEK;
    }
    const k = n < Artık_n ? n : Artık_n;
    for (let i = 0; i < k; i++) t[y + i] = B[Artık + ÖBEK - Artık_n + i];
    y += k; n -= k; Artık_n -= k;
  }
  return Taksim;
}

// Ezgi telinin şimdiki perdesi, rast perdesinden 1/256 koma (ekranda göstermek için)
export const sazPerdesi = () => B[Teller + T_PERDE] - (RAST << 8);

// Makamın d derecesindeki perde, telÇek'in beklediği ölçüde
export const makamPerdesi = (d) => B[İnen + ENPES + d];

export const makamAdları = () => MAKAMLAR.map((m) => m.slice(0, m.indexOf('/')));

perdeleriKur();

// Sınamaların ve ölçümlerin içeriye bakabilmesi için
export const sınama = {
  B, RAST, TEL, TEL_BOYU, Teller, Gövde, Yankı, T_CAN, T_BOY,
  yankıDurumu: () => [Yankı_yeri, Yankı_loş, Yankı_önce, Çıkış_tabanı],
  bellek: () => Boş, bölüm: () => Bölüm, durak: () => (Durak >> 8) - RAST,
  diziler: () => [Çıkan, İnen, Geçki], makamKur, nağmeOku,
  notalar: () => Array.from({ length: Nota_sayısı }, (_, i) => [B[Nota_d + i], B[Nota_u + i], B[Nota_b + i]]),
  izle: (f) => { İzle = f; }, telleriSustur: (m) => { Susan = m; },
  yalın: () => { Taksim = 0; Kubbe = 0; for (let t = 2; t < 5; t++) B[Teller + t * TEL_BOYU + T_ETKİ] = 0; },
};
