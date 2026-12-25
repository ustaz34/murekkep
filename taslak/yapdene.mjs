import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { yaprakla, damlala } from '/home/user/murekkep/js/yaprak-yaz.js';
const b = new Başsız(sistemiDerle({ ek: ['/home/user/murekkep/kaynak/yaprak.kalem', '/tmp/claude-0/s/919849602988/scratchpad/yapdene.kalem'], uygulama: 'yapdene' }), { sesliGünlük: true });
b.kareYürüt(); console.log('komut', (b.komutlar[0] / 1e6).toFixed(1) + ' M', 'kâğıt', b.kâğıtlar.length);
const v = new Uint8Array(30000).map((_, i) => (i * i >> 5) ^ i);
const ys = yaprakla(v);
ys.forEach((y, no) => {
  const d = damlala(y, { koyuluk: () => 128 }), k = b.kâğıtlar[no].damlalar;
  let fark = d.length / 3 !== k.length ? 'sayı ' + d.length / 3 + ' ' + k.length : '';
  for (let i = 0; i < k.length && !fark; i++) for (let j = 0; j < 3; j++) if (d[i * 3 + j] !== k[i][j]) fark = `damla ${i}: ${d.slice(i * 3, i * 3 + 3)} / ${k[i]}`;
  console.log('yaprak', no, k.length, fark || 'aynı');
});
