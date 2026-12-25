import { derle, Okur, dolap, yanyana, altalta, kare, kes, kaynak } from './okur.mjs';
const d = derle();
{
  const o = new Okur(d, { saklanan: dolap({ p: 'yazz "Şöğüş"\nyaz "bir"\n' }) });
  o.değ(100, 66); o.bekle(3); o.bas('çalıştır'); o.bekle(5);
  const A = kes(o, 0, 0, 170, 60, 6);
  const m = Array.from({ length: 60 }, (_, i) => `yaz "şöğüşçÇŞĞ satır ${i}"      # açıklama ğüşÇ`).join('\n') + '\n';
  const u = new Okur(d, { saklanan: dolap({ p: m }) });
  u.değ(100, 66); u.bekle(3); for (let i = 0; i < 45; i++) u.bas('aşağı');
  const B = kes(u, 0, 0, 170, 60, 6), C = kes(u, 0, 440, 170, 60, 6);
  altalta('g6a', [A, B, C]);
  const k = [];
  u.dokun(3, 150, 300); u.bekle(2);
  for (let i = 1; i <= 12; i++) { u.dokun(4, 150, 300 - 8 - i); u.bekle(2); if (i % 4 === 0) k.push(kes(u, 0, 0, 170, 45, 5)); }
  u.dokun(5, 150, 280);
  altalta('g6b', k);
}
