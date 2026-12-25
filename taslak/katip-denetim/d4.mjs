import { derle, Okur, dolap, altalta, kes, kaynak } from './okur.mjs';
const d = derle();
const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ selam: 'yaz "merhaba"\nyaz 3 + 4 * Sayı\niş kare_çiz(x)\n    kutu(x, 200, 30, 30)\n' }) });
let k = [];
o.değ(100, 66); o.bekle(2);
k.push(kes(o, 0, 484, 180, 28)); k.push(kes(o, 180, 484, 180, 28));
o.değ(60, 41); o.yaz('ab'); k.push(kes(o, 180, 0, 180, 28)); k.push(kes(o, 0, 0, 180, 80));
o.değ(63, 41); k.push(kes(o, 0, 0, 180, 80));
altalta('d4', k);
