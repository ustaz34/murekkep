import { derle, Okur, dolap, yanyana, kare, kaynak, readFileSync } from './okur.mjs';
const d = derle();
let k = [];
// 1. düz yazı dosyası
let o = new Okur(d, { saklanan: dolap({ 'önsözüm': readFileSync('/home/user/murekkep/kaynak/onsoz.txt', 'utf8'), 'WWWWWWWWWWWWWWWWWWWWWWW': 'yaz 1\n', 'çok uzun adlı bir yazım': 'yaz 2\n', p: 'döngü i = 0 .. 100: yaz "{i}. satır"\nyaz "Toplam: 5050"\n' }) });
k.push(kare(o));
o.değ(100, 66); o.bekle(2); k.push(kare(o));
o.bas('çık'); o.bekle(2);
o.değ(100, 90); o.bekle(2); k.push(kare(o)); 
yanyana('d5', k); k = [];
o.bas('çık'); o.bekle(2);
o.değ(100, 114); o.yaz('a'); k.push(kare(o));
o.bas('çık'); o.bekle(2);
o.değ(100, 138); o.bekle(2); console.log(o.açılan); o.bas('çalıştır'); o.bekle(5); k.push(kare(o));
yanyana('d5b', k);
