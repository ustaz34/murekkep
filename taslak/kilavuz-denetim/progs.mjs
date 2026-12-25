// Kılavuzdaki her programı kitaptan dokunarak çalıştırır, ekranını çeker.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const kok = process.argv[2] ?? '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const d = O.sistemiDerle({ sessiz: true });
const metin = readFileSync(kok + '/kaynak/kilavuz.txt', 'utf8');
const bölümler = metin.split(/^= /m).slice(1);
// her sayfadaki çerçevelerin yeri: sol kenarı x=24'te üst üste çizgi: ekrandan bulunur
const b = new O.Başsız(d, { sesliGünlük: true });
b.senaryo('bekle 200; dokun 180 400; bekle 190; dokun 150 ' + (104 + 8 * 34 + 17) + '; bekle 200');
const bak = () => O.ekranBit(b.makine.bayt, b.adres);
let n = 0;
for (let s = 0; s < bölümler.length; s++) {
  if (s) b.senaryo('tuş sağ; bekle 190');
  const e = bak(), çer = [];
  for (let y = 100; y < 480; y++) { let k = 0; for (let x = 24; x < 336; x++) k += e[y * 360 + x]; if (k === 312) çer.push(y); }
  for (let i = 0; i + 1 < çer.length; i += 2) {
    const y = çer[i] + 14;
    n++;
    b.senaryo(`dokun 120 ${y}; bekle 1; çek g/p${n}a.png 1; bekle 60; çek g/p${n}b.png 1`);
    // çık
    b.senaryo('dokun 40 10; bekle 30');
    const g = bak(); let f = 0; for (let j = 0; j < g.length; j++) f += g[j] !== e[j];
    console.log(`sayfa ${s + 1} program ${n}: y=${çer[i]}..${çer[i + 1]} dönünce fark ${f}`);
    if (f) { b.senaryo(`çek g/p${n}hata.png 1; bekle 200`); }
  }
}
