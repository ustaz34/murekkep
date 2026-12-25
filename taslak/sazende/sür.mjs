// Motorun üstünde küçük bir Kalem programı sürer: program "ver(t, n)" ile ses verir, biter.
import { readFileSync } from 'node:fs';
import { Makine, BÜTÇE, DURDU } from '/home/user/murekkep/js/makine.js';
import { Derleyici } from '/home/user/murekkep/js/derleyici.js';
const K = '/home/user/murekkep/kaynak/', oku = (y) => readFileSync(y, 'utf8');
export function sür(yol, program, çekirdek = ['cekirdek', 'sayilar', 'ses']) {
  const kaynak = çekirdek.map((a) => `#: ${a}\n${oku(K + a + '.kalem')}\n`).join('') + `#: saz\n${oku(yol)}\n#: sür\n${program}\n`;
  const d = new Derleyici(), giriş = d.derle(kaynak);
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
  const ses = [], günlük = []; let adres = 0;
  const m = new Makine({ günlük: (x) => { günlük.push(x); }, ses: (a, n) => { if (n > 0) ses.push(m.sözcük.slice(a, a + n)); return 0; } });
  m.bayt.set(d.bellek.subarray(0, m.bayt.length)); m.pc = giriş;
  let s; do { s = m.yürüt(1e7); if (s === 1) m.yanıtla(0); } while (s !== DURDU);
  const n = ses.reduce((a, p) => a + p.length, 0), x = new Int32Array(n); let i = 0; for (const p of ses) { x.set(p, i); i += p.length; }
  return { ses: x, günlük, m, d, sayaç: m.sayaç };
}
