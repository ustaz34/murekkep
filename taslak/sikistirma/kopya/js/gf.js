// GF(256) aritmetiği, Reed–Solomon kodlama ile onarma, CRC-32.
//
// Yaprak biçiminin bütün hata onarımı bu dosyadadır (bkz. belgeler/yaprak.md, 4. bölüm).
// Cisim: GF(2^8), indirgeme polinomu x^8 + x^4 + x^3 + x^2 + 1 (0x11D), üreteç α = 2.
// Üreteç polinomunun kökleri α^0 … α^(p−1); sözcüğün ilk baytı en yüksek dereceli katsayıdır.

/** US[i] = α^i. Üslerin toplamı mod alınmadan kullanılabilsin diye iki tur yazılıdır. */
export const US = new Uint8Array(512);
/** LOG[α^i] = i. LOG[0] tanımsızdır (0 durur, kullanılmamalıdır). */
export const LOG = new Uint8Array(256);

for (let i = 0, x = 1; i < 255; i++) {
  US[i] = US[i + 255] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 0x11d;
}
US[510] = 1;
US[511] = 2;

export const carp = (a, b) => (a && b ? US[LOG[a] + LOG[b]] : 0);
export const ters = (a) => US[255 - LOG[a]];

const ureteler = new Map();

/** p dereceli üreteç polinomu; katsayılar en yüksek dereceden başlar, ilki hep 1'dir. */
export function uretec(p) {
  let g = ureteler.get(p);
  if (g) return g;
  g = new Uint8Array(p + 1);
  g[0] = 1;
  // Her adımda polinom (x + α^i) ile çarpılır.
  for (let i = 0; i < p; i++) {
    for (let j = i + 1; j > 0; j--) g[j] ^= carp(g[j - 1], US[i]);
  }
  ureteler.set(p, g);
  return g;
}

/** Verinin p onarım baytını hesaplar: veri · x^p polinomunun üretece bölümünden kalan. */
export function rsKodla(veri, p) {
  const g = uretec(p);
  const kalan = new Uint8Array(p);
  for (let i = 0; i < veri.length; i++) {
    const ust = veri[i] ^ kalan[0];
    kalan.copyWithin(0, 1);
    kalan[p - 1] = 0;
    if (ust) {
      const l = LOG[ust];
      for (let j = 0; j < p; j++) if (g[j + 1]) kalan[j] ^= US[l + LOG[g[j + 1]]];
    }
  }
  return kalan;
}

/**
 * Sözcüğün p sendromunu hesaplar (S[i] = sözcük polinomunun α^i'deki değeri).
 * Hepsi sıfırsa sözcük hatasızdır; bu durumda işlev false döndürür.
 */
export function rsSendrom(sozcuk, p, S) {
  const n = sozcuk.length;
  let kirli = 0;
  for (let i = 0; i < p; i++) {
    let s = sozcuk[0];
    for (let j = 1; j < n; j++) s = (s ? US[LOG[s] + i] : 0) ^ sozcuk[j];
    S[i] = s;
    kirli |= s;
  }
  return kirli !== 0;
}

// Onarım sırasında kullanılan çalışma alanları (her çağrıda yeniden ayrılmasın diye burada).
const calismaS = new Uint8Array(256);
const calismaL = new Uint8Array(257);
const calismaB = new Uint8Array(257);
const calismaT = new Uint8Array(257);
const calismaO = new Uint8Array(257);
const calismaYer = new Uint8Array(256);
const calismaDeger = new Uint8Array(256);

/**
 * Sözcüğü yerinde onarır. `silinti`, yeri bilinen güvenilmez baytların sıra numaralarıdır
 * (silinti sayısı f ise 2·hata + f ≤ p oldukça onarım başarılıdır).
 *
 * Döndürdüğü: silinti dışında bulunan hata sayısı; onarılamadıysa −1 (sözcük değişmez).
 * `S` verilirse sendromlar yeniden hesaplanmaz: aynı sözcük değişik silintilerle denenirken
 * işe yarar.
 */
