// İki sürümün işlemci süresi, dönüşümlü: node ab.mjs [-h] ad...
import { oku } from './korpus.mjs'; import * as Y from '/home/user/murekkep/js/yaprak-oku.js'; import * as E from './eski/yaprak-oku.js';
let a = process.argv.slice(2); const sec = a.includes('-h') ? { hizli: true } : {}; a = a.filter((x) => x[0] !== '-');
const olc = (f) => { const t = process.cpuUsage(); f(); const u = process.cpuUsage(t); return (u.user + u.system) / 1000; };
for (const ad of a) { const f = oku(ad); const e = [], y = []; for (let i = 0; i < 9; i++) { const p = olc(() => E.yapraklariBul(f.gri, f.en, f.boy)), q = olc(() => Y.yapraklariBul(f.gri, f.en, f.boy, sec)); if (i > 2) { e.push(p); y.push(q); } } e.sort((p, q) => p - q); y.sort((p, q) => p - q); console.log(ad.padEnd(9), 'eski', e[0].toFixed(0), e[3].toFixed(0), ' yeni', y[0].toFixed(0), y[3].toFixed(0), ' oran', (y[0] / e[0]).toFixed(2)); }
