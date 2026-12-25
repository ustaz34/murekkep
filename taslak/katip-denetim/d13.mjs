import { derle, Okur, dolap, yanyana, kare, kaynak } from './okur.mjs';
const d = derle();
let k = [];
let o = new Okur(d, { saklanan: dolap({ p: 'a = 1\neğer a\nyaz a\n', s: 'yaz 1\n' }) });
o.değ(100, 66); o.bekle(3); o.bas('çalıştır'); k.push(kare(o)); console.log(o.dipnot);
o.bas('çık'); o.bekle(2); o.sürü(200, 480, 200, 60); o.sürü(200, 480, 200, 60);
o.değ(100, 300); o.bekle(3); console.log(o.açılan); o.bas('çalıştır'); o.bekle(3); k.push(kare(o)); console.log(o.dipnot);
// dolu dolap
const çok = {}; for (let i = 0; i < 200; i++) çok['yazı ' + i] = 'yaz ' + i + '\n';
o = new Okur(d, { saklanan: dolap(çok) });
o.komutlar = []; o.senaryo('bas 200 400; sürükle 200 100 6; kaldır; bekle 40'); console.log('dolu dolapta kaydırma: en çok', Math.max(...o.komutlar)); k.push(kare(o));
yanyana('d13', k);