export function rsCoz(sozcuk, p, silinti = [], S = null) {
  const n = sozcuk.length;
  const f = silinti.length;
  if (f > p) return -1;
  if (!S) {
    S = calismaS;
    if (!rsSendrom(sozcuk, p, S)) return 0;
  }

  // Bulucu polinom Λ(x) = Π (1 − X_i·x). Önce silintilerin çarpanları konur.
  const L = calismaL.fill(0, 0, p + 1);
  L[0] = 1;
  for (let i = 0; i < f; i++) {
    const us = n - 1 - silinti[i];
    for (let j = i + 1; j > 0; j--) if (L[j - 1]) L[j] ^= US[LOG[L[j - 1]] + us];
  }

  // Berlekamp–Massey: Λ'yı sendromlara uyana kadar, en küçük dereceyle büyütür.
  const B = calismaB;
  const T = calismaT;
  B.set(L.subarray(0, p + 1));
  let derece = f;
  for (let r = f; r < p; r++) {
    let fark = 0;
    for (let i = 0; i <= derece; i++) {
      if (L[i] && S[r - i]) fark ^= US[LOG[L[i]] + LOG[S[r - i]]];
    }
    B.copyWithin(1, 0, p);
    B[0] = 0;
    if (!fark) continue;
    const lf = LOG[fark];
    const uzar = 2 * derece <= r + f;
    if (uzar) T.set(L.subarray(0, p + 1));
    for (let i = 1; i <= p; i++) if (B[i]) L[i] ^= US[LOG[B[i]] + lf];
    if (uzar) {
      for (let i = 0; i <= p; i++) B[i] = T[i] ? US[LOG[T[i]] + 255 - lf] : 0;
      derece = r + 1 + f - derece;
      if (derece > p) return -1;
    }
  }
  let gercek = p;
  while (gercek > 0 && !L[gercek]) gercek--;
  if (gercek !== derece || 2 * (derece - f) + f > p) return -1;

  // Chien taraması: Λ'nın kökleri hatalı baytların yerleridir.
  let kok = 0;
  for (let i = 0; i < n && kok < derece; i++) {
    const tersUs = (255 - (n - 1 - i)) % 255; // log(X^-1)
    let v = L[derece];
    for (let j = derece - 1; j >= 0; j--) v = (v ? US[LOG[v] + tersUs] : 0) ^ L[j];
    if (!v) calismaYer[kok++] = i;
  }
  if (kok !== derece) return -1;

  // Forney: Ω(x) = S(x)·Λ(x) mod x^p; hatanın değeri X·Ω(X^-1) / Λ'(X^-1).
  const O = calismaO;
  for (let i = 0; i < derece; i++) {
    let v = 0;
    for (let j = 0; j <= i; j++) if (L[j] && S[i - j]) v ^= US[LOG[L[j]] + LOG[S[i - j]]];
    O[i] = v;
  }
  for (let t = 0; t < kok; t++) {
    const us = n - 1 - calismaYer[t];
    const tersUs = (255 - us) % 255;
    let pay = 0;
    for (let j = derece - 1; j >= 0; j--) pay = (pay ? US[LOG[pay] + tersUs] : 0) ^ O[j];
    const kare = (2 * tersUs) % 255;
    let payda = 0;
    for (let j = (derece - 1) | 1; j >= 1; j -= 2) {
      payda = (payda ? US[LOG[payda] + kare] : 0) ^ (j <= derece ? L[j] : 0);
    }
    if (!payda) return -1;
    calismaDeger[t] = pay ? US[(LOG[pay] + us + 255 - LOG[payda]) % 255] : 0;
  }
  for (let t = 0; t < kok; t++) sozcuk[calismaYer[t]] ^= calismaDeger[t];
  return derece - f;
}

const crcTablosu = new Int32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  crcTablosu[i] = c;
}

/** Bilinen CRC-32 (zlib, PNG, Ethernet): "123456789" için 0xCBF43926. */
export function crc32(veri) {
  let c = -1;
  for (let i = 0; i < veri.length; i++) c = crcTablosu[(c ^ veri[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
