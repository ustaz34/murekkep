import * as B from './benzetim.mjs'; import { piramitKur, gozAdaylari, gozUydur } from './goz2.mjs';
const y = B.ornekYapraklar(); const tab = B.tabaka(y, {});
const g0 = tab.yerler[0];
const sen = [
  ['12MP iyi', { en: 4032, boy: 3024, olcek: 3.5, donus: 90 }, {}],
  ['12MP egik+bulanik', { en: 4032, boy: 3024, olcek: 3.3, donus: 80, egimX: 30 }, { bulanik: { gauss: 1.5 }, gurultu: { atis: 0.002, okuma: 0.01 } }],
  ['1080 yakin', { en: 1920, boy: 1440, olcek: 3.6, donus: 90, hedef: [193, 293] }, {}],
  ['1080 bulanik', { en: 1920, boy: 1440, olcek: 3.6, donus: 90, hedef: [193, 293], egimY: 25 }, { bulanik: { gauss: 2.5 }, isik: { seviye: 0.3, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.01, siddet: 0.6 }] } }],
  ['yakin 9px', { en: 4032, boy: 3024, olcek: 7, donus: 90, hedef: [193, 293], egimY: 35 }, { bulanik: { gauss: 2.5, disk: 4 }, isik: { seviye: 0.6 } }],
  ['dusuk kontrast', { en: 1920, boy: 1440, olcek: 3.3, donus: 84, hedef: [193, 293], egimY: 25 }, { bulanik: { gauss: 1.5 }, isik: { seviye: 0.3, parlama: { x: 0.5, y: 0.5, r: 3, g: 0.4 } } }],
];
for (const [ad, k, c] of sen) {
  const kam = B.kamera(tab, k), f = B.cek(tab, kam, c);
  for (const [eC, eK] of [[0.12, 0.08], [0.08, 0.05]]) {
    let t = performance.now(); const P = piramitKur(f.gri, f.en, f.boy); const t1 = performance.now(); const a = gozAdaylari(P, { esikC: eC, esikK: eK }); const t2 = performance.now();
    const uy = a.secilen.map((s) => gozUydur(P, s.x, s.y, s.u)); const t3 = performance.now();
    const iyi = uy.filter((s) => s && s.ic >= 50);
    const gercek = []; for (const Y of tab.yerler) for (const [gx, gy] of [[7, 7], [Y.S - 8, 7], [7, Y.T - 8], [Y.S - 8, Y.T - 8]]) { const [x, yy] = kam.izdusur(Y.x0 + gx + 0.5, Y.y0 + gy + 0.5); if (x > 60 && yy > 60 && x < f.en - 60 && yy < f.boy - 60) gercek.push([x - 0.5, yy - 0.5]); }
    const bul = gercek.map(([x, yy]) => { const i = a.secilen.findIndex((s) => Math.hypot(s.x - x, s.y - yy) < s.u * 1.5); if (i < 0) return '-'; const s = uy[i]; return `${i}:${a.secilen[i].puan.toFixed(2)}:` + (s ? `${s.ic}/${s.hata.toFixed(2)}/${Math.hypot(s.x - x, s.y - yy).toFixed(2)}px` : 'red'); });
    const yanlis = uy.map((s, i) => [s, i]).filter(([s]) => s && !gercek.some(([x, yy]) => Math.hypot(s.x - x, s.y - yy) < 10)).map(([s]) => s.ic).sort((p, q) => q - p).slice(0, 8);
    console.log(ad, eC, 'aday', (t2 - t1).toFixed(0), 'ham', a.ham, 'sec', a.secilen.length, 'uydur', (t3 - t2).toFixed(0), 'gercek', gercek.length, 'iyi', iyi.length, bul.join(' '), '| yanlis ic:', yanlis.join(','));
  }
}
