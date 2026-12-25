// node karsi.mjs eski.kalem yeni.kalem [saniye] [makamlar] : iki sürümün sesi aynı mı?
import { motor, karşılaştır } from './motor.mjs';
const [e, y, sn = '10', ms = '0123456789'] = process.argv.slice(2);
const A = motor(e), B = motor(y);
let ka = 0, kb = 0, n = 0;
for (const c of ms) { const m = +c, ç = m & 1, t = 3 + m;
  const a = A.ses(m, t, ç, +sn), b = B.ses(m, t, ç, +sn);
  ka += A.örnekBaşına; kb += B.örnekBaşına; n++;
  console.log(m, ç, JSON.stringify(karşılaştır(a, b)));
}
console.log(`örnek başına komut: ${(ka / n).toFixed(0)} → ${(kb / n).toFixed(0)}; kurulum ${A.kurulum} → ${B.kurulum}`);
