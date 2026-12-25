import { readFileSync, writeFileSync } from 'node:fs';
import { Makine, EKRAN, BÜTÇE } from '/home/user/murekkep/js/makine.js';
import { ekranGri, png } from '/home/user/murekkep/araclar/ortak.mjs';
const [, , img, ön, ...kareler] = process.argv; const iste = new Set(kareler.map(Number)); const son = Math.max(...iste);
let adres = 0; const m = new Makine({ ekran: (a) => { adres = a; } }); m.aç(readFileSync(img)); let kare = 0; const sayaçlar = [];
while (kare <= son) { const d = m.yürüt(1e6); if (d === EKRAN) { if (iste.has(kare)) { const { gri, en, boy } = ekranGri(m.bayt, adres, 2); writeFileSync(`${ön}${String(kare).padStart(3, '0')}.png`, png(gri, en, boy)); } sayaçlar.push([kare, m.sayaç, adres.toString(16)]); m.yanıtla(kare++ * 16); } else if (d !== BÜTÇE) break; }
console.log(sayaçlar.filter(([k]) => iste.has(k)).map((x) => x.join(' ')).join('\n'));
