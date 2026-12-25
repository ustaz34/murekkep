// Kalem taslağının (model3.kalem) JavaScript karşılığı: deney sürümü
const KARMA = 0x2F0B4C47;
export const AYAR = { UZMAN: 12, HIZ: 150, AĞIRLIK: 0x1C0002, METNE: '', KODA: '', SİMGELER: '' };
const kesir = (x, y) => Math.floor(x * y / 65536) | 0;
let K, L, S0, S1, T, TB, R;
function kur() {
  const n = AYAR.UZMAN * 2048;
  K = new Int32Array(65536); L = new Int32Array(4097); S0 = new Uint8Array(256); S1 = new Uint8Array(256); T = new Int32Array(0x60000 * 2); TB = new Uint8Array(T.buffer); R = new Int32Array(n);
  let u = 0;
  for (let x = 0; x < n; x++) { let a = u >> 8; K[32768 + x] = a; K[32768 - x] = -a; a >>= 4; if (!L[2048 + a]) { const z = x * AYAR.HIZ; L[2048 + a] = z; L[2048 - a] = -z; } u += 0x400000 - (kesir(u, u) >> 8) >> 10; }
  for (let s = 0; s < 256; s++) { const m = s & 15, k = s >> 4; S0[s] = (k + (k < 15)) * 16 + (m + 1 >> 1); S1[s] = (k + 1 >> 1) * 16 + m + (m < 15); }
}
export function modelle(B, p, son, ham, bitAl, boşBayt = 27) {
  if (!K) kur();
  const N = AYAR.UZMAN, KOVA = 0x60000; T.fill(0); R.fill(AYAR.AĞIRLIK);
  const kod = Uint8Array.from(ham ? AYAR.KODA : AYAR.METNE, (c) => c.charCodeAt(0)), simge = AYAR.SİMGELER;
  // listeler: her uzmanın özellikleri; uzmanlar sondan başa (zincir sırası)
  const liste = [[]]; for (const k of kod) if (k <= 32) liste.push([]); else liste[liste.length - 1].push(k); liste.length = N;
  const t = new Int32Array(256), h = new Int32Array(N), a = new Int32Array(N), g_ = new Int32Array(N);
  let satır = p, önceki = p, eş = -1, h5 = 0, iz = 0; const E = new Int32Array(65536).fill(-1), İ = new Int32Array(1 << 17);
  while (p < son) {
    const kay = ham ? p & 3 : 0;
    if (ham) t[68] = kay + t[96 + kay] * 8;
    for (let c = 0; c < N; c++) { let z = (N - 1 - c) * 8192 + 0xC0000 - kay * 4; for (const o of liste[c]) z = Math.imul(z + t[o + kay], KARMA); h[c] = z ^ z >>> 15; }
    let d = ham, r = (d & 2) + 1;
    while (r) {
      const x = Math.imul(d, KARMA); let w2 = t[75];
      for (let c = 0; c < N; c++) { const z = h[c] + x | 0; let q = (z >>> 8) % KOVA * 2; w2 += 4;
        if ((T[q] ^ z) & 255) { const o = q ^ 2; if ((T[o] ^ z) & 255) { const j = TB[q * 4 + 1], i = TB[o * 4 + 1]; if ((i & 15) + (i >> 4) < (j & 15) + (j >> 4)) q = o; T[q] = z & 255; T[q + 1] = 0; w2 -= 4; } else q = o; }
        a[c] = q * 4; }
      const w3 = (t[68] & 511) + 496, w1 = ((d & 15) * 8 + (t[68] & 7)) * 8 + 1008; let g = 1;
      while (g < 8) { const w = w1 + g; let top = 0;
        for (let c = 0, b = 0; c < N; c++, b += 2048) { const y = L[2048 + (R[b + TB[a[c] + g]] >> 20)]; g_[c] = y; top = top + kesir(y, R[b + w] + R[b + w2] + R[b + w3] | 0) | 0; }
        const q = K[32768 + (top >> 16)], bit = bitAl(q + 0x7fff); const y = (bit << 16) - 0x7fff, e = y - q;
        if (kesir(e, e)) { const hd = y << 6, S = bit ? S1 : S0;
          for (let c = 0, b = 0; c < N; c++, b += 2048) { const x = kesir(g_[c], e); R[b + w] += x; R[b + w2] += x; R[b + w3] += x; const s = TB[a[c] + g]; TB[a[c] + g] = S[s]; const v = R[b + s], z = v & 1023; R[b + s] = v + (((hd - (v >> 10)) / z | 0) << 10) + (z < 1023); } }
        g = g * 2 + bit; }
      d = d * 8 + g - 8; r--; if (d < 8) r = -10924 >> d * 2 & 3;
    }
    let s = 7; if (d < 56) { s = d >> 3; d = simge[d]; }
    B[p] = d;
    t.copyWithin(98, 97, 117); t[97] = d; t[68] = t[68] << 3 | s; p++;
    if (ham) continue;
    t[66]++; if (s) t[66] = 0;
    if (s < 3) { t[83] = 0; if (s) t[221] = t[221] << 8 | d; } else { if (!t[83]) { t[86] = t[85]; t[85] = 0; t[221] <<= 8; } t[83] = Math.imul(t[83] + (d | 32), KARMA); }
    t[85] = Math.imul(t[85] + d, KARMA); t[86] = Math.imul(t[86] + d, KARMA); t[69] = t[68] << 14;
    if (d === 34) t[75] ^= 2; if (d === 35) t[75] |= 1;
    if (d === 40 || d === 91) { t[76]++; t[77] = t[83]; } if (d === 41 || d === 93) { t[76]--; t[77] = 0; }
    İ[iz] = İ[iz] << 8 | d; iz = d << 8 | t[98]; t[84] = İ[iz];
    h5 = Math.imul(h5 + d, KARMA << 6); if ((eş < 0 ? boşBayt : B[eş]) === (d & 255)) eş++; else eş = E[h5 >>> 16]; E[h5 >>> 16] = p; t[71] = eş < 0 ? boşBayt : B[eş];
    if (d === 10) { önceki = satır; satır = p; t[75] = 256; t[76] = 0; t[77] = 0; } t[220] = B[önceki + p - satır];
  }
}
