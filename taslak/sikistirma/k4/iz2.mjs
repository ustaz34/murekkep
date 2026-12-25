import { readFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
const { model, TÜRLER } = await import('./js/_iz.js'); const { bayta } = await import('./js/harfler.js');
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/', yaz = readFileSync(D + 'yazi.bin'), N = 3000;
const veri = yaz.subarray(0, 1766), metin = yaz.subarray(1766, 1766 + N), kod = Buffer.alloc(0);
const { b, t } = görüntü(metin, kod, veri);
const L = [], yollar = Int32Array.from({ length: 256 }, (_, h) => (0xE00 | h) << 20), hf = bayta(TÜRLER); for (let i = 8; i < 56; i++) yollar[hf[i]] = i << 26; yollar[32] = 0;
let yol = 0, no = -1; model(Uint8Array.from(Buffer.concat([veri, metin])), 0, (o) => { const x = yol < 0 ? 1 : 0; yol <<= 1; L.push([o, x, no]); return x; }, (h) => { yol = yollar[h]; no++; });
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b); const [, karar, son] = t.d.işler.find((x) => x[0] === 'karar'); let k = 0, dönüş = 0;
for (;;) {
  if (m.pc === karar) { dönüş = m.yığın ? 1 : 1; const o = m.yazmaç[m.f]; L[k].push(o); k++; }
  if (m.pc === karar + 21 || (m.pc >= karar && m.pc <= son && (m.sözcük[m.pc] & 31) === 29)) { const w = m.sözcük[m.pc]; L[k - 1].push(m.yazmaç[m.f + (w >>> 24)], m.sözcük[7], m.sözcük[8]); if (L[k - 1][1] !== L[k - 1][4]) { console.log(k - 1, L.slice(k - 6, k).map((x) => x.join(' ')).join('\n')); break; } }
  const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) break;
}
