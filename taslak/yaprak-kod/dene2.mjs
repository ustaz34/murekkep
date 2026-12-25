// Künye bitleriyle denetimli süzgeç. node dene2.mjs süzgeç enAz enCok
import { yukle, adlar, I } from './dene.mjs'; const { TAP, TAPS, PAY } = I; const [suzgec = '.', enAz = 1, enCok = 14] = process.argv.slice(2);
const top = {};
for (const ad of adlar(suzgec, +enAz, +enCok)) { const d = yukle(ad); const S = 28 * d.m + 5, T = 28 * d.n + 5, N = S * T, W = 2 * (S + 2 * PAY); const { harita } = I.izgara(d.m, d.n); const kay = I.tapKaymasi(W); const yer = (g) => 2 * (((g / S) | 0) + PAY) * W + 2 * (g % S + PAY);
  const bilinmeyen = [], bilinen = []; for (let g = 0; g < N; g++) if (d.K[g]) { if (!d.B[g]) bilinen.push(g); } else if (d.B[g]) bilinmeyen.push(g);
  const ber = (w) => { const u = new Float32Array(N); I.suzHepsi(d.A, W, Float32Array.from(w), S, T, u); let h = 0; for (const g of bilinmeyen) if (u[g] * d.B[g] <= 0) h++; return 100 * h / bilinmeyen.length; };
  const sonuc = {}; let h0 = 0; for (const g of bilinmeyen) if (d.u[g] * d.B[g] <= 0) h0++; sonuc.simdiki = 100 * h0 / bilinmeyen.length;
  // C_A
  const e = new I.EnKucukKareler(62, 61); const adim = Math.floor(N / 9000) | 1; for (let g = 1; g < N; g += adim) { if (harita[g]) continue; const p = yer(g), o = e.dolu * 62; for (let t = 0; t < 61; t++) e.f[o + t] = d.A[p + kay[t]]; e.f[o + 61] = 1; e.bitir(0, 1); } e.bosalt(); const M0 = e.M.slice(), ag = e.agirlik;
  const cozC = (hedef, sirt = 3e-3) => { const M = M0.slice(); for (let i = 0; i < 62; i++) M[i * 63] += (i < 61 ? sirt : 1e-6) * ag; const h = new Float64Array(62); for (let i = 0; i < 62; i++) h[i] = hedef[i] * ag; I.choleskyCoz(M, h, 62); return h; };
  // cin: gerçek r
  { const r = new Float64Array(62); let c = 0; for (let i = 0; i < bilinmeyen.length; i += 9) { const g = bilinmeyen[i], p = yer(g); for (let t = 0; t < 61; t++) r[t] += d.B[g] * d.A[p + kay[t]]; r[61] += d.B[g]; c++; } sonuc.cin = ber(cozC(r.map((v) => v / c))); }
  // yalnız künye r
  { const r = new Float64Array(62); for (const g of bilinen) { const p = yer(g); for (let t = 0; t < 61; t++) r[t] += d.K[g] * d.A[p + kay[t]]; r[61] += d.K[g]; } sonuc.kunyeR = ber(cozC(r.map((v) => v / bilinen.length), 1e-2)); }
  // taban işlevleri: gauss × çokterimli
  const taban = (s, us) => us.map(([a, b]) => { const h = new Float64Array(62); TAP.forEach(([x, y], t) => { h[t] = Math.exp(-(x * x + y * y) / (2 * s * s)) * (x / s) ** a * (y / s) ** b; }); return h; });
  const yigin = (hs, sirt) => { const ws = hs.map((h) => cozC(h)); const K = ws.length + 1; const M = new Float64Array(K * K), h = new Float64Array(K); const z = new Float64Array(K); const olcu = ws.map((w) => { let s = 0; for (const g of bilinen) { const p = yer(g); let v = w[61]; for (let t = 0; t < 61; t++) v += w[t] * d.A[p + kay[t]]; s += v * v; } return Math.sqrt(s / bilinen.length); }); for (const g of bilinen) { const p = yer(g); for (let k = 0; k < K - 1; k++) { let v = ws[k][61]; for (let t = 0; t < 61; t++) v += ws[k][t] * d.A[p + kay[t]]; z[k] = v / olcu[k]; } z[K - 1] = 1; for (let i = 0; i < K; i++) { h[i] += z[i] * d.K[g]; for (let j = 0; j <= i; j++) M[i * K + j] += z[i] * z[j]; } } for (let i = 0; i < K; i++) M[i * K + i] += (i ? sirt : 1e-3) * bilinen.length; I.choleskyCoz(M, h, K); const w = new Float64Array(62); for (let k = 0; k < K - 1; k++) for (let t = 0; t < 62; t++) w[t] += h[k] * ws[k][t] / olcu[k]; w[61] += h[K - 1]; let art = 0; for (const g of bilinen) { const p = yer(g); let v = w[61]; for (let t = 0; t < 61; t++) v += w[t] * d.A[p + kay[t]]; art += (v - d.K[g]) ** 2; } return { w, art: art / bilinen.length }; };
  const us2 = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2]], us4 = [...us2, [4, 0], [2, 2], [0, 4], [3, 1], [1, 3]];
  for (const [isim, us] of [['2.der', us2], ['4.der', us4]]) { let en = null; for (const s of [1.2, 1.6, 2.0, 2.5]) { const y = yigin(taban(s, us), 0.01); if (!en || y.art < en.art) en = { ...y, s }; } sonuc[isim] = ber(en.w); sonuc[isim + 's'] = en.s; }
  { const y = yigin([...taban(1.2, us2), ...taban(2.0, us2)], 0.02); sonuc['iki s'] = ber(y.w); }
  console.log(ad.padEnd(16), Object.entries(sonuc).map(([a, b]) => `${a} ${b.toFixed(2)}`).join('  ')); for (const [a, b] of Object.entries(sonuc)) { (top[a] ??= [0, 0])[0] += b; top[a][1]++; } }
console.log('ORTALAMA', Object.entries(top).map(([a, [b, n]]) => `${a} ${(b / n).toFixed(2)}`).join('  '));
