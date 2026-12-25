// Sıkıştırma: kâğıda basılacak baytları küçültür, kâğıttan okunanları geri açar.
//
//   sıkıştır([{ bayt, kod }, …])     parçaların hepsi tek bir bayt dizisinde (Uint8Array)
//   aç(akış, [{ boy, kod }, …])      parçalar, aynı sırayla (Uint8Array dizisi)
//
// "kod" doğruysa parça yazı değil, Mürekkep makinesinin kodudur. Her parçada model baştan başlar.
//
// Asıl açıcı ve asıl sıkıştırıcı makinenin içindedir: kaynak/tohum.kalem, kaynak/sikistirma.kalem.
// Bu dosya onların bilgisayardaki eşidir ve bit bit aynı hesabı yapar; model kaynak/model.kalem'de
// anlatılır, buradaki adlar oradakilerdir. Sabitleri araclar/ayar/ayarla.mjs iki dosyaya birden yazar.
import { bayta } from './harfler.js';

export const YAZIDA = 'KUa1 TKB abc b1ML S VabB KNBA 6IM K aKMAB1 1 NÜSaME1 E FSa';
export const KODDA = '^ h` ` c`_ abd `^dhbagl ^` `dc_^ _ d` ^d c_g^ a b';
export const TÜRLER = '        =<),.\n:;"(*>-+[#iüöeıuoağtpşmnrkçgsdlzby23016584';
export const HIZ = 140, AĞIRLIK = 0x140002;

const UZMAN = 14, KAYIT = 4096, KOVA = 0x80000, KARMA = 0x2F0B4C47, UÇ = UZMAN * KAYIT;
const [A, B, D, E, F, K, L, M, N, S, T, U, V, Ü, BİR, ALTI] = bayta('ABDEFKLMNSTUVÜ16');     // t'deki yerler
const harfler = bayta(TÜRLER);

const kesir = (x, y) => Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536) | 0;

const eğri = new Int32Array(2 * UÇ), ters = new Int32Array(4096);       // ortaları 0'dır
for (let x = 0, y = 0; x < UÇ; x++) {
  const a = y >> 8, b = a >> 4;
  eğri[UÇ + x] = a; eğri[UÇ - x] = -a;
  if (!ters[2048 + b]) { ters[2048 + b] = x * HIZ; ters[2047 - b] = -x * HIZ; }
  y += 0x400000 - (kesir(y, y) >> 8) >> 10;
}
const sonra = [
  Uint8Array.from({ length: 256 }, (_, x) => x + (x < 240) * 16 - ((x & 15) > 2) * ((x & 15) >> 1)),
  Uint8Array.from({ length: 256 }, (_, x) => x + ((x & 15) < 15) - (x > 47) * (x >> 5) * 16),
];

