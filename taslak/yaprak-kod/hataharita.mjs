import { oku, yapraklar, B } from './korpus.mjs'; import { yapraklariBul } from '/home/user/murekkep/js/yaprak-oku.js'; import { izgara } from '/home/user/murekkep/js/yaprak-yaz.js';
const [ad, asama = 'egit1'] = process.argv.slice(2); const f = oku(ad); let bitti = false;
yapraklariBul(f.gri, f.en, f.boy, { izle: (adim, s) => {
  if (adim !== asama || bitti || !s.z) return; bitti = true; const Y = yapraklar[s.bulgu.kunye.no], g = izgara(s.m, s.n); const o = new Uint8Array(s.S2 * s.T2 * 4).fill(235); const E = 2, W = s.S2 * 2; let h = 0;
  for (let i = 0; i < s.z.length; i++) { const d = Y.gozeler[g.govdeYeri[i]] === 1 ? 1 : -1; const hata = s.z[i] * d <= 0; h += hata; const c = s.goze[i], x = c % s.S2, y = Math.floor(c / s.S2); const v = hata ? 0 : 200 + Math.max(0, Math.min(55, 55 * Math.min(1, Math.abs(s.z[i])))); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) o[(y * 2 + b) * W + x * 2 + a] = v; }
  B.png(`h_${ad}.png`, W, s.T2 * 2, o); console.log(ad, 'BER', (100 * h / s.z.length).toFixed(2), 'boy', s.S2, s.T2, 'pul', s.kafes.bulunan);
} });
const q = B.kucult(f, f.en > 2500 ? 4 : 2); B.png(`f_${ad}.png`, q.en, q.boy, q.gri);
