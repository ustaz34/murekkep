// Sazende'nin sesi: makine kendi kendine taksim eder.
//
// Mürekkep makinesinin kurallarıyla yazılmıştır: yalnızca 32 bitlik taşan tam sayılar ve
// kesir(x, y) = (x · y) >> 16. Bütün diziler tek bellekte (B) durur, adresler sayıdır. Aynı
// işin Kalem ile yazılmışı saz.kalem dosyasındadır; ikisi son örneğine kadar aynı sesi verir
// (sina.mjs bunu denetler). Orada a[i] neyse burada B[a + i] odur, kesir_böl neyse kesirBöl o.
// Kuramı ve işleyişi OKU.md anlatır.

import {
  ALAN, MAKAMLAR, NAĞMELER, PLANLAR, HÜCRELER, SÜSLER, GÖVDELER, PERDELER,
} from './makamlar.mjs';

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
const mutlak = (x) => (x < 0 ? -x : x);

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

// Tel, gücünü çalgının gövdesine bir basamak gibi bindirir. Gövdenin bu basamağa yanıtı (Tekne)
// baştan hesaplanır ve mızrabın vuruşuna katılır; çalarken ayrıca süzgeç gerekmez. Yanıt 48
// kipin toplamıdır: kipler sekizde bir sekizli arayla dizilir, tohumla hafifçe serpilir.
// Genlikleri "kipler" metnindeki harflerdir: A 0 dB, sonraki her harf 1,5 dB aşağısı.
const TEKNE = 2052, TEKNE_PAYI = 512;                 // 2052 = 57 öbek
const Tekne = yer(TEKNE_PAYI + TEKNE) + TEKNE_PAYI;

function tekneKur(kipler, q, tohum) {
  sıfırla(Tekne, TEKNE);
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
    for (let n = 1; n < TEKNE; n++) {
      B[Tekne + n] += b;
      const y = kesir(b, h) - kesir(a, r) | 0;
      a = b; b = y;
    }
    u = kesir(u, 71468);
  }
  for (let n = 0; n < 256; n++) {                     // sonu yumuşakça sıfıra insin
    const i = Tekne + TEKNE - 1 - n;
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
      a = B[o + i]; z = kesir(a, h0) + kesir(b, h1) + kesir(c, h2) | 0;
      B[y + i] = z; B[x + i] += z;
      c = B[o + 1 + i]; z = kesir(c, h0) + kesir(a, h1) + kesir(b, h2) | 0;
      B[y + 1 + i] = z; B[x + 1 + i] += z;
      b = B[o + 2 + i]; z = kesir(b, h0) + kesir(c, h1) + kesir(a, h2) | 0;
      B[y + 2 + i] = z; B[x + 2 + i] += z;
    }
  }
  B[s + T_CAN] += mutlak(z) - B[s + T_CAN] >> 3;
}