// yazı'nın her harfini kararlara böler. karar(olasılık), 1 olmasının olasılığı (65536'da) verilince
// kararı söyler: açarken akıştan okur, sıkıştırırken sıradaki harfe bakar.
function model(yazı, ham, karar, harfBaşı) {
  const kovalar = new Int32Array(KOVA * 2), durum = new Uint8Array(kovalar.buffer), izleyen = new Uint8Array(65536);
  const kayıt = new Int32Array(UÇ).fill(AĞIRLIK), t = new Int32Array(260);
  const uzmanlar = (ham ? KODDA : YAZIDA).split(' ').map((u) => bayta(u));
  const özet = new Int32Array(UZMAN), kovası = new Int32Array(UZMAN), sözü = new Int32Array(UZMAN), yoldaş = new Int32Array(UZMAN);
  const ayraçlar = new Int32Array(66);
  const eşler = new Int32Array(0x40000);
  let satır = 0, önceki = -1, iz = -1, ize = 0, eş = 0, uzun = 0;
  for (let p = 0; p < yazı.length;) {
    harfBaşı?.(yazı[p]); globalThis.İZ?.(p, t, bu => bu);
    const yer = ham ? p & 3 : 0;
    if (ham) t[D] = yer + t[96 + yer] * 8;
    for (let u = 0; u < UZMAN; u++) {
      let h = 0xC0000 + (UZMAN - 1 - u) * KAYIT * 4 - yer * 4;
      for (const b of uzmanlar[u]) h = Math.imul(h + t[b + yer], KARMA);
      özet[u] = h ^ h >>> 15;
    }
    const üslup = (t[K] << 8 | t[97]) + 3064;
    let d = ham, tur = (d & 2) + 1;
    while (tur) {
      const dizi = ((t[D] & 511) * 2 | d === 0) + 1023;
      let doluluk = t[K] + 256;
      let bilen = -1, yeni = -1;
      for (let u = 0; u < UZMAN; u++) {
        const h = özet[u] + Math.imul(d, KARMA) | 0;
        let a = (h >>> 13) * 2;
        if ((kovalar[a] ^ h) & 255) {
          const z = a ^ 2;
          if ((kovalar[z] ^ h) & 255) {
            const x = durum[z * 4 + 1], y = durum[a * 4 + 1];
            if ((x & 15) + (x >> 4) < (y & 15) + (y >> 4)) a = z;
            kovalar[a] = h & 255; kovalar[a + 1] = 0;
            kovası[u] = a * 4; yoldaş[u] = yeni; yeni = u;
            continue;
          }
          a = z;
        }
        kovası[u] = a * 4; yoldaş[u] = bilen; bilen = u;
        doluluk += 4;
      }
      let g = 1;
      while (g < 8) {
        const soru = ((d & 15 | 32) * 8 + (t[D] & 7)) * 8 + g;
        let x = 0;
        for (let u = bilen; u >= 0; u = yoldaş[u]) {
          const c = u * KAYIT, a = sözü[u] = ters[2048 + (kayıt[c + durum[kovası[u] + g]] >> 20)];
          x = x + kesir(a, kayıt[c + soru] + kayıt[c + doluluk] + kayıt[c + dizi] + kayıt[c + üslup] | 0) | 0;
        }
        let a = eğri[UÇ + (x >> 16)], h = -0x8000;
        const bit = karar(a - h);
        h += bit << 16;
        a = h - a;
        if (kesir(a, a)) {
          h <<= 6;
          for (let u = bilen; u >= 0; u = yoldaş[u]) {
            const c = u * KAYIT, pay = kesir(sözü[u], a);
            kayıt[c + soru] += pay; kayıt[c + dizi] += pay; kayıt[c + üslup] += pay; kayıt[c + doluluk] += pay >> 1;
            const j = durum[kovası[u] + g], y = kayıt[c + j], n = y & 1023;
            durum[kovası[u] + g] = sonra[bit][j];
            kayıt[c + j] = y + (((h - (y >> 10)) / n | 0) << 10) + (n < 1023);
          }
        }
        for (let u = yeni; u >= 0; u = yoldaş[u]) durum[kovası[u] + g] = sonra[bit][0];
        g = g * 2 + bit;
      }
      d = d * 8 + g - 8;
      tur--;
      if (d < 8) tur = -10924 >> d * 2 & 3;
    }
    let s = 7;
    if (d < 56) { s = d >> 3; d = harfler[d]; }
    d &= 255;
    yazı[p++] = d;
    t.copyWithin(98, 97, 117);
    t[97] = d;
    t[D] = t[D] << 3 | s;
    if (ham) continue;
    t[B] = s ? 0 : t[B] + 1;
    let a = t[A] & 63;
    const x = t[S];
    if (s < 3) {
      t[S] = 0;
      if (s) t[N] = t[N] << 8 | d;
    } else {
      if (!x) { t[V] = t[U]; t[U] = 0; t[N] <<= 8; }
      t[S] = Math.imul(x + (d | 32), KARMA);
      if (t[98] === 10) t[F]++;
    }
    if (d === 40 || d === 91) ayraçlar[++a + 1] = x;                   // ( [
    if (d === 41 || d === 93) a--;                                     // ) ]
    if (d === 44) ayraçlar[a + 1]++;                                   // ,
    if (d === 34) t[K] ^= 2;                                           // "
    if (d === 35) t[K] |= 1;                                           // #
    t[U] = Math.imul(t[U] + d, KARMA);
    t[BİR] = s;
    t[ALTI] = t[D] << 14;
    t[M] = t[N] << 24;
    ize = Math.imul(ize + d, KARMA << 6);
    const y = ize >>> 14, im = ize << 24;
    if (uzun && yazı[eş] === d) { uzun++; eş++; } else { eş = eşler[y] ^ im; uzun = +!(eş - 1 >>> 23); }
    eşler[y] = p ^ im;
    t[L] = uzun ? yazı[eş] | (uzun > 4) << 8 : 0;
    izleyen[iz] = d;
    iz = d << 8 | t[98];
    t[T] = izleyen[iz];
    if (d === 10) { önceki = satır; satır = p; t[K] = 0; a = 0; ayraçlar[1] = 0; }
    t[A] = a;
    t[E] = ayraçlar[a + 1];
    t[Ü] = yazı[önceki + p - satır];
  }
}

export function sıkıştır(parçalar) {
  const çıkan = [];
  let dilim = 0x10000, başı = 0, yol = 0;
  const kaydır = () => { çıkan.push(başı >> 16); başı = (başı & 0xffff) << 8; dilim <<= 8; };
  const ilerle = (pay) => {
    başı += pay;
    if (başı >> 24) {                                   // elde var bir
      başı &= 0xffffff;
      let i = çıkan.length - 1;
      while (çıkan[i] === 255) çıkan[i--] = 0;
      çıkan[i]++;
    }
  };
  const karar = (olasılık) => {
    while (!(dilim >> 16)) kaydır();
    const pay = kesir(dilim, olasılık), bit = yol < 0 ? 1 : 0;
    yol <<= 1;
    if (bit) dilim = pay; else { dilim -= pay; ilerle(pay); }
    return bit;
  };
  for (const { bayt, kod } of parçalar) {
    // Her harfin yolu: yukarıdan aşağıya, verilecek kararlar
    const yollar = Int32Array.from({ length: 256 }, (_, h) => kod ? h << 23 : (0xE00 | h) << 20);
    if (!kod) { for (let i = 8; i < 56; i++) yollar[harfler[i]] = i << 26; yollar[32] = 0; }
    model(Uint8Array.from(bayt), kod ? 7 : 0, karar, (h) => { yol = yollar[h]; });
  }
  while (!(dilim >> 16)) kaydır();
  ilerle(255); kaydır(); kaydır();
  return Uint8Array.from(çıkan.slice(1));               // ilk bayt hep 0'dır
}

export function aç(akış, parçalar) {
  let dilim = 1, sayı = 0, yer = 0;
  const karar = (olasılık) => {
    while (!(dilim >> 16)) { dilim <<= 8; sayı = sayı << 8 | akış[yer++]; }
    const pay = kesir(dilim, olasılık);
    if (sayı < pay) { dilim = pay; return 1; }
    sayı -= pay; dilim -= pay;
    return 0;
  };
  return parçalar.map(({ boy, kod }) => {
    const yazı = new Uint8Array(boy);
    model(yazı, kod ? 7 : 0, karar);
    return yazı;
  });
}

export { model };
