// Bir Kalem parçasını derleyip boyunu ve dökümünü verir: node olcu.mjs dosya.kalem [-d]
import { Derleyici, dök } from '/home/user/murekkep/js/derleyici.js';
import { readFileSync } from 'node:fs';
const m = process.argv.filter((a) => a.endsWith('.kalem')).map((y) => `#: ${y}\n` + readFileSync(y, 'utf8')).join('');
const d = new Derleyici({ kod: 0x20, veri: 0x40000, genel: 0x4000 }); const g = d.derle(m);
if (d.Hata) { console.log(d.Hata); process.exit(1); }
const kod = d.Kod - 8, veri = d.Veri - 0x40000;
console.log('kod', kod, 'komut =', kod * 4, 'bayt, veri', veri, 'toplam', kod * 4 + veri);
if (process.argv.includes('-d')) console.log(dök(d.sözcük, 8, d.Kod));
for (const [ad, a, b] of d.işler) console.log(ad, b - a + 1);
