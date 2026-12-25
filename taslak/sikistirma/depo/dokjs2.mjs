import { readFileSync, writeFileSync } from 'node:fs';
const S = readFileSync(new URL('js/_iz.js', import.meta.url), 'utf8').replace("      let g = 1;\n", "      if (p === 0) { let s = `d ${d} dolu ${doluluk}:`; const b = new Set(); for (let u = bilen; u >= 0; u = yoldaş[u]) b.add(u); for (let u = 0; u < UZMAN; u++) s += ' ' + ((özet[u] + Math.imul(d, KARMA)) >>> 0).toString(16) + (b.has(u) ? '+' : '-'); console.log(s); }\n      let g = 1;\n"); writeFileSync(new URL('js/_iz3.js', import.meta.url), S);
const { model } = await import('./js/_iz3.js'); model(Uint8Array.of(2), 7, () => 0);
