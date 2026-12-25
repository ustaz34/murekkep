// Yumuşak girişim giderme denemesi. node sic.mjs dizin süzgeç
import { readFileSync } from 'node:fs'; import { yapraklariBul, _ic as I } from '/home/user/murekkep/js/yaprak-oku.js'; import { yaprakla, izgara } from '/home/user/murekkep/js/yaprak-yaz.js'; import { gercekYapraklar } from './gercek.mjs';
const [diz, suzgec = '', tekrar = 8] = process.argv.slice(2); const dokum = JSON.parse(readFileSync(`${diz}/dokum.json`)); const TAP = I.TAP, TAPS = I.TAPS;
let Yg = null; const gercek = (s) => { const k = s.bulgu.kunye; if (k.uzunluk === 41119) { Yg ??= gercekYapraklar(); return Yg[k.no]; } return (gercek.b ??= yaprakla(new Uint8Array(readFileSync('dt/a4b.veri')), { m: 15, n: 21, p: 56, eslik: 1 }))[k.no]; };
export function sicKur(s) { // sayfa -> yerel çalışma
  const { A, W, S2, T2, yer, komsu, z } = s; const H = 2 * (T2 + 2 * I.PAY); const PW = s.PW; return { A, W, H, S2, T2, yer, komsu, PW };
}
export function sicTur(s, E, { ornek = 7000, adimC = 0 } = {}) { // E: göze başına beklenen bit (P ızgarası: PW × (T2+4)), s.P'nin yerine geçer
  const { A, W, S2, T2, yer, PW } = s; const PAY = I.PAY;
  // h: faz başına bağlanım. d = (dx,dy) yarım göze; göze c = (p-d)/2
  const fazlar = [0, 1, 2, 3].map((f) => TAP.map((t, i) => [t, i]).filter(([[x, y]]) => ((x & 1) | ((y & 1) << 1)) === f));
  const h = new Float64Array(TAPS); const sabit = [0, 0, 0, 0]; const sigma = [0, 0, 0, 0];
  const top = (S2 - 8) * (T2 - 8); const adim = Math.max(1, Math.floor(top / ornek)) | 1;
  fazlar.forEach((L, f) => { const K = L.length + 1; const e = new I.EnKucukKareler(K, K - 1); const fx = f & 1, fy = f >> 1;
    // örnek p = 2c + (fx,fy); katkı veren göze: c + ((fx,fy) - d)/2
    const kay = L.map(([[x, y]]) => ((fy - y) / 2) * PW + (fx - x) / 2);
    for (let q = (f * 3) % adim; q < top; q += adim) { const x = 4 + (q % (S2 - 8)), y = 4 + Math.floor(q / (S2 - 8)); const c = (y + 2) * PW + x + 2; const o = e.dolu * K; for (let i = 0; i < L.length; i++) e.f[o + i] = E[c + kay[i]]; e.f[o + K - 1] = 1; e.bitir(A[(2 * (y + PAY) + fy) * W + 2 * (x + PAY) + fx], 1); }
    const w = e.coz(1e-4); L.forEach(([, i], j) => { h[i] = w[j]; }); sabit[f] = w[K - 1]; });
  // artık: e = y - H·E  (sayfanın kenarından 1 göze dışarıya kadar)
  const R = new Float32Array(A.length);
  fazlar.forEach((L, f) => { const fx = f & 1, fy = f >> 1; const kay = L.map(([[x, y]]) => ((fy - y) / 2) * PW + (fx - x) / 2); const hh = L.map(([, i]) => h[i]); const nK = L.length;
    for (let y = -2; y < T2 + 2; y++) { if (2 * (y + PAY) + fy < 0) continue; for (let x = -2; x < S2 + 2; x++) { const p = (2 * (y + PAY) + fy) * W + 2 * (x + PAY) + fx; const c = (y + 2) * PW + x + 2; let t = sabit[f]; for (let i = 0; i < nK; i++) { const g = c + kay[i]; t += hh[i] * (g >= 0 && g < E.length ? E[g] : -1); } R[p] = A[p] - t; } } });
  // artığın 61×61 ortak değişintisi, gözelerin çevresinde
  const kayT = TAP.map(([x, y]) => y * W + x); const M = new Float64Array(TAPS * TAPS); const N = 4000; const ad = Math.max(1, Math.floor(yer.length / N)) | 1; let n = 0; const v = new Float64Array(TAPS);
  for (let i = 2 % ad; i < yer.length; i += ad) { for (let t = 0; t < TAPS; t++) v[t] = R[yer[i] + kayT[t]]; for (let a = 0, q = 0; a < TAPS; a++, q += TAPS) { const u = v[a]; for (let b = 0; b <= a; b++) M[q + b] += u * v[b]; } n++; }
  let iz = 0; for (let a = 0; a < TAPS; a++) iz += M[a * TAPS + a]; for (let q = 0; q < M.length; q++) M[q] /= n; iz /= n * TAPS; for (let a = 0; a < TAPS; a++) M[a * (TAPS + 1)] += 0.02 * iz + 1e-6;
  // w = C^-1 h0 ; h0[t] = h(TAP[t]) (göze ortasından t kadar uzaktaki örneğe kendi katkısı)
  const w = Float64Array.from(h); I.choleskyCoz(M, w, TAPS); let mu = 0; for (let t = 0; t < TAPS; t++) mu += w[t] * h[t];
  return { h, R, w, mu, iz };
}
const main = () => { for (const f of dokum.fotograflar) { if (!f.dosya.includes(suzgec)) continue; const ad = f.dosya.replace(/\..*/, ''); let gri; try { gri = new Uint8Array(readFileSync(`${diz}/gri/${ad}.y.bin`)); } catch { continue; }
  yapraklariBul(gri, f.en, f.boy, { izle: (k, s) => { if (k !== 'ilk') return; const Y = gercek(s); const { govdeYeri } = izgara(s.m, s.n); const M = s.z.length; const bit = Int8Array.from({ length: M }, (_, i) => (Y.gozeler[govdeYeri[i]] ? 1 : -1)); const ber = (z) => { let h = 0; for (let i = 0; i < M; i++) if (z[i] * bit[i] <= 0) h++; return (100 * h) / M; }; const b0 = ber(s.z); const kahin = 100 * (f.kahin.find((q) => q.no === s.bulgu.kunye.no)?.denk.bit_hatasi ?? NaN); if (b0 < 0.8) return;
    if (!s.P) s.komsulukKur(); const E = s.P; const z = new Float32Array(M); const satir = []; // başlangıç: z ölçeklemesi künye bitleriyle
    const zk = new Float32Array(512); I.suz(s.A, s.W, s.w, s.kunyeYer.yer, zk); let m1 = 0, m2 = 0; for (let i = 0; i < 512; i++) { const q = zk[i] * s.kunyeBit[i]; m1 += q; m2 += q * q; } m1 /= 512; m2 = m2 / 512 - m1 * m1; let olcek = (2 * m1) / m2; for (let i = 0; i < M; i++) E[s.komsu[i]] = Math.tanh((s.z[i] * olcek) / 2);
    const t0 = process.cpuUsage(); for (let t = 0; t < +tekrar; t++) { const r = sicTur(s, E); // z = w·e + mu·E
      I.suz(r.R, s.W, Float32Array.from([...r.w, 0]), s.yer, z); let q1 = 0, q2 = 0; for (let i = 0; i < M; i++) { z[i] += r.mu * E[s.komsu[i]]; } I.suz(r.R, s.W, Float32Array.from([...r.w, 0]), s.kunyeYer.yer, zk); // künyede bit bilindiği için E yerine kendi kestirimi: w·e + mu·b
      satir.push(ber(z).toFixed(2)); for (let i = 0; i < M; i++) E[s.komsu[i]] = Math.tanh(z[i] * 0.9); } const t1 = process.cpuUsage(t0);
    console.log(`${ad} ${s.bulgu.kunye.no} kahin ${kahin.toFixed(1)} | dogrusal ${b0.toFixed(2)} | SIC ${satir.join(' ')} | tur basi ${((t1.user + t1.system) / 1000 / tekrar).toFixed(0)} ms`); s.P = null; } }); } };
if (process.argv[1].endsWith("sic.mjs")) main();
