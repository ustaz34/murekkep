import { readFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
import { dök } from '/home/user/murekkep/js/derleyici.js';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
const metin = readFileSync(D + 'gercek.bin').subarray(0, 30000), kod = readFileSync(D + 'kod2.bin').subarray(0, 0), veri = readFileSync(D + 'veri2.bin').subarray(0, 0);
const { b, t } = görüntü(metin, kod, veri);
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b); const H = new Float64Array(4096); let bas = 0, bit = 0; const karar = t.d.işler.find((x) => x[0] === 'karar')[1], hb = t.d.işler.find((x) => x[0] === 'harf_başı')[1];
for (;;) { const pc = m.pc; if (pc >= 0xe000) break; if (pc === hb) bas++; if (pc === karar) bit++; if (bas > 10000) H[pc]++; const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) break; if (bas === metin.length && pc === karar) break; }
const N = bas - 10000; const satır = dök(t.d.sözcük, 10, t.d.Kod).split('\n'); let top = 0;
satır.forEach((s, i) => { const h = H[10 + i] / N; top += h; if (process.argv.includes('-d')) console.log(h.toFixed(2).padStart(8), s); });
console.log('bayt başına', top.toFixed(0), 'karar/bayt', (bit / bas).toFixed(2));
