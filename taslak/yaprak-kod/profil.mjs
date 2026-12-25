import { oku } from './korpus.mjs'; import { yapraklariBul, _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const I = _ic; const ad = process.argv[2] || 'dort1'; const f = oku(ad);
for (let t = 0; t < 4; t++) {
  const a = performance.now(); const P = I.piramitKur(f.gri, f.en, f.boy); const b = performance.now(); const ad1 = I.gozAdaylari(P, 1); const c = performance.now(); const g = I.gozleriBul(P, 1); const d = performance.now(); const ts = I.taslaklariBul(g); const e = performance.now();
  const r = yapraklariBul(f.gri, f.en, f.boy); const h = performance.now();
  console.log(`piramit ${(b - a).toFixed(0)} aday ${(c - b).toFixed(0)} (${ad1.length}) uydurma ${(d - c - (c - b)).toFixed(0)} (${g.length}) taslak ${(e - d).toFixed(0)} (${ts.length}) TOPLAM ${(h - e).toFixed(0)} coz ${r.map((x) => x.cozulen).join(' ')}`);
}
