import { oku, B, tabaka } from './korpus.mjs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const I = _ic; const T = B.tabaka([{ S: 341, T: 453, gozeler: new Uint8Array(341 * 453) }, { S: 341, T: 453, gozeler: new Uint8Array(341 * 453) }, { S: 341, T: 453, gozeler: new Uint8Array(341 * 453) }, { S: 341, T: 453, gozeler: new Uint8Array(341 * 453) }], { K: 1 });
const iyi = [], kotu = [];
for (const ad of process.argv.slice(2)) {
  const f = oku(ad), kam = B.kamera(T, f.k), P = I.piramitKur(f.gri, f.en, f.boy), g = I.gozleriBul(P, 1), ts = I.taslaklariBul(g).filter((t) => t.m * t.n === 192).slice(0, 6); let en = null;
  for (const t of ts) { const k = I.kafesKur(P, g, t); if (!k) continue;
    for (const Y of f.yerler) for (const b of [[0, 0, 0], [0, 1, 1], [1, 1, 0], [1, 0, 1]]) { if ((b[0] ? 16 : 12) !== k.m) continue; const l = []; for (let j = 0; j <= k.n; j++) for (let i = 0; i <= k.m; i++) { const q = j * (k.m + 1) + i; if (k.ayikla.durum[q] !== 1) continue; let [a, c] = [b[1] ? k.m - i : i, b[2] ? k.n - j : j]; if (b[0]) [a, c] = [c, a]; const [x, y] = kam.izdusur(Y.x0 + 2.5 + 28 * a, Y.y0 + 2.5 + 28 * c); l.push([Math.hypot(k.ayikla.x[q] + 0.5 - x, k.ayikla.y[q] + 0.5 - y) / f.k.olcek, k.ayikla.puan[q]]); } const n = l.filter((e) => e[0] < 0.4).length; if (!en || n > en.n) en = { n, l, t, k }; } }
  if (!en) { console.log(ad, 'yok'); continue; }
  for (const [e, p] of en.l) (e < 0.4 ? iyi : kotu).push(p); console.log(ad, 'dogru', en.n, 'yanlis', en.l.length - en.n, 'yanlis puanlar', en.l.filter((e) => e[0] >= 0.4).map((e) => e[1].toFixed(2)).join(' '), '| dogru en dusukler', en.l.filter((e) => e[0] < 0.4).map((e) => e[1]).sort((a, b) => a - b).slice(0, 8).map((v) => v.toFixed(2)).join(' '));
}
const d = (l) => { const s = l.slice().sort((a, b) => a - b); return [0.01, 0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map((q) => s[Math.floor(q * s.length)]?.toFixed(2)).join(' '); };
console.log('iyi', iyi.length, d(iyi)); console.log('kotu', kotu.length, d(kotu));
