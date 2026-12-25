import { readFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
const metin = readFileSync(D + 'gercek.bin').subarray(0, 200), kod = readFileSync(D + 'kod2.bin'), veri = readFileSync(D + 'veri2.bin');
const { b, t } = görüntü(metin, kod, veri);
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b);
const karar = t.d.işler.find((x) => x[0] === 'karar')[1]; let n = 0;
while (n < 5) {
  if (m.pc === karar) { n++;
    const T = 0x100000, W = m.sözcük, R = [...m.yazmaç.subarray(m.f - 40, m.f + 1)];
    console.log(n, 'olasılık', R.at(-1), 'yazmaçlar', R.join(' '));
    for (let i = 0; i < 12; i++) { const c = (T + 0xC0000 + i * 16384) >> 2; if (i > 9) console.log(i, W[c - 1], (W[c - 2] >>> 0).toString(16), W[c - 3].toString(16), W[c - 4], 'kova', [...m.bayt.subarray(W[c - 3], W[c - 3] + 8)].join(' ')); }
  }
  const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) { console.log('durdu', d); break; }
}
{ const T = 0x100000, W = m.sözcük, c = (T + 0xC0000 + 11 * 16384) >> 2; for (const w of [2048+57, 2048+56+1, 256, 260, 304, 1024, 1025]) console.log(w, W[c + w]); }
