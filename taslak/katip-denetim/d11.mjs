import { derle, Okur, dolap, yanyana, kare } from './okur.mjs';
const d = derle();
const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: 'yaz 1\n', q: 'yaz 2\n' }) });
const k = [kare(o)];
o.değ(100, 66); o.bekle(3); console.log(o.açılan);
o.değ(100, 280); o.bekle(3); k.push(kare(o));
o.değ(30, 10); o.bekle(10); k.push(kare(o));
yanyana('d11', k);
