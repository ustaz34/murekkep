import { oku } from './korpus.mjs'; import { yapraklariBul, _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const f = oku(process.argv[2]); console.log('gorunen', f.gorunen, f.nolar, f.en, f.boy);
const r = yapraklariBul(f.gri, f.en, f.boy, { izle: (a, s) => { if (a === 'ilk') console.log('ilk', s.bulgu.kunye, s.bulgu.bakisim, 'kor', s.bulgu.kor, s.kafes.bulunan, s.kafes.toplam, 'kose', s.kafes.koseler?.map?.((k) => k.puan?.toFixed(2))); if (a === 'taslaklar') console.log('taslak', s.slice(0, 6).map((t) => `${t.m}x${t.n} ${t.puan.toFixed(2)}`)); } });
for (const y of r) console.log(y.kunye?.no, y.m, y.n, y.cozulen, y.koseler.map((k) => `${k.x.toFixed(0)},${k.y.toFixed(0)}`).join(' '), y.istatistik);
