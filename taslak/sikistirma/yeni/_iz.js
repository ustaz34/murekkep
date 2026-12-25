// Sıkıştırma (deneme sürümü)
import { bayta } from '/home/user/murekkep/js/harfler.js';

export const AYAR = {
  metne: 'KJUOS TBO abcJB bK1J OS 1JV KIB K6JL KJPBO aKJPB K aIWOS',
  koda: '` _d `a `cgkpq `_ab `^dcba `d_ihg `^dc `_ `d ^c ^`_f',
  harfler: '        =<),.\n;:[#>*-+"(öüieıuoarnpşğdmkçtsglzyb32106584',
  hız: 150, ağırlık: 0x1C0002,
};
const UZMAN = 12, KAYIT = 4096, KOVA = 0x60000, KARMA = 0x2F0B4C47, UÇ = UZMAN * KAYIT;
const kesir = (x, y) => Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536) | 0;
const kod = (h) => h.charCodeAt(0);
const [A, B, D, I, J, K, L, O, P, S, T, U, V, W, BİR, ALTI] = [...'aBDIJKLOPSTUVW16'].map(kod);

const eğri = new Int32Array(2 * UÇ), ters = new Int32Array(4096), geçiş = [new Uint8Array(256), new Uint8Array(256)];
for (let x = 0, u = 0; x < UÇ; x++) {
  let a = u >> 8;
  eğri[UÇ + x] = a; eğri[UÇ - x] = -a; a >>= 4;
  if (!ters[2048 + a]) { ters[2048 + a] = x * AYAR.hız; ters[2047 - a] = -x * AYAR.hız; }
  u += 0x400000 - (kesir(u, u) >> 8) >> 10;
}
for (let x = 0; x < 256; x++) {
  const a = x & 15, j = x >> 4;
  geçiş[0][x] = (j + (j < 15)) * 16 + (a + 1 >> 1); geçiş[1][x] = (j + 1 >> 1) * 16 + a + (a < 15);
}

export function model(M, p, son, ham, karar, harfBaşı = () => {}) {
  const tablo = new Int32Array(KOVA * 2), kovalar = new Uint8Array(tablo.buffer), izleyen = new Uint8Array(65536);
  const uzman = new Int32Array(UÇ).fill(AYAR.ağırlık), t = new Int32Array(512), harfler = bayta(AYAR.harfler);
  const listeler = (ham ? AYAR.koda : AYAR.metne).split(' ').map((b) => [...bayta(b)]);
  const özet = new Int32Array(UZMAN), yer = new Int32Array(UZMAN), sözü = new Int32Array(UZMAN);
  t[K] = 256;
  let satır = p, önceki = p - 1, iz = 0;
  while (p < son) {
    harfBaşı(p);
    const kay = ham ? p & 3 : 0;
    if (ham) t[D] = kay + t[96 + kay] * 8;
    listeler.forEach((liste, i) => {
      let h = 0xC0000 + (UZMAN - 1 - i) * KAYIT * 4 - kay * 4;
      for (const b of liste) h = Math.imul(h + t[b + kay], KARMA);
      özet[i] = h ^ h >>> 15;
    });
    let d = ham, r = (d & 2) + 1;
    while (r) {
      const w3 = ((t[D] & 511) * 2 | d > 0) + 1024;
      let w2 = t[K];
      for (let i = 0; i < UZMAN; i++) {
        const h = özet[i] + Math.imul(d, KARMA);
        let a = (h >>> 8) % KOVA * 2;
        w2 += 4;
        if ((tablo[a] ^ h) & 255) {
          const z = a ^ 2;
          if ((tablo[z] ^ h) & 255) {
            const y = kovalar[z * 4 + 1], x = kovalar[a * 4 + 1];
            if ((y & 15) + (y >> 4) < (x & 15) + (x >> 4)) a = z;
            tablo[a] = h & 255; tablo[a + 1] = 0; w2 -= 4;
          } else a = z;
        }
        yer[i] = a * 4;
      }
      let g = 1;
      while (g < 8) {
        const w = ((d & 15) * 8 + (t[D] & 7)) * 8 + 2048 + g;
        let x = 0;
        for (let i = 0, c = 0; i < UZMAN; i++, c += KAYIT) {
          const a = sözü[i] = ters[(uzman[c + kovalar[yer[i] + g]] >> 20) + 2048];
          x = x + kesir(a, uzman[c + w] + uzman[c + w2] + uzman[c + w3] | 0) | 0;
        }
        globalThis.say = (globalThis.say ?? 0) + 1; if (say < 6) { console.log(say, 'd', d, 'x', x, 'w', w, w2, w3, 'girdi', sözü[11], sözü[10], 'ağırlık', uzman[11*KAYIT + w], uzman[11*KAYIT + w2], uzman[11*KAYIT + w3], 'kova', yer[11].toString(16), [...kovalar.subarray(yer[11], yer[11]+8)].join(' '), özet[11] >>> 0); }
        let a = eğri[UÇ + (x >> 16)], h = -0x8000;
        const bit = karar(a - h);
        h += bit << 16;
        a = h - a;
        if (kesir(a, a)) {
          h <<= 6;
          for (let i = 0, c = 0; i < UZMAN; i++, c += KAYIT) {
            const x = kesir(sözü[i], a);
            uzman[c + w] += x; uzman[c + w2] += x; uzman[c + w3] += x;
            const z = yer[i] + g, j = kovalar[z], y = uzman[c + j], n = y & 1023;
            kovalar[z] = geçiş[bit][j];
            uzman[c + j] = y + (((h - (y >> 10)) / n | 0) << 10) + (n < 1023);
          }
        }
        g = g * 2 + bit;
      }
      d = d * 8 + g - 8;
      r--;
      if (d < 8) r = -10924 >> d * 2 & 3;
    }
    let s = 7;
    if (d < 56) { s = d >> 3; d = harfler[d]; }
    d = M[p++] = d & 255;
    t.copyWithin(A + 1, A, A + 20);
    t[A] = d; t[D] = t[D] << 3 | s;
    if (ham) continue;
    t[B]++;
    if (s) t[B] = 0;
    if (s < 3) { t[S] = 0; if (s) t[I] = t[I] << 8 | d; } else {
      if (!t[S]) { t[V] = t[U]; t[U] = 0; t[I] <<= 8; }
      t[S] = Math.imul(t[S] + (d | 32), KARMA);
    }
    t[U] = Math.imul(t[U] + d, KARMA); t[V] = Math.imul(t[V] + d, KARMA);
    t[BİR] = s; t[ALTI] = t[D] << 14; t[J] = t[I] << 24; t[L] = t[I] << 16; t[O] = d >> 4;
    if (d === 34) t[K] ^= 2;
    if (d === 35) t[K] |= 1;
    if (d === 40 || d === 91) t[P]++;
    if (d === 41 || d === 93) t[P]--;
    if (iz) izleyen[iz] = d;
    iz = d << 8 | t[A + 1];
    t[T] = izleyen[iz];
    if (d === 10) { önceki = satır; satır = p; t[K] = 256; t[P] = 0; }
    t[W] = M[önceki + p - satır];
  }
}