function telÖbek(s) {
  if (B[s + T_VUR] < TEKNE) {                         // mızrabın vuruşunu tele kat
    const v = Tekne + B[s + T_VUR], w = v - B[s + T_EN];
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
      const tit = kesir(B[s + T_TİTREK], sin(B[s + T_EVRE])) >> 7;
      telAyar(s, B[s + T_PERDE] + tit + B[s + T_AYRI]);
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
  const n = B[s + T_BOY];
  B[s + T_SÖN] = ((n + 4) / 3 | 0) * 3;
  B[s + T_VUR] = -gecik;
  B[s + T_SÜZ] = 0;
  B[s + T_EN] = Dar + (n * Oran >> 8) + rastgele(3) + 1;
  B[s + T_GÜÇ] = şiddet * şiddet * (Gür + n * Kalın) >> 7;
  B[s + T_PARLAK] = Uç + şiddet * 150;
}

// Çalan teli çekmeden başka perdeye kaydırır; hız: 18 örnekte kaç 1/256 koma.
export function telKaydır(t, ince, hız) {
  const s = Teller + t * TEL_BOYU;
  B[s + T_HEDEF] = ince;
  B[s + T_KAYMA] = hız;
}

// Ezginin çift teli: ikincisi bir öbek geç ve hafif vurulur.
export function ezgiÇek(ince, şiddet, oynak) {
  telÇek(0, ince, şiddet, oynak, 0);
  telÇek(1, ince, şiddet * 7 >> 3, oynak, ÖBEK);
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
  let a = arada(mutlak(x) - 16384, 0, 32766);
  a -= a * a >> 16;
  if (x > 16383) return 16384 + a;
  if (x < -16384) return -16384 - a;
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

// ---------------------------------------------------------------- nağme: yazıdan notalara

let Makam = 0, Asma = '', Güçlü = 0, Tiz = 0, Süs = '';   // Makam: kaydın MAKAMLAR'daki yeri
const Çıkan = yer(16), İnen = yer(16), Geçki = yer(16);   // dizileri

// Bölükler boşlukla ayrılır.
function bölükBoyu(m) {
  let i = 0;
  while (harf(m, i) > 32) i++;
  return i;
}

// Nağme yazısındaki perde harfi → derece
const derece = (c) => (c < 58 ? c - 48 : c < 97 ? c - 55 : c - 123);

// Boşlukla ayrılmış bölüklerden birini seçer; hepsi çalınmadan hiçbirini yinelemez.
const Çalınan = yer(16);
function nağmeSeç(m, havuz) {
  let n = 1;
  for (let i = 0; i < m.length; i++) if (harf(m, i) === 32) n++;
  let r = rastgele(n), s = B[Çalınan + havuz];
  if (s === (1 << n) - 1) s = 0;
  while (s >> r & 1) r = (r + 1) % n;
  B[Çalınan + havuz] = s | 1 << r;
  while (r) { if (harf(m, 0) === 32) r--; m = m.slice(1); }
  return m;
}

// Bir nota üç sözcüktür: derece, uzunluk (4 bir birim), bayraklar.
const NOTA = 960;
const Ezgi = yer(NOTA);
const KALIŞ = 1, AKICI = 2, GEÇKİLİ = 4, VURGU = 8;
let Ezgi_ucu = 0, Geçkide = 0;

function notaEkle(d, u, b) {
  const n = Ezgi_ucu;
  if (n < Ezgi + NOTA) {
    B[n] = arada(d, -4, 11);
    B[n + 1] = u;
    B[n + 2] = b | Geçkide;
    Ezgi_ucu = n + 3;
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
      notaEkle(a + (i + derece(harf(hücre, j))) * s, u, AKICI);
      if (tartı === 1 && j === 0 || tartı === 2 && j === n - 1) B[Ezgi_ucu - 2] = 6;
      if (j === 0) B[Ezgi_ucu - 1] |= VURGU;
    }
  }
}

// Nağme yazısını (makamlar.mjs) okur, notalara çevirir.
function nağmeOku(m) {
  let taban = 0, yol = 0, ilk = 0;
  Ezgi_ucu = Ezgi; Geçkide = 0;
  for (let i = 0; i < bölükBoyu(m); i++) {
    const c = harf(m, i), son = Ezgi_ucu - 3;
    if (c === 68) taban = 0;                          // D
    else if (c === 71) taban = Güçlü;                 // G
    else if (c === 84) taban = Tiz;                   // T
    else if (c === 81) taban = derece(harf(Asma, rastgele(Asma.length)));       // Q
    else if (c === 46) B[son + 1] += 4;               // .
    else if (c === 39) B[son + 1] = 2;                // '
    else if (c === 58) { B[son + 1] = 16; B[son + 2] |= KALIŞ; }                // :
    else if (c === 62) yol = 1;                       // >
    else if (c === 40) ilk = Ezgi_ucu;                // (
    else if (c === 41) yol = 2;                       // )
    else if (c === 33) Geçkide ^= GEÇKİLİ;            // !
    else if (c === 38) {                              // &
      for (let j = 0; j < bölükBoyu(Süs); j++) notaEkle(B[son] + derece(harf(Süs, j)), 3, AKICI);
    } else {
      const d = taban + derece(c);
      if (yol === 1) geçitEkle(B[son], d, rastgele(4) ? nağmeSeç(HÜCRELER, 14) : Süs, rastgele(3));
      if (yol === 2) {                                // motif, sonu hedefe varana dek kayar
        const n = Ezgi_ucu - ilk, s = d < B[ilk] ? -1 : 1;
        while ((d - B[Ezgi_ucu - 3]) * s > 0 && Ezgi_ucu < Ezgi + NOTA - 30) {
          for (let j = 0; j < n; j += 3) {
            notaEkle(B[Ezgi_ucu - n] + s, 3, j ? AKICI : AKICI | VURGU);
          }
        }
      }
      yol = 0;
      notaEkle(d, 4, 0);
    }
  }
}

// ---------------------------------------------------------------- icra: notalardan olaylara

// Bir olay dört sözcüktür: ne, perde, şiddet, süre (öbek).
const OLAY = 6000;
const Olaylar = yer(OLAY);
const ÇEK = 1, BAĞ = 2, DEM = 3, TİTRE = 4;
let Olay_ucu = 0, Olay_yeri = 0, Bekleme = 0;
let Birim = 0;                                        // bir birimin süresi, öbek
let Tavır = 0;                                        // son kalışın biçimi

function olayEkle(ne, ince, şiddet, süre) {
  const o = Olay_ucu;
  if (o < Olaylar + OLAY) {
    B[o] = ne;
    B[o + 1] = ince;
    B[o + 2] = şiddet;
    B[o + 3] = süre;
    Olay_ucu = o + 4;
  }
}

// Kalış: bir seste oyalanma. Art arda iki kalış aynı biçimde çalınmaz. süre öbek; oynak titremenin
// genişliği; komşu bir üstteki perde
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
    return;
  }
  if (r === 1) {                                      // hızlanıp yavaşlayan mızrap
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
  } else if (r === 2) {                               // ses, dem, ses, dem
    let j = 0;
    while (süre > 0) {
      if (j & 1) olayEkle(DEM, j >> 1, ş * 5 >> 3, a);
      else olayEkle(ÇEK, ince, ş, a);
      süre -= a;
      a += a >> 4;
      ş -= 5;
      j = j + 1 & 3;
    }
  } else if (r === 3) {                               // düz vuruşlar, sonra çınlama
    olayEkle(DEM, 0, ş >> 1, 0);
    for (let j = 3 + rastgele(3); j > 0; j--) { olayEkle(ÇEK, ince, ş - (j & 1) * 24, a); ş -= 6; }
  } else {                                            // komşusuyla dalgalanma
    olayEkle(ÇEK, ince, ş, a);
    for (let j = 2 + rastgele(2); j > 0; j--) {
      olayEkle(BAĞ, komşu, 120, a >> 1);
      olayEkle(BAĞ, ince, 120, a >> 1);
    }
    olayEkle(DEM, 0, ş >> 1, 0);
    ş -= 20;
  }
  olayEkle(ÇEK, ince, ş, a);
  olayEkle(TİTRE, 0, oynak, a * 3);
}

