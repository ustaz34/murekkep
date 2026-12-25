import { derle, Okur, dolap, kaynak } from './okur.mjs';
const d = derle();
const m = '# uzun bir program\n'.repeat(80) + 'döngü kare(): geç\n';
const o = new Okur(d, { klavyeBoyu: 512, saklanan: dolap({ p: m }) });
o.değ(100, 66); o.bekle(3);
o.değ(100, 420); o.bekle(3); console.log('önce  Kaydı', o.değer('Kaydı'), 'imleç', o.imleç);
o.çubuk(0); o.bekle(5);
o.değ(30, 10); o.bekle(10); console.log('sonra Kaydı', o.değer('Kaydı'), 'imleç', o.imleç, o.açılan);
