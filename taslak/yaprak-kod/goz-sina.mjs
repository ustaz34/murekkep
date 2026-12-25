import * as B from './benzetim.mjs'; import { piramitKur, gozAdaylari } from './goz.mjs';
const y = B.ornekYapraklar(); const tab = B.tabaka(y, {});
const sen = [
  ['12MP iyi', { en: 4032, boy: 3024, olcek: 3.5, donus: 90 }, {}],
  ['12MP egik+bulanik', { en: 4032, boy: 3024, olcek: 3.3, donus: 80, egimX: 30 }, { bulanik: { gauss: 1.5 }, gurultu: { atis: 0.002, okuma: 0.01 } }],
  ['1080 yakin', { en: 1920, boy: 1080, olcek: 3.6, donus: 90, hedef: [193, 293] }, {}],
  ['1080 bulanik', { en: 1920, boy: 1080, olcek: 3.6, donus: 60, hedef: [193, 293], egimY: 25 }, { bulanik: { gauss: 2 }, isik: { seviye: 0.3, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.01, siddet: 0.6 }] } }],
];
for (const [ad, k, c] of sen) {
  const kam = B.kamera(tab, k), f = B.cek(tab, kam, c);
  let t = performance.now(); const P = piramitKur(f.gri, f.en, f.boy); const t1 = performance.now(); const a = gozAdaylari(P); const t2 = performance.now();
  const gercek = []; for (const Y of tab.yerler) for (const [gx, gy] of [[7, 7], [Y.S - 8, 7], [7, Y.T - 8], [Y.S - 8, Y.T - 8]]) { const [x, yy] = kam.izdusur(Y.x0 + gx + 0.5, Y.y0 + gy + 0.5); if (x > 30 && yy > 30 && x < f.en - 30 && yy < f.boy - 30) gercek.push([x - 0.5, yy - 0.5]); }
  const bul = gercek.map(([x, yy]) => { const i = a.secilen.findIndex((s) => Math.hypot(s.x - x, s.y - yy) < s.u * 1.2); return i < 0 ? '-' : `${i}:${a.secilen[i].puan.toFixed(2)}`; });
  console.log(ad, 'piramit', (t1 - t).toFixed(0), 'aday', (t2 - t1).toFixed(0), 'ham', a.ham, 'secilen', a.secilen.length, 'gercek', gercek.length, bul.join(' '), '| 20. puan', a.secilen[20]?.puan.toFixed(2), a.secilen[60]?.puan.toFixed(2));
}
