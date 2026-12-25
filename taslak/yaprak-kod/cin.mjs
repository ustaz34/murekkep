// "Cin" deneyi: komşular bilinseydi hata ne olurdu? node cin.mjs dizin süzgeç yaprak
import { readFileSync } from 'node:fs'; import { izgara, yaprakla } from '/home/user/murekkep/js/yaprak-yaz.js'; import { gercekYapraklar } from './gercek.mjs'; import { yapraklariBul, _ic as I } from '/home/user/murekkep/js/yaprak-oku.js';
const [diz, suzgec, yalniz] = process.argv.slice(2); const dokum = JSON.parse(readFileSync(`${diz}/dokum.json`)); const KP = 5, PAY = I.PAY;
let Yg = null, Yb = null; const gercek = (k) => k.uzunluk === 41119 ? (Yg ??= gercekYapraklar())[k.no] : (Yb ??= yaprakla(new Uint8Array(readFileSync('dt/a4b.veri')), { m: 15, n: 21, p: 56, eslik: 1 }))[k.no];
for (const f of dokum.fotograflar) { if (!f.dosya.includes(suzgec)) continue; const ad = f.dosya.replace(/\..*/, ''); const gri = new Uint8Array(readFileSync(`${diz}/gri/${ad}.y.bin`));
  const bak = (ad2, s) => { const k = s.kestirim, { S, T, N, W, PW } = k; const Y = gercek(s.bulgu.kunye), { govdeYeri } = izgara(s.m, s.n); const M = govdeYeri.length; const B = Int8Array.from({ length: M }, (_, i) => (Y.gozeler[govdeYeri[i]] ? 1 : -1)); const ber = (z) => { let h = 0; for (let i = 0; i < M; i++) if (z[s.yer[i]] * B[i] <= 0) h++; return (100 * h / M).toFixed(2); };
      const sakla = { P: k.P.slice(), L: k.L.slice(), u: k.u.slice(), m0: k.m0.slice(), m1: k.m1.slice(), bilinen: k.bilinen.slice(), s2: k.s2 };
      const out = [`${ad2}: L ${ber(k.L)}`];
      // 1) gerçek ±1 komşular, SIC
      for (let i = 0; i < M; i++) { const g = s.yer[i]; k.P[(Math.floor(g / S) + KP) * PW + (g % S) + KP] = B[i]; }
      const deg = k.degerlendir; k.degerlendir = () => {}; k.yinele(); out.push(`cin-SIC(±1) u ${ber(k.u)}`); k.degerlendir = deg;
      // düzeylerle
      const u0 = k.u.slice(); k.m0.fill(-1); k.m1.fill(1); k.bilinen.fill(0); k.degerlendir(); k.degerlendir(); out.push(`+duzey L ${ber(k.L)}`);
      // bilinen = gerçek ile düzeyler, sonra yinele
      for (let i = 0; i < M; i++) k.bilinen[s.yer[i]] = B[i]; k.degerlendir(); k.yinele(); const L2 = k.L.slice(); out.push(`cin-SIC(duzeyli P) L ${ber(L2)}`); k.yinele(); out.push(`2. ${ber(k.L)}`);
      // 2) LS + 12 gerçek komşu
      for (const kn of [0, 12]) { const KM = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, -2], [0, 2]].slice(0, kn); for (let i = 0; i < M; i++) { const g = s.yer[i]; k.P[(Math.floor(g / S) + KP) * PW + (g % S) + KP] = B[i]; }
        const e = new I.EnKucukKareler(62 + kn, 61); const kay = I.tapKaymasi(W); const adim = Math.floor(M / 12000) | 1; const satir = (g, o) => { const p = 2 * (Math.floor(g / S) + PAY) * W + 2 * (g % S + PAY), c = (Math.floor(g / S) + KP) * PW + (g % S) + KP; for (let t = 0; t < 61; t++) e.f[o + t] = k.A[p + kay[t]]; e.f[o + 61] = 1; for (let t = 0; t < kn; t++) e.f[o + 62 + t] = k.P[c + KM[t][1] * PW + KM[t][0]]; };
        for (let i = 3; i < M; i += adim) { satir(s.yer[i], e.dolu * e.K); e.bitir(B[i], 1); } const w = e.coz(); let h = 0; for (let i = 0; i < M; i++) { satir(s.yer[i], 0); let z = 0; for (let t = 0; t < w.length; t++) z += w[t] * e.f[t]; if (z * B[i] <= 0) h++; } out.push(`LS+${kn} ${(100 * h / M).toFixed(2)}`); }
      k.P.set(sakla.P); k.L.set(sakla.L); k.u.set(sakla.u); k.m0.set(sakla.m0); k.m1.set(sakla.m1); k.bilinen.set(sakla.bilinen); k.s2 = sakla.s2; console.log('  ', out.join(' | ')); };
  let n = 0; console.log(ad); yapraklariBul(gri, f.en, f.boy, { izle: (a, s) => { if (!s?.bulgu || (yalniz != null && s.bulgu.kunye.no !== +yalniz)) return; if (a === 'ilk') { console.log(' yaprak', s.bulgu.kunye.no); n = 0; bak('ilk', s); } if (a === 'yineleme') { n++; bak('y' + n, s); } } }); }
