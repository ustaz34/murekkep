import { derle, Okur, dolap, altalta, kes, KÂTİP } from './okur.mjs';
const bak = (d) => { const o = new Okur(d, { saklanan: dolap({ p: 'döngü i = 1 .. 41: yaz "{i}. şöğüş çöpçü jğpy"; kare()\ndöngü kare(): geç\n' }) }); o.değ(100, 66); o.bekle(3); o.bas('çalıştır'); o.bekle(80); return kes(o, 0, 0, 170, 60, 5); };
altalta('g7b', [bak(derle())]);
