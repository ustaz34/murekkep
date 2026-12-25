// Tur tur hata ve öbek: [OKU=…] node iz.mjs dizin süzgeç [yaprak]
import { readFileSync } from 'node:fs'; import { izgara, yaprakla } from '/home/user/murekkep/js/yaprak-yaz.js'; import { gercekYapraklar } from './gercek.mjs';
const { yapraklariBul } = await import(process.env.OKU ?? '/home/user/murekkep/js/yaprak-oku.js');
const [diz, suzgec, yalniz] = process.argv.slice(2); const dokum = JSON.parse(readFileSync(`${diz}/dokum.json`));
let Yg = null, Yb = null; const gercek = (k) => k.uzunluk === 41119 ? (Yg ??= gercekYapraklar())[k.no] : (Yb ??= yaprakla(new Uint8Array(readFileSync('dt/a4b.veri')), { m: 15, n: 21, p: 56, eslik: 1 }))[k.no];
for (const f of dokum.fotograflar) { if (!f.dosya.includes(suzgec)) continue; const ad = f.dosya.replace(/\..*/, ''); const gri = new Uint8Array(readFileSync(`${diz}/gri/${ad}.y.bin`));
  const satir = new Map(); const izle = (k, s) => { if (!s?.bulgu || !['ilk', 'yineleme', 'coz'].includes(k) && !/^(kafes|geri)/.test(k)) return; const no = s.bulgu.kunye.no; if (yalniz != null && no !== +yalniz) return; const L = satir.get(no) ?? satir.set(no, []).get(no); if (k === 'coz') { L.push(`[${s.govde.cozulen}]`); return; }
    const Y = gercek(s.bulgu.kunye), { govdeYeri } = izgara(s.m, s.n); let h = 0, top = 0, bilgi = 0; const z = s.kestirim ? s.kestirim.L : s.z; const M = govdeYeri.length; for (let i = 0; i < M; i++) { const v = s.kestirim ? z[s.yer[i]] : z[i]; const b = Y.gozeler[govdeYeri[i]] ? 1 : -1; if (v * b <= 0) h++; bilgi += Math.log2(1 + Math.exp(-Math.max(-30, Math.min(30, v * b * (s.kestirim ? 1 : 1))))); }
    L.push(`${k} ${(100 * h / M).toFixed(2)}${s.kestirim ? `(H ${(bilgi / M).toFixed(3)} s2 ${s.kestirim.s2.toFixed(2)})` : ''}`); };
  const r = yapraklariBul(gri, f.en, f.boy, { izle }); console.log(ad); for (const [no, L] of satir) console.log('  ', no, L.join(' ')); }
