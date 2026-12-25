// Bütün sistem (özel kopya) içinde Kâtip
import { yanyana, kare, D } from './okur.mjs';
const A = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/agac/';
const { sistemiDerle, Başsız } = await import(A + 'araclar/ortak.mjs');
const d = sistemiDerle();
const b = new Başsız(d, { klavyeBoyu: 300 });
b.senaryo('bekle 200; tuş giriş; bekle 200');
const k = [kare(b)];
b.senaryo('dokun 100 120; bekle 6'); k.push(kare(b));
b.senaryo('bekle 60'); k.push(kare(b));
yanyana('tam1', k);
const g = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
console.log('Taban', g('Taban').toString(16), 'Boş', g('Boş').toString(16));