export function sıkıştır(parçalar) {
  const ham = [], harfler = bayta(AYAR.harfler), yolu = new Map();
  harfler.forEach((h, i) => { if (i > 7) yolu.set(h, [i, 6]); }); yolu.set(32, [0, 3]);
  let dilim = 1, alt = 0, yol = 0, kalan = 0;
  const ver = () => { ham.push(alt >>> 16 & 255); alt = (alt & 0xffff) << 8; };
  const karar = (olasılık) => {
    while (!(dilim >> 16)) { dilim <<= 8; ver(); }
    const x = kesir(dilim, olasılık), bit = yol >> --kalan & 1;
    if (bit) dilim = x;
    else {
      alt += x; dilim -= x;
      if (alt >> 24) { alt &= 0xffffff; let i = ham.length; while (++ham[--i] === 256) ham[i] = 0; }
    }
    return bit;
  };
  for (const { bayt, kod } of parçalar) {
    const M = Uint8Array.from(bayt);
    model(M, 0, M.length, kod ? 7 : 0, karar, (p) => { [yol, kalan] = kod ? [M[p], 9] : yolu.get(M[p]) ?? [7 << 9 | M[p], 12]; });
  }
  // Son sayı: [alt, alt + dilim) içinde, sonundaki baytlar atılabilsin diye en yuvarlak olanı
  for (let n = 24; n >= 0; n -= 8) {
    const y = Math.ceil(alt / 2 ** n) * 2 ** n;
    if (y + 2 ** n <= alt + dilim) { alt = y; break; }
  }
  if (alt >> 24) { alt &= 0xffffff; let i = ham.length; while (++ham[--i] === 256) ham[i] = 0; }
  ver(); ver(); ver();
  while (ham.length > 3 && !ham.at(-1)) ham.pop();
  return Uint8Array.from(ham.slice(3));
}

export function aç(akış, parçalar) {
  let dilim = 1, sayı = 0, yer = 0;
  const karar = (olasılık) => {
    while (!(dilim >> 16)) { dilim <<= 8; sayı = sayı << 8 | akış[yer++]; }
    const x = kesir(dilim, olasılık), bit = sayı < x ? 1 : 0;
    if (bit) dilim = x; else { sayı -= x; dilim -= x; }
    return bit;
  };
  return parçalar.map(({ boy, kod }) => { const M = new Uint8Array(boy); model(M, 0, boy, kod ? 7 : 0, karar); return M; });
}
