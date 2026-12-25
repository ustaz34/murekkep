import { readFileSync } from 'node:fs';
import { görüntü } from './imge.mjs';
import { model, aç } from './sikistir.js';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
const metin = readFileSync(D + 'gercek.bin').subarray(0, +process.argv[2] || 3000), kod = readFileSync(D + 'kod2.bin'), veri = readFileSync(D + 'veri2.bin');
const { b, t, akış } = görüntü(metin, kod, veri);
const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
const m = new Makine({}); m.aç(b);
const karar = t.d.işler.find((x) => x[0] === 'karar')[1];
// JS tarafı olasılıkları
const js = []; const s = aç; 
{ const M = Buffer.concat([veri, metin]); let dilim = 1, sayı = 0, yer = 0; const { kesir } = await import('./kesir.mjs');
  const kararJ = (o) => { js.push(o); while (!(dilim >> 16)) { dilim <<= 8; sayı = sayı << 8 | akış[yer++]; } const x = kesir(dilim, o), bit = sayı < x ? 1 : 0; if (bit) dilim = x; else { sayı -= x; dilim -= x; } return bit; };
  const Y = new Uint8Array(M.length); model(Y, 0, M.length, 0, kararJ); }
let i = 0;
while (i < js.length) {
  if (m.pc === karar) { const o = m.yazmaç[m.f]; if (o !== js[i]) { console.log('ilk fark', i, o, js[i]); break; } i++; }
  const d = m.yürüt(1); if (d === EKRAN) m.yanıtla(0); else if (d !== BÜTÇE) { console.log('durdu', d); break; }
}
console.log('karşılaştırılan', i, 'komut', m.sayaç);
