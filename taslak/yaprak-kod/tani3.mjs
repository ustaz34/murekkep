// İkinci tur neden kötüleşiyor? node tani3.mjs süzgeç
import { yukle, adlar, baslat, Boylu, olc } from './boylu.mjs'; import { koyulukHaritasi, cap } from './boy.mjs'; import { _ic as I } from '/home/user/murekkep/js/yaprak-oku.js'; const KP = 5;
for (const ad of adlar(process.argv[2])) { const d = yukle(ad); const w = baslat(d); console.log(ad); const kk = koyulukHaritasi(d); const alan = Float32Array.from(kk, (q) => Math.min(1.05, cap(q) ** 2 * Math.PI / 4));
  const kur = (sec) => { const k = new Boylu(d.resim, d.m, d.n, sec); k.bilinen.set(d.K); k.dogrusal(w); k.yinele(); return k; };
  const yaz = (isim, k) => { const o = [olc(k, d.B)]; k.yinele(); o.push(olc(k, d.B)); console.log('  ', isim.padEnd(34), o.map(([a, b]) => `${a.toFixed(2)}/${b.toFixed(3)}`).join('  ')); };
  const B = (g) => d.B[g] || d.K[g]; const yerP = (k, g) => (((g / k.S) | 0) + KP) * k.PW + (g % k.S) + KP;
  yaz('olagan', kur({}));
  { const k = kur({}); for (let g = 0; g < k.N; g++) if (!k.harita[g] && B(g)) k.P[yerP(k, g)] = B(g) > 0 ? k.m1[g] : k.m0[g]; yaz('P: gercek bit, kendi duzeyi', k); }
  { const k = kur({}); for (let g = 0; g < k.N; g++) if (!k.harita[g] && B(g)) k.P[yerP(k, g)] = B(g) > 0 ? k.m0[g] + k.F[g] * alan[g] * 0.95 : k.m0[g]; yaz('P: gercek bit, gercek alan', k); }
  { const k = kur({}); for (let g = 0; g < k.N; g++) if (!k.harita[g] && k.var[g] && !k.bilinen[g]) { const p = 1 / (1 + Math.exp(-0.5 * k.L[g])); k.P[yerP(k, g)] = k.m0[g] + (k.m1[g] - k.m0[g]) * p; } yaz('P: yumusak (0,5 L)', k); }
  { const k = kur({}); const e = k.kagitDuzeyi.bind(k); k.kagitDuzeyi = () => {}; yaz('m0 sabit', k); }
  { const k = kur({}); const sg = k.sg.slice(); const eski = k.degerlendir.bind(k); k.degerlendir = () => { k.sg.set(sg); eski(); }; yaz('sg (kanit) ayni', k); }
  { const k = kur({}); const izOlc = k.izOlc.bind(k); const iz0 = k.iz.slice(); k.izOlc = () => { izOlc(); k.iz.set(iz0); }; yaz('iz ilk turdaki', k); }
  { const k = kur({}); for (let j = 0; j < k.BOY.length; j++) k.onsel[j] = 1 / k.BOY.length; yaz('onsel duz', k); }
}
