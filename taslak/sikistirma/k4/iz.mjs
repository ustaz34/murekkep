import { readFileSync, writeFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
const S = readFileSync('js/sikistir.js', 'utf8'); writeFileSync('js/_iz.js', S + '\nexport { model };\n');
const { model, TÜRLER } = await import('./js/_iz.js'); const { bayta } = await import('./js/harfler.js');
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/', yaz = readFileSync(D + 'yazi.bin'), N = +process.argv[2] || 3000;
const veri = yaz.subarray(0, 1766), metin = yaz.subarray(1766, 1766 + N), kod = readFileSync(D + 'kod.bin').subarray(0, 0);
const { b, t } = görüntü(metin, kod, veri);
const L = [], yollar = Int32Array.from({ length: 256 }, (_, h) => (0xE00 | h) << 20), hf = bayta(TÜRLER); for (let i = 8; i < 56; i++) yollar[hf[i]] = i << 26; yollar[32] = 0;
let yol = 0, no = -1; model(Uint8Array.from(Buffer.concat([veri, metin])), 0, (o) => { L.push([o, no]); const x = yol < 0 ? 1 : 0; yol <<= 1; return x; }, (h) => { yol = yollar[h]; no++; });
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b); const karar = t.d.işler.find((x) => x[0] === 'karar')[1]; let k = 0;
for (;;) { if (m.pc === karar) { const o = m.yazmaç ? m.yazmaç[m.f] : m.r[m.f]; if (o !== L[k][0]) { console.log('karar', k, 'harf', L[k][1], 'JS', L[k][0], 'makine', o, JSON.stringify(Buffer.concat([veri, metin]).subarray(L[k][1] - 30, L[k][1] + 5).toString('latin1'))); break; } if (++k === L.length) { console.log('hepsi aynı', k); break; } }
  const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) { console.log('durdu', d); break; } }
{ // özellikleri karşılaştır
  const S2 = S.replace("    harfBaşı?.(yazı[p]);", "    harfBaşı?.(yazı[p]); globalThis.İZ?.(p, t, bu => bu);"); writeFileSync('js/_iz2.js', S2 + '\nexport { model };\n');
  const { model: m2 } = await import('./js/_iz2.js'); const T = [];
  globalThis.İZ = (p, t) => T.push(t.slice());
  let y2 = 0, n2 = -1; m2(Uint8Array.from(Buffer.concat([veri, metin])), 0, () => { const x = y2 < 0 ? 1 : 0; y2 <<= 1; return x; }, (h) => { y2 = yollar[h]; n2++; });
  const m = new Makine({}); m.aç(b); const hb = t.d.işler.find((x) => x[0] === 'harf_başı')[1]; let n = 0, say = 0;
  for (;;) { if (m.pc === hb) { for (const h of [...'ABDEFKLMNSTUVabcdefg16', 'Ü']) { const kod = h === 'Ü' ? 220 : h.charCodeAt(0), x = m.sözcük[(0x180000 >> 2) + kod]; if (x !== T[n][kod]) { console.log('harf', n, h, 'JS', T[n][kod], 'makine', x); say++; } } if (say > 5 || ++n > 500) break; }
    const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) break; }
}
