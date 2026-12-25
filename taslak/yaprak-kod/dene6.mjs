// Damla boyu (resim) tam bilinseydi? node dene6.mjs süzgeç enAz enCok
import { yukle, olc, adlar, I } from './dene.mjs'; import { koyulukHaritasi, cap } from './boy.mjs'; const { PAY, TAPS } = I; const KP = 5;
const [suzgec = 'olagan_03|zor_03', enAz = 1, enCok = 10] = process.argv.slice(2); const top = {};
const ALAN = Float32Array.from({ length: 256 }, (_, q) => Math.min(1.1, cap(q) ** 2 * Math.PI / 4));
class G1 extends I.Kestirim { // düzeyler: gerçek bitler ve gerçek boylarla, 9x9 pencerede
  degerlendir() { super.degerlendir(); if (!this.gercek) return; const { S, T, N, PW, bilinen, u, L, m0, m1, P, var: V, harita, gercek: B, alan } = this; const r = 4;
    // düzgelenmiş alana bağlanım: m1 = yerel ortalama(u | mürekkep, benzer boy)
    let t = 0, c = 0; for (let y = 0, g = 0; y < T; y++) for (let x = 0; x < S; x++, g++) { if (!V[g]) continue; let a1 = 0, n1 = 0, a0 = 0, n0 = 0; for (let j = Math.max(0, y - r); j <= Math.min(T - 1, y + r); j++) for (let i = Math.max(0, x - r), q = j * S + i; i <= Math.min(S - 1, x + r); i++, q++) { if (q === g || !V[q] || !B[q]) continue; if (Math.abs(alan[q] - alan[g]) > 0.12) continue; if (B[q] > 0) { a1 += u[q]; n1++; } else { a0 += u[q]; n0++; } } if (n1 > 1) m1[g] = (a1 + 0.5 * m1[g]) / (n1 + 0.5); if (n0 > 1) m0[g] = (a0 + 0.5 * m0[g]) / (n0 + 0.5); if (m1[g] - m0[g] < 0.2) { const o = (m0[g] + m1[g]) / 2; m0[g] = o - 0.1; m1[g] = o + 0.1; }
      const d0 = u[g] - m0[g], d1 = u[g] - m1[g]; t += Math.min(d0 * d0, d1 * d1); c++; }
    this.s2 = Math.max(0.02, t / c); for (let y = 0, g = 0; y < T; y++) for (let x = 0, q = (y + KP) * PW + KP; x < S; x++, g++, q++) { if (harita[g] || !V[g]) continue; const d = m1[g] - m0[g]; const l = 0.5 * d * (2 * u[g] - m0[g] - m1[g]) / this.s2; L[g] = l; const k = bilinen[g]; const o = k ? (k + 1) / 2 : 1 / (1 + Math.exp(-0.9 * l)); P[q] = m0[g] + d * o; } }
}
for (const ad of adlar(suzgec, +enAz, +enCok)) { const d = yukle(ad); if (d.m * d.n !== 315) continue; const kk = koyulukHaritasi(d); const alan = Float32Array.from(kk, (q) => ALAN[q]); const kay = I.tapKaymasi(2 * (28 * d.m + 5 + 6)); console.log(ad, d.ber.toFixed(2)); const S = 28 * d.m + 5;
  // künyeyle ayarlanmış başlangıç süzgeci
  const yer = [], bit = []; for (let g = 0; g < d.K.length; g++) if (d.K[g] && !d.B[g]) { yer.push(2 * (((g / S) | 0) + PAY) * 2 * (S + 2 * PAY) + 2 * (g % S + PAY)); bit.push(d.K[g]); }
  const { harita } = I.izgara(d.m, d.n); const w = I.kararlaEgit(d.A, 2 * (S + 2 * PAY), I.suzgecSec(d.A, 2 * (S + 2 * PAY), I.ornekYerler(harita, S, 2500))[0].w, I.ornekYerler(harita, S, 6000), 2, TAPS, { yer, bit });
  for (const [isim, C, gen] of [['simdiki', I.Kestirim, 0], ['resim+bit cini', G1, 1]]) { const k = new C(d.A, d.m, d.n); k.bilinen.set(d.K); if (gen) { k.gercek = d.B; k.alan = alan; } k.dogrusal(w); const s = [olc(k, d.B)]; for (let t = 0; t < 6; t++) { k.yinele(); s.push(olc(k, d.B)); } console.log('  ', isim.padEnd(16), s.map(([b, h]) => `${b.toFixed(2)}/${h.toFixed(3)}`).join('  ')); const q = (top[isim] ??= []); s.forEach((x, i) => { (q[i] ??= [0, 0, 0]); q[i][0] += x[0]; q[i][1] += x[1]; q[i][2]++; }); } }
console.log('ORTALAMA'); for (const [i, q] of Object.entries(top)) console.log('  ', i.padEnd(16), q.map(([a, b, n]) => `${(a / n).toFixed(2)}/${(b / n).toFixed(3)}`).join('  '));
