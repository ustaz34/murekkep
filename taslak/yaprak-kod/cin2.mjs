// Parametreler gerçek bitlerden ölçülseydi: node cin2.mjs süzgeç
import { yukle, olc, adlar, I } from './dene.mjs'; import { Gibbs } from './gibbs.mjs'; const KP = 5;
const [suzgec = '.', enAz = 1, enCok = 9] = process.argv.slice(2); const top = {};
class C extends Gibbs { // parametreleri gerçek bitlerle ölç, sonra o parametreleri kullan
  izOlc() { if (!this.kilit) super.izOlc(); }
  artikSuzgeci() { if (this.kilit) { this.sonMu = this.kMu; return this.kW; } return super.artikSuzgeci(); }
  duzeyler(p) { if (!this.kilitD) super.duzeyler(p); }
}
for (const ad of adlar(suzgec, +enAz, +enCok)) { const d = yukle(ad); console.log(ad, d.ber.toFixed(2));
  for (const [isim, duzey, kP, kD] of [['olagan', 1, 0, 0], ['gercek h,C', 1, 1, 0], ['gercek h,C,duzey', 1, 1, 1], ['gercek h,C duzeysiz', 0, 1, 0]]) { const k = new C(d.A, d.m, d.n, { duzey }); k.bilinen.set(d.K); k.u.set(d.u); k.baslat();
    if (kP) { // gerçek bitleri bilinen say, birkaç tur parametre oturt
      const sak = k.bilinen.slice(); for (let g = 0; g < k.N; g++) if (d.B[g]) k.bilinen[g] = d.B[g]; for (let t = 0; t < 3; t++) k.tur(); k.izOlc(); k.artikCikar(); k.kW = k.artikSuzgeci(); k.kMu = k.sonMu; k.kilit = true; if (kD) k.kilitD = true; k.bilinen.set(sak); if (!kD) k.u.set(d.u); if (!kD) k.baslat(); else { for (let g = 0; g < k.N; g++) if (!k.harita[g] && !k.bilinen[g]) { const o = d.u[g] > 0; k.P[(((g / k.S) | 0) + KP) * k.PW + (g % k.S) + KP] = o ? k.m1[g] : k.m0[g]; } } }
    const s = []; for (let t = 0; t < 5; t++) { k.tur(); s.push(olc(k, d.B)); } console.log('  ', isim.padEnd(20), s.map(([b, h]) => `${b.toFixed(2)}/${h.toFixed(3)}`).join('  '), 'mu', k.sonMu.toFixed(2)); const q = (top[isim] ??= []); s.forEach((x, i) => { (q[i] ??= [0, 0, 0]); q[i][0] += x[0]; q[i][1] += x[1]; q[i][2]++; }); } }
console.log('ORTALAMA'); for (const [i, q] of Object.entries(top)) console.log('  ', i.padEnd(20), q.map(([a, b, n]) => `${(a / n).toFixed(2)}/${(b / n).toFixed(3)}`).join('  '));
