import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const d = sistemiDerle({ ek: ['saz', 'sazende'].map((a) => join(KÖK, 'kaynak', a + '.kalem')), uygulama: 'sazende', sessiz: true });
const b = new Başsız(d, { günMs: 207000 }), W = b.makine.sözcük, G = (a) => W[d.derleyici.simgeler.get(a).değer];
const y = (k) => 416 - 24 * (k + 4);
b.senaryo('bekle 215'); const ilk = G('Şerit_ucu') >> 2;
b.senaryo(`bas 215 ${y(4)}; bekle 12; kaldır; bekle 8; bas 210 ${y(5)}; bekle 14; kaldır; bekle 6; bas 210 ${y(4)}; bekle 10; kaldır`);
for (let p = ilk - 8; p < G('Şerit_ucu') >> 2; p += 8) console.log([...W.subarray(p, p + 8)].map((x) => String(x).padStart(6)).join(' '));
