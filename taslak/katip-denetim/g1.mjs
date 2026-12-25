// Yakından bakış: imleç, damla, düğme etiketi, dipnot, saklanmadı damlası
import { derle, Okur, dolap, yanyana, kare, kes, altalta, kaynak } from './okur.mjs';
const d = derle();
const m = kaynak('sayilar');
const o = new Okur(d, { klavyeBoyu: 340, saklanan: dolap({ sayılarım: m, 'uzun adlı bir yazı': 'yaz 1\n', MMMMMMMMMMMMMMMMMM: 'yaz 2\n' }) });
const k = [];
o.değ(100, 66); o.bekle(3);
o.değ(...o.yeri(7, 9)); o.bekle(2); k.push(kare(o));
const p = [kes(o, 0, 0, 200, 60, 5)];
const [x, y] = o.yeri(7, 9); p.push(kes(o, 0, y - 24, 200, 60, 5));
o.yaz('x'); p.push(kes(o, 180, 0, 180, 40, 5));
o.dokun(3, 20 + 40 * 6, 340 - 13); o.bekle(3); k.push(kare(o)); p.push(kes(o, 160, 280, 200, 60, 5));
o.dokun(5, 20 + 40 * 6, 340 - 13); o.bekle(3);
o.bas('sil', 'çalıştır'); o.bekle(4); o.bas('giriş'); o.bekle(3);
o.yaz('yok(3)\n'); o.bas('çalıştır'); o.bekle(3); k.push(kare(o));
o.dokun(3, 20, 340 - 13); o.bekle(3); k.push(kare(o)); o.dokun(5, 200, 100); o.bekle(3);
yanyana('g1a', k); altalta('g1b', p);
