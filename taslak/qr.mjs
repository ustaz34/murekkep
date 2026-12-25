import { karekod } from '/home/user/murekkep/araclar/adres.mjs';
import { png } from '/home/user/murekkep/araclar/ortak.mjs';
import { writeFileSync } from 'node:fs';
process.argv.slice(2).forEach((a, no) => { const k = karekod(a), n = k.length, s = 8, W = (n + 8) * s, g = new Uint8Array(W * W).fill(255);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (k[(y / s | 0) - 4]?.[(x / s | 0) - 4]) g[y * W + x] = 0;
  writeFileSync(`/tmp/claude-0/s/919849602988/scratchpad/qr${no}.png`, png(g, W, W)); console.log(a, n); });
