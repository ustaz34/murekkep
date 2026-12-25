import * as B from './benzetim.mjs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const { piramitKur, gozleriBul, taslaklariBul } = _ic;
const y = B.ornekYapraklar(); const tab = B.tabaka(y, {});
const merkez = [193, 293];
const sen = [
  ['tek egik35', { en: 4032, boy: 3024, olcek: 7, donus: 90, hedef: merkez, egimY: 35 }, { bulanik: { gauss: 2.0 } }],
  ['tek ters', { en: 1600, boy: 2000, olcek: 3.8, donus: 178, hedef: merkez, egimX: 20, egimY: -15 }, { bulanik: { gauss: 1.2 }, isik: { seviye: 0.4, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.02, siddet: 0.5 }] } }],
  ['12MP egik', { en: 4032, boy: 3024, olcek: 3.3, donus: 80, egimX: 25 }, { bulanik: { gauss: 1.0 }, gurultu: { atis: 0.002, okuma: 0.01 } }],
];
let no = 0;
for (const [ad, k, c] of sen) {
  const kam = B.kamera(tab, k), f = B.cek(tab, kam, c); const P = piramitKur(f.gri, f.en, f.boy); const g = gozleriBul(P, 1);
  console.log('==', ad);
  const ger = []; tab.yerler.forEach((Y, yi) => [[7, 7], [Y.S - 8, 7], [7, Y.T - 8], [Y.S - 8, Y.T - 8]].forEach(([gx, gy], c) => { const [x, yy] = kam.izdusur(Y.x0 + gx + 0.5, Y.y0 + gy + 0.5); ger.push({ ad: `Y${yi}k${c}`, x: x - 0.5, y: yy - 0.5 }); }));
  g.forEach((e, i) => { const r = ger.find((q) => Math.hypot(q.x - e.x, q.y - e.y) < 10); e.ad = r ? r.ad : '?'; const px = Math.sqrt(e.J[0] * e.J[3] - e.J[1] ** 2); console.log(i, e.ad, e.x.toFixed(0), e.y.toFixed(0), 'kenar', e.kenar, 'px/goze', px.toFixed(2), 'J', e.J.map((v) => v.toFixed(2)).join(' ')); });
  console.log('gorunen gercekler', ger.filter((q) => q.x > 0 && q.y > 0 && q.x < f.en && q.y < f.boy).map((q) => `${q.ad}(${q.x | 0},${q.y | 0})`).join(' '));
  for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) { if (g[i].ad === '?' || g[j].ad === '?' || g[i].ad[1] !== g[j].ad[1]) continue; const d = [g[j].x - g[i].x, g[j].y - g[i].y]; const L1 = Math.hypot(g[i].K[0] * d[0] + g[i].K[1] * d[1], g[i].K[2] * d[0] + g[i].K[3] * d[1]), L2 = Math.hypot(g[j].K[0] * d[0] + g[j].K[1] * d[1], g[j].K[2] * d[0] + g[j].K[3] * d[1]); console.log('  ', g[i].ad, g[j].ad, L1.toFixed(0), L2.toFixed(0), Math.sqrt(L1 * L2).toFixed(0)); }
  const q = B.kucult(f, f.en > 2500 ? 4 : 2); B.png(`t_${no++}.png`, q.en, q.boy, q.gri);
}
