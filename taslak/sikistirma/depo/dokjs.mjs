import { readFileSync } from 'node:fs';
const { model, harfler } = await import('./js/_iz.js');
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/', L2 = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/lab2/';
for (const [ad, ham] of [['kod.bin', 7], ['yazi.bin', 0]]) {
  const y = Uint8Array.from(readFileSync(D + ad)), C = new Int32Array(new Uint8Array(readFileSync(L2 + `dok_${ham}.bin`)).buffer), yollar = Int32Array.from({ length: 256 }, (_, h) => ham ? h << 23 : (0xE00 | h) << 20);
  if (!ham) { for (let i = 8; i < 56; i++) yollar[harfler[i]] = i << 26; yollar[32] = 0; }
  let n = 0, s = -1, yol = 0, ilk = -1; model(y, ham, (o, p) => { if (p !== s) { s = p; yol = yollar[y[p]]; } const x = yol < 0 ? 1 : 0; yol <<= 1; if (ilk < 0 && C[n] !== o) { ilk = n; console.log(ad, 'ilk fark: karar', n, 'harf', p, 'C', C[n], 'JS', o, JSON.stringify(Buffer.from(y.subarray(Math.max(0, p - 20), p + 2)).toString('latin1'))); } n++; return x; });
  console.log(ad, n, C.length, ilk < 0 ? 'hepsi aynı' : '');
}
