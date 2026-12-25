import { derle, Okur, dolap, yanyana, kare, kaynak } from './okur.mjs';
const d = derle();
const m = kaynak('ornekler/yilan');
{
  const o = new Okur(d, { saklanan: dolap({ yılanım: m.replace('p[1] == y: dön 1', 'p[1] == y: dönn 1').replace(/$/, '') + kaynak('ornekler/saat') }) });
  o.değ(100, 66); o.bekle(3);
  o.bas('çalıştır'); o.bekle(5); const B = kare(o);
  o.uzun(...o.yeri(3, 8)); o.bekle(2);
  const [x, y] = o.yeri(...o.imleç); o.dokun(3, x, y + 12); o.bekle(2);
  for (let i = 1; i <= 20; i++) { o.dokun(4, x + i * 4, y + 12 + i * 4); o.bekle(); }
  o.dokun(5, x + 80, y + 92); o.bekle(3); const C = kare(o);
  o.dokun(3, 5 * 40 + 20, 498); o.bekle(3); const E = kare(o); o.dokun(5, 220, 498); o.bekle(2);
  yanyana('g5a', [B, C, E]);
}
{
  const k = [];
  for (const boy of [287, 263, 311]) {
    const o = new Okur(d, { klavyeBoyu: boy, saklanan: dolap({ yılanım: m }) });
    o.değ(100, 66); o.bekle(3); o.değ(...o.yeri(18, 6)); o.bekle(3);
    for (let i = 0; i < 9; i++) o.bas('aşağı');
    if (boy === 311) { o.değer('Kaydı'); for (let i = 0; i < 200; i++) o.bas('aşağı'); }
    if (boy === 263) { o.yaz('eğer a b'); o.bas('çalıştır'); o.bekle(8); }
    console.log(boy, 'Kaydı', o.değer('Kaydı'), o.değer('Kaydı') % 12);
    k.push(kare(o));
  }
  yanyana('g5b', k);
}
{
  const o = new Okur(d, { saklanan: dolap({ yılanım: m }) });
  o.değ(100, 66); o.bekle(3);
  for (let i = 0; i < 6; i++) o.sürü(150, 480, 150, 40);
  o.bekle(100); console.log('sonda', o.değer('Kaydı') % 12, o.değer('Satır_sayısı')); const A = kare(o);
  o.değ(150, 470); o.bekle(3); const B = kare(o);
  yanyana('g5c', [A, B]);
}
