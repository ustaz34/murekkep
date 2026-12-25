import { readFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
import { dök } from '/home/user/murekkep/js/derleyici.js';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/', yaz = readFileSync(D + 'yazi.bin'), A0 = 60000, N = 30000;
const veri = yaz.subarray(0, 0), metin = yaz.subarray(A0, A0 + N), kod = Buffer.alloc(0);
const { b, t } = görüntü(metin, kod, veri);
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b); const H = new Float64Array(4096); let bas = 0; const hb = t.d.işler.find((x) => x[0] === 'harf_başı')[1], karar = t.d.işler.find((x) => x[0] === 'karar')[1];
for (;;) { const pc = m.pc; if (pc >= 0xe000) break; if (pc === hb) bas++; if (bas > 10000) H[pc]++; const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) break; if (bas === N && pc === karar) break; }
const n = bas - 10000, satır = dök(t.d.sözcük, 10, t.d.Kod).split('\n'); let top = 0, küme = 0, ilk = 0; const L = [];
satır.forEach((s, i) => { const h = H[10 + i] / n; top += h; L.push([h, s]); });
if (process.argv.includes('-d')) for (const [h, s] of L) console.log(h.toFixed(2).padStart(8), s);
else { // aynı sıklıktaki ardışık komutları topla
  let ö = -1, say = 0, topla = 0, bas0 = ''; const yaz = () => { if (topla > 15) console.log(topla.toFixed(0).padStart(6), String(say).padStart(4), 'komut ×', ö.toFixed(2), ' ', bas0); };
  for (const [h, s] of L) { if (Math.abs(h - ö) > 0.02 * Math.max(h, ö)) { yaz(); ö = h; say = 0; topla = 0; bas0 = s; } say++; topla += h; } yaz(); }
console.log('bayt başına', top.toFixed(0));
