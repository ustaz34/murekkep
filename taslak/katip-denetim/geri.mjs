import { derle, Okur, dolap, kaynak } from './okur.mjs';
const d = derle();
for (const n of [3000, 12000, 28000]) {
  const o = new Okur(d, { saklanan: dolap({ p: '' }) });
  o.değ(100, 66); o.bekle(3);
  const m = kaynak('derleyici').slice(0, n);
  [...m].forEach((h, i) => { o.tuş(h === '\n' ? 10 : h); o.tuş(h === '\n' ? 10 : h, 2); if (i % 60 === 59) o.bekle(2); });
  o.bekle(3);
  const tam = o.metin === m;
  let a = o.komutlar.length; o.denetim('z');
  const g = Math.max(...o.komutlar.slice(a)), boş = o.metin === '';
  a = o.komutlar.length; o.denetim('y');
  const y = Math.max(...o.komutlar.slice(a));
  console.log(n, 'yapıştı', tam, '| geri al', (g / 1e6).toFixed(1), 'M komut, tek adımda:', boş, '| yinele', (y / 1e6).toFixed(1), 'M,', o.metin === m, `| 60 MIPS'te ${(g / 60e3).toFixed(0)} ms`);
}
