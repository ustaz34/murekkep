// Derlemleri kurar: bugunku gercek parcalar ve ~200 KB'lik benzetim
import { tohumuDerle, sistemiDerle, arşiv, birleştir, sıra } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
const { derleyici: d } = tohumuDerle();
const kod = d.bellek.slice(0x38000, d.Kod * 4), veri = d.bellek.slice(0x78000, d.Veri);
const a = arşiv(sistemiDerle({ sessiz: true }).metin);
writeFileSync(D + 'kod.bin', kod); writeFileSync(D + 'veri.bin', veri); writeFileSync(D + 'metin.bin', a);
console.log('kod', kod.length, 'veri', veri.length, 'metin', a.length);
