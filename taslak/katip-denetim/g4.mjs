import { derle, Okur, dolap, yanyana, kare, kaynak } from './okur.mjs';
const d = derle();
const m = kaynak('ornekler/yilan');
{
  const o = new Okur(d, { saklanan: dolap({ yılanım: m.replace('yaz ', 'yazz ').replace('Can', 'Can') }) });
  o.değ(100, 66); o.bekle(3); const A = kare(o);
  o.bas('çalıştır'); o.bekle(5); const B = kare(o);
  o.uzun(...o.yeri(3, 8)); o.bekle(2);
  const [x, y] = o.yeri(...o.imleç); o.dokun(3, x, y + 12); o.bekle(2);
  for (let i = 1; i <= 20; i++) { o.dokun(4, x + i * 4, y + 12 + i * 4); o.bekle(); }
  o.dokun(5, x + 80, y + 92); o.bekle(3); const C = kare(o);
  o.dokun(3, 5 * 40 + 20, 498); o.bekle(3); const E = kare(o); o.dokun(5, 220, 498); o.bekle(2);
  yanyana('g4a', [B, C, E]);
}
{
  const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ yılanım: m }) });
  o.değ(100, 66); o.bekle(3); o.değ(...o.yeri(18, 6)); o.bekle(3); const A = kare(o);
  o.yaz('eğer a b'); o.bas('çalıştır'); o.bekle(8); const B = kare(o);
  o.denetim('z'); o.denetim('f'); const C = kare(o);
  yanyana('g4b', [A, B, C]);
}
