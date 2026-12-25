// node uzun.mjs motor.kalem [tohum] : on makam, iki çalgı; bütün taksim: süre, tepe, güç, kırpılan
import { motor } from './motor.mjs';
const [yol, t = '3', çalgılar = '01', ms = '0123456789'] = process.argv.slice(2);
const A = motor(yol);
for (const ç of çalgılar) for (const c of ms) {
  const s = A.ses(+c, +t, +ç, 130); let e = 0, g = 0, dc = 0, k = 0, dik = 0;
  for (let i = 0; i < s.length; i++) { const a = Math.abs(s[i]); if (a > e) e = a; g += s[i] * s[i]; dc += s[i]; if (a > 16384) k++; if (i && Math.abs(s[i] - s[i - 1]) > dik) dik = Math.abs(s[i] - s[i - 1]); }
  console.log(ç === '1' ? 'ud    ' : 'tanbur', c, 'süre', (s.length / 22050).toFixed(1), 'tepe', e, 'RMS', (10 * Math.log10(g / s.length / 32768 ** 2)).toFixed(1), 'DC', (dc / s.length).toFixed(1), 'kırpılan ‰', (k / s.length * 1000).toFixed(2), 'en dik', dik, 'komut/örnek', A.örnekBaşına.toFixed(0), 'kurulum', A.kurulum);
}
