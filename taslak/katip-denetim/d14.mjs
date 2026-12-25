import { derle, Okur, dolap, yanyana, kare } from './okur.mjs';
const d = derle();
Okur.prototype.bekle = function (n = 1) { for (let i = 0; i < n; i++) this.kareYürüt(3e7); };
const o = new Okur(d, { saklanan: dolap({ a: 'yaz 1\n', b: 'yaz 2\n', sonsuz: 'döngü: geç\n', z: 'yaz 3\n' }) });
o.değ(100, 66 + 48); console.log('açılan', o.açılan); o.tuş('çalıştır'); try { o.bekle(2); } catch {} o.dur(); o.bekle(3);
console.log(o.dipnot, o.açılan); const A = kare(o); o.değ(40, 10); o.bekle(5); const B = kare(o); console.log('açılan "' + o.açılan + '"');
o.bas('giriş'); o.bekle(3); console.log('girişle açılan', o.açılan);
yanyana('d14', [A, B]);
