import * as B from './benzetim.mjs';
const y = B.ornekYapraklar(); const tab = B.tabaka(y, {});
const sen = {
  a: [{ en: 1920, boy: 1440, olcek: 3.6, donus: 90, hedef: [193, 293], egimY: 25 }, { bulanik: { gauss: 2.5 }, isik: { seviye: 0.3, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.01, siddet: 0.6 }] } }],
  b: [{ en: 1920, boy: 1440, olcek: 3.3, donus: 84, hedef: [193, 293], egimY: 25 }, { bulanik: { gauss: 1.5 }, isik: { seviye: 0.3, parlama: { x: 0.5, y: 0.5, r: 3, g: 0.4 } } }],
};
for (const [ad, [k, c]] of Object.entries(sen)) { const kam = B.kamera(tab, k), f = B.cek(tab, kam, c); const q = B.kucult(f, 2); B.png(`g_${ad}.png`, q.en, q.boy, q.gri); const [cx, cy] = kam.izdusur(tab.yerler[0].x0 + 7.5, tab.yerler[0].y0 + 7.5); console.log(cx, cy); const z = B.kirp(f, Math.max(0, Math.round(cx) - 80), Math.max(0, Math.round(cy) - 60), 160, 120, 5); B.png(`g_${ad}_goz.png`, z.en, z.boy, z.gri); }