// n notasının çevresinde d derecesi. Oynak perdeler çıkarken tizleşir, inerken pesleşir.
function perdesi(n, d, yön) {
  let p = İnen;
  if (B[n + 2] & GEÇKİLİ) p = Geçki;
  else if (yön > 0) p = Çıkan;
  return B[p + 4 + arada(d, -4, 11)];
}

// Ezgi .. son arasını çalınacak olaylara çevirir. Cümle ağır girer, akar, sona doğru yayılır.
// hız 256 olağan (büyüğü ağır); güç: cümlenin şiddeti
function icraEt(son, hız, güç) {
  let önce = B[Ezgi];
  for (let n = Ezgi; n < son; n += 3) {
    const d = B[n], u = B[n + 1], b = B[n + 2];
    let s = n + 3, yön = -1;                          // ezgi nereye gidiyor?
    while (s < Ezgi_ucu && B[s] === d) s += 3;
    if (s < Ezgi_ucu) yön = B[s] - d;
    const ince = perdesi(n, d, yön), üst = perdesi(n, d + 1, -1);
    let k = ((n - Ezgi) * 9 / (son - Ezgi) | 0) - 4;
    let süre = (u * Birim * (216 + k * k * 7) >> 10) * hız >> 8;
    if (b & AKICI) süre = süre * 7 >> 3;
    let ş = güç + d * 3 + rastgele(20);
    if (b & VURGU || u > 4) ş += 20;
    else if (n - Ezgi & 1) ş -= 14;
    ş = arada(ş, 60, 245);
    const duru = d === 0 || d === Güçlü || d === Tiz; // yapının direkleri dümdüz durur
    const oynak = duru ? 40 : 110 + rastgele(90);
    if (u > 4 && !rastgele(3)) olayEkle(DEM, rastgele(2), ş * 5 >> 3, 0);
    if (b & KALIŞ || n === son - 3) { kalışEkle(ince, süre, ş, oynak, üst); continue; }
    let kıvrım = 0;                                   // ötekiler bükülür, en çok da dönülen perde
    if (!duru && süre > 54) {
      k = yön > 0 ? 200 : önce < d ? 800 : 450;
      kıvrım = -((k + rastgele(k)) * Kıvrak >> 8) << 8;
    }
    const r = rastgele(7);
    if (r === 0 && (u > 4 || süre > 80 && önce > d)) {
      olayEkle(ÇEK, üst, ş, 23);                      // çarpma: üst komşudan bağla
      olayEkle(BAĞ, ince, 90, süre - 23);
    } else if (u < 5) olayEkle(ÇEK, ince, ş | kıvrım, süre);
    else if (r === 1 && önce < d) {                   // alttan kaydır
      olayEkle(ÇEK, perdesi(n, d - 1, 1) + ince >> 1, ş, 11);
      olayEkle(BAĞ, ince, 18, süre - 11);
    } else {                                          // uzun ses: bir daha vur, deme vur, titret
      süre >>= 1;
      olayEkle(ÇEK, ince, ş | kıvrım, süre);
      if (r < 4) olayEkle(ÇEK, ince, ş - 25 | kıvrım, süre);
      else if (r === 4) olayEkle(DEM, rastgele(2), ş * 3 >> 2, süre);
      else olayEkle(TİTRE, 0, oynak >> 1, süre);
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
  Bölüm = c; Olay_yeri = Olaylar; Olay_ucu = Olaylar;
  if (!c) { Taksim = 0; return; }
  Plan = Plan.slice(harf(Plan, 1) === 32 ? 2 : 1);
  if (c === 97) {                                     // a: demler, sonra açılış
    for (let k = 0; k < 3; k++) olayEkle(DEM, k, 100 + k * 15, 370 - k * 50);
    m = nağmeSeç(MAKAMLAR[Makam + 6], 0);
    hız = 290;
  } else if (c === 99) m = nağmeSeç(MAKAMLAR[Makam + 7], 1);                    // c: özgü
  else if (c === 109) m = nağmeSeç(MAKAMLAR[Makam + 8], 2);                     // m: meyan
  else if (c === 114) { m = nağmeSeç(MAKAMLAR[Makam + 9], 3); hız = 300; }      // r: karar
  else {
    let k = 0;                                        // ötekiler her makamda ortak
    while (harf('ZQGMNY', k) !== c) k++;
    m = nağmeSeç(NAĞMELER[k], 4 + k);
  }
  if (c === 109 || c === 77 || c === 78) { hız = 236; güç = 175; }              // meyan coşar
  nağmeOku(m);
  const son = Ezgi_ucu;
  let n = (son - Ezgi) / 3;
  if (!soluk) B[son - 2] = 8;                         // sonraki nağmeye bağlanacak
  if (c !== 114 && n > 9 && rastgele(5) < 2) {        // yarıda dur, baştan al
    let k = Ezgi + (n >> 1) * 3;
    for (let i = Ezgi + (n >> 2) * 3; i < Ezgi + (n * 3 >> 2) * 3; i += 3) {
      if (B[i + 1] > B[k + 1]) k = i;
    }
    icraEt(k + 3, hız, güç - 15);
    olayEkle(DEM, 1, 80, 50 + rastgele(140));
  }
  icraEt(son, hız, güç);
  if (!soluk) return;
  let r = rastgele(4);                                // demleri tara, soluk al
  n = 160 + rastgele(340);
  if (c === 114) { olayEkle(TİTRE, 0, 20, 270); r = 0; n = 3100; }
  if (r < 3) olayEkle(DEM, 0, 100, r * 54 + 23);
  if (r < 2) olayEkle(DEM, 1, 90, r * 54 + 23);
  if (r !== 1) olayEkle(DEM, 2, 85, 0);
  olayEkle(TİTRE, 0, 0, n);
}

// Sıradaki olayı yapar.
function olayYap() {
  if (Olay_yeri === Olay_ucu) cümleKur();
  if (!Taksim) return;
  const o = Olay_yeri, ne = B[o], ince = B[o + 1], ş = B[o + 2];
  if (İzle) İzle(ne, ince, ş, B[o + 3]);
  Olay_yeri = o + 4;
  Bekleme += B[o + 3] + (B[o + 3] * (rastgele(41) - 20) >> 8);                  // insan eli
  if (ne === ÇEK) ezgiÇek(ince, ş & 255, ş >> 8);
  else if (ne === BAĞ) { telKaydır(0, ince, ş); telKaydır(1, ince, ş); }
  else if (ne === DEM) telÇek(2 + ince, B[Teller + (2 + ince) * TEL_BOYU + T_HEDEF], ş, 0, 0);
  else { B[Teller + T_OYNAK] = ş; B[Teller + TEL_BOYU + T_OYNAK] = ş; }         // TİTRE
}

// "2-1" gibi üçlüleri diziye işler: derece, işaret, yarım koma
function perdeleriDeğiştir(dizi, m) {
  for (let i = 0; i < m.length; i += 3) {
    let f = harf(m, i + 2) - 48 << 7;
    if (harf(m, i + 1) === 45) f = -f;
    B[dizi + 4 + derece(harf(m, i))] += f;
  }
}

// Diziler durağın dört perde altından başlar.
function makamKur(m) {
  Makam = m;
  const y = MAKAMLAR[m + 1], a = MAKAMLAR[m + 2];
  Güçlü = harf(y, 1) - 48;
  Tiz = harf(y, 2) - 48;
  Plan = PLANLAR[(harf(y, 4) - 48) * 2 + rastgele(2)];
  Asma = y.slice(5);
  let k = RAST + harf(y, 0) - 48;
  for (let i = 0; i < 4; i++) k -= harf(a, i) - 48;
  for (let i = 0; i < 16; i++) {
    B[Çıkan + i] = k << 8;
    k += harf(a, i) - 48;
  }
  kopyala(İnen, Çıkan, 16);
  perdeleriDeğiştir(Çıkan, MAKAMLAR[m + 3]);
  perdeleriDeğiştir(İnen, MAKAMLAR[m + 4]);
  kopyala(Geçki, İnen, 16);
  perdeleriDeğiştir(Geçki, MAKAMLAR[m + 5]);
}

// ---------------------------------------------------------------- dışarıya açılan işler

const Artık = yer(ÖBEK);
let Artık_n = 0;                                      // çalınmayı bekleyen örnek
let Susan = 0, İzle = null;                           // yalnızca sınamalar için

// Makamı kurar, telleri akort eder, taksimi başlatır; çalgı 0 tanbur, 1 ud. Aynı makam, tohum ve
// çalgı hep aynı taksimi verir.
export function sazKur(makam, tohum, çalgı = 0) {
  if (çalgı) {
    tekneKur(GÖVDELER[1], 14, 37);
    Kayıp = 900; Hava = 4; Boğuk = 10000;
    Dar = 0; Oran = 22; Uç = 30000; Gür = 380; Kalın = 0; Kıvrak = 256;
  } else {
    tekneKur(GÖVDELER[0], 16, 15);
    Kayıp = 229; Hava = 2; Boğuk = 5657;
    Dar = 17; Oran = 11; Uç = 9000; Gür = 40; Kalın = 1; Kıvrak = 120;
  }
  Tohum = tohum * 7919 + 1206 | 1;
  for (let i = 0; i < 9; i++) rastgele(2);
  sıfırla(Çalınan, 16);
  makamKur(makam * ALAN);
  Süs = nağmeSeç(SÜSLER, 15);
  Birim = 82 + rastgele(22);
  const durak = B[Çıkan + 4];
  for (let t = 0; t < TEL; t++) {
    const s = Teller + t * TEL_BOYU;
    sıfırla(B[s + T_BANT], GERİ + BANT);
    sıfırla(s + 1, TEL_BOYU - 1);
    B[s + T_VUR] = TEKNE;
    if (t < 2) B[s + T_AYRI] = 6 - t * 12;            // çift tel azıcık ayrık: ses canlı durur
    else if (t < 5) B[s + T_ETKİ] = 160;              // demler ezgiyle birlikte titreşir
    let ince = durak;
    if (t === 2) ince -= 53 << 8;
    if (t === 3) ince += harf(MAKAMLAR[Makam + 1], 3) - 101 << 8;
    B[s + T_PERDE] = ince;
    B[s + T_HEDEF] = ince;
    telAyar(s, ince + B[s + T_AYRI]);
  }
  sıfırla(Yankı, YANKI + YANKI_YOLU);
  Bant_yeri = GERİ; Yankı_yeri = YANKI_YOLU; Yankı_loş = 0; Yankı_önce = 0; Çıkış_tabanı = 0;
  Kubbe = K(0.7);
  Olay_yeri = Olaylar; Olay_ucu = Olaylar;
  Taksim = 1; Tavır = 0; Bekleme = 27; Artık_n = 0;
}

// Taksimi bırakır; teller çınlamayı sürdürür, ezgiÇek ve telÇek ile elle çalınabilir.
export function sazBırak() { Taksim = 0; }

// t dizisine n örnek yazar (−32767 .. 32767). Taksim sürdükçe 1 döndürür.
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

// Ezgi telinin şimdiki perdesi (ince), kulağa geldiği gibi: kayması içinde, titremesi dışında
export const sazPerdesi = () => B[Teller + T_PERDE];

// Kurulu makamın d derecesindeki perde (ince): −4 .. 11
export const makamPerdesi = (d) => B[İnen + 4 + arada(d, -4, 11)];

// En yakın perdenin adı; ortada kalan, pesletilmiş bir üstteki sayılır (uşşakta segâh gibi).
export function perdeAdı(ince) {
  const k = (ince + 128 >> 8) - RAST;
  let p = 0;
  while (PERDELER[p + 2] <= k || PERDELER[p + 2] - k <= k - PERDELER[p]) p += 2;
  return PERDELER[p + 1];
}

export const makamAdları = () => MAKAMLAR.filter((_, i) => i % ALAN === 0);

perdeleriKur();

// Sınamaların ve ölçümlerin içeriye bakabilmesi için
export const sınama = {
  B, RAST, ÖBEK, TEL, TEL_BOYU, Teller, Tekne, T_CAN, T_BOY, nağmeOku,
  bellek: () => Boş,
  bölüm: () => Bölüm,
  durak: () => (B[Çıkan + 4] >> 8) - RAST,
  diziler: () => [Çıkan, İnen, Geçki],
  makamKur: (m) => makamKur(m * ALAN),
  notalar: () => {                                    // [derece, uzunluk, bayraklar]
    const n = [];
    for (let i = Ezgi; i < Ezgi_ucu; i += 3) n.push([B[i], B[i + 1], B[i + 2]]);
    return n;
  },
  tel: (t) => {                                       // şu anki perdesi (titremesiyle), tepesi
    const k = Teller + t * TEL_BOYU, son = B[k + T_BANT] + Bant_yeri;
    let tepe = 0;
    for (let i = son - B[k + T_BOY]; i < son; i++) tepe = Math.max(tepe, mutlak(B[i]));
    return [B[k + T_PERDE] + (kesir(B[k + T_TİTREK], sin(B[k + T_EVRE])) >> 7), tepe];
  },
  izle: (f) => { İzle = f; },                         // her olayda çağrılır
  telleriSustur: (m) => { Susan = m; },
  yalın: () => {                                      // yalnız elle çekilen teller, yankısız
    Taksim = 0; Kubbe = 0;
    for (let t = 2; t < 5; t++) B[Teller + t * TEL_BOYU + T_ETKİ] = 0;
  },
};
