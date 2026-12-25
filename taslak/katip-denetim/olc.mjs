import { derle, Okur, dolap, kaynak } from './okur.mjs';
const d = derle();
const enÇok = (o, f) => { const a = o.komutlar.length; f(); const k = o.komutlar.slice(a); return [Math.max(...k), Math.round(k.reduce((x, y) => x + y, 0) / k.length)]; };
const uzunMetin = (n) => { let m = ''; while (m.length < n) m += kaynak('derleyici'); return m.slice(0, n).replace(/[^\n]*$/, ''); };
const satır = (ad, v) => console.log(ad.padEnd(46), v.map((x) => x.toLocaleString('tr')).join('  ort. '));
{
  const o = new Okur(d);
  satır('dizin, boşta', enÇok(o, () => o.bekle(60)));
  satır('dizin, oklarla', enÇok(o, () => { for (let i = 0; i < 40; i++) o.bas('aşağı'); }));
  satır('dizin, sürüklerken', enÇok(o, () => o.sürü(150, 450, 150, 60)));
}
for (const [ad, m] of [['4 KB', uzunMetin(4000)], ['30 KB', uzunMetin(30000)], ['60 KB', uzunMetin(61440)]]) {
  const o = new Okur(d, { saklanan: dolap({ p: m }) });
  satır(ad + ' açmak', enÇok(o, () => o.değ(100, 66)));
  o.bekle(60);
  satır(ad + ' boşta', enÇok(o, () => o.bekle(100)));
  satır(ad + ' başta yazmak', enÇok(o, () => o.yaz('merhaba dünya ')));
  o.denetim('z'); o.bekle(120);
  o.sürü(150, 480, 150, 40); o.sürü(150, 480, 150, 40); o.bekle(60);
  satır(ad + ' sürüklerken', enÇok(o, () => o.sürü(150, 480, 150, 40)));
  o.bekle(120);
  o.değ(150, 200); o.bekle(3);
  satır(ad + ' ortada yazmak', enÇok(o, () => o.yaz('merhaba dünya ')));
  satır(ad + ' ok tuşu', enÇok(o, () => { for (let i = 0; i < 20; i++) o.bas('aşağı'); }));
  satır(ad + ' geri almak', enÇok(o, () => o.denetim('z')));
  o.bekle(150);
}
{
  const o = new Okur(d, { saklanan: dolap({ p: 'yaz "merhaba"\n' }) });
  o.değ(100, 66); o.bekle(5);
  satır('küçük programı çalıştırmak', enÇok(o, () => { o.bas('çalıştır'); o.bekle(3); }));
  o.bas('giriş'); o.bekle(5);
  const y = new Okur(d, { saklanan: dolap({ p: 'yaz "merhaba\n' }) });
  y.değ(100, 66); y.bekle(5);
  satır('yanlışı bulmak', enÇok(y, () => { y.bas('çalıştır'); y.bekle(3); }));
}
