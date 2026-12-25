const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/';
const { sistemiDerle, arşiv, tohumuDerle } = await import(K + 'araclar/ortak.mjs');
import { writeFileSync } from 'node:fs';
const { metin } = sistemiDerle({ sessiz: true }), a = arşiv(metin);
writeFileSync('/tmp/claude-0/s/919849602988/scratchpad/arsiv.bin', a);
const m = new TextDecoder('windows-1254').decode(a);
let ad = '', boy = {};
for (const s of m.split('\n')) { const e = s.match(/(?:^|\0)#: (.+)/); if (e) { ad = e[1]; boy[ad] = 0; } else boy[ad] = (boy[ad] ?? 0) + s.length + 1; }
console.log(Object.entries(boy).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}`).join(' · '));
console.log('toplam', a.length);
