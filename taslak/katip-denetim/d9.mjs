import { derle, Okur, dolap, yanyana, kare, kaynak } from './okur.mjs';
const d = derle();
const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: 'yaz 1\n' }) });
const k = [];
o.sürü(200, 480, 200, 60);                       // aşağı kaydır
k.push(kare(o));
o.değ(100, 300); o.bekle(3); console.log('açılan:', o.açılan);
o.değ(100, 200); o.bekle(3);                      // metne dokun
o.değ(30, 10); o.bekle(10);                       // başlıktan çık
console.log('başlığa dokunup çıkınca açık olan:', JSON.stringify(o.açılan)); k.push(kare(o));
yanyana('d9', k);
