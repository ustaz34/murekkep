import { tohumuDerle, sistemiDerle, arşiv } from '/home/user/murekkep/araclar/ortak.mjs';
import { writeFileSync } from 'node:fs';
const { derleyici: d, giriş } = tohumuDerle();
const kod = d.bellek.slice(0x38000, d.Kod * 4), veri = d.bellek.slice(0x78000, d.Veri);
console.log('tohum derleyicisi: kod', kod.length, 'veri', veri.length, 'genel', d.Genel - 0xe00, 'giriş', giriş.toString(16));
writeFileSync('/tmp/claude-0/s/919849602988/scratchpad/cm/kod.bin', kod);
const p = Buffer.alloc(kod.length); for (let i = 0; i < kod.length / 4; i++) for (let j = 0; j < 4; j++) p[j * kod.length / 4 + i] = kod[i * 4 + j];
writeFileSync('/tmp/claude-0/s/919849602988/scratchpad/cm/kodduz.bin', p);
writeFileSync('/tmp/claude-0/s/919849602988/scratchpad/cm/veri.bin', veri);
