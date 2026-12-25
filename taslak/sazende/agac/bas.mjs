// Bütün sistemde: Sazende'yi aç, bir taksim dinle, sayfasını dolaba koy, Matbaa'da bas; kâğıdı resim olarak yaz.
import { writeFileSync } from 'node:fs';
import { sistemiDerle, Başsız, png } from './araclar/ortak.mjs';
const C = '/tmp/claude-0/s/919849602988/scratchpad/sazende/cek/';
const d = sistemiDerle(); const b = new Başsız(d, { sesliGünlük: true, kareMs: 40 });
const W = b.makine.sözcük, G = (ad) => W[d.derleyici.simgeler.get(ad).değer];
const boş0 = () => G('Boş').toString(16);
b.bölümeGit(3); b.senaryo('bekle 25'); b.çek(C + 'm1.png', 2);
let n = 0; while (G('Taksim') && n < 3000) { b.kareYürüt(); n++; } console.log('taksim', (n * .04).toFixed(0), 'sn');
b.senaryo('bekle 110'); b.çek(C + 'm2.png', 2);
b.senaryo('dokun 120 493; bekle 3; dokun 40 10; bekle 60'); b.çek(C + 'm3.png', 2);
console.log('çıkınca Çalan', G('Çalan'), 'Boş', boş0());
for (let k = 3; k < 7; k++) b.senaryo('tuş aşağı'); b.senaryo('tuş giriş; bekle 40'); b.çek(C + 'm4.png', 2);
// "bas" düğmesi: listedeki ilk dosya
const y = +process.argv[2] || 0;
if (y) { b.senaryo(`dokun 240 ${y}`); let t = 0; while (!b.kâğıtlar.length && t < 4000) { b.kareYürüt(); t++; } console.log('basıldı', t, 'kare', b.kâğıtlar.length); b.senaryo('bekle 10'); b.çek(C + 'm5.png', 2);
  const k = b.kâğıtlar[0], s = 6, en = Math.ceil(k.en / s), boy = Math.ceil(k.boy / s), g = new Uint8Array(en * boy).fill(255);
  console.log('kâğıt', k.en, k.boy, 'damla', k.damlalar.length);
  for (const [x, y, ç] of k.damlalar) { const r = ç / 2 / s; for (let j = Math.floor(y / s - r); j <= y / s + r; j++) for (let i = Math.floor(x / s - r); i <= x / s + r; i++) if (i >= 0 && j >= 0 && i < en && j < boy && (i + .5 - x / s) ** 2 + (j + .5 - y / s) ** 2 <= r * r + .3) g[j * en + i] = 0; }
  writeFileSync(C + 'kagit.png', png(g, en, boy)); }
