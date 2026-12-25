// JS modelinin kuramsal bedeli: C ile aynı mı
import { readFileSync, writeFileSync } from 'node:fs';
const S = readFileSync(new URL('js/sikistir.js', import.meta.url), 'utf8'); writeFileSync(new URL('js/_iz.js', import.meta.url), S + '\nexport { model, harfler };\n');
const { model, harfler } = await import('./js/_iz.js');
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/';
for (const [ad, ham] of [['yazi.bin', 0], ['kod.bin', 7]]) {
  const y = Uint8Array.from(readFileSync(D + ad)), yollar = Int32Array.from({ length: 256 }, (_, h) => ham ? h << 23 : (0xE00 | h) << 20);
  if (!ham) { for (let i = 8; i < 56; i++) yollar[harfler[i]] = i << 26; yollar[32] = 0; }
  let b = 0, s = -1, yol = 0; model(y, ham, (o, p) => { if (p !== s) { s = p; yol = yollar[y[p]]; } const x = yol < 0 ? 1 : 0; yol <<= 1; b -= Math.log2((x ? o : 65536 - o) / 65536); return x; });
  console.log(ad, (b / 8).toFixed(1));
}
