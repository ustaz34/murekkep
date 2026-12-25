import * as Y from '/home/user/murekkep/js/yaprak-yaz.js';
import { rsCoz } from '/home/user/murekkep/js/gf.js';
console.log(Y.kapasite(), Y.kapasite(2,2), Y.kapasite(1,1), Y.kapasite(6,8));
const veri = Uint8Array.from({length: 40000}, (_, i) => (i * 7 + (i >> 8) * 13) & 255);
let t = performance.now();
const y = Y.yaprakla(veri, { eslik: 2 });
console.log('yaprakla ms', performance.now() - t, y.length, y.map(a => a.kunye));
// saf okuma
const g = Y.izgara(12, 16);
const say = [0,0,0,0]; for (const v of g.harita) say[v]++;
console.log('harita', say, g.kunyeYeri.slice(0, 3), g.kunyeYeri.slice(-2), g.govdeYeri.length);
const ham = [];
for (const yap of y) {
  const k = new Uint8Array(64); g.kunyeYeri.forEach((yer, i) => { k[i >> 3] |= yap.gozeler[yer] << (i & 7); });
  if (rsCoz(k, 48) !== 0) throw 1;
  const ku = Y.kunyeOku(k);
  const mk = Y.maske(g.govdeYeri.length >> 3), b = new Uint8Array(mk.length);
  g.govdeYeri.forEach((yer, i) => { b[i >> 3] |= yap.gozeler[yer] << (i & 7); });
  for (let i = 0; i < b.length; i++) b[i] ^= mk[i];
  ham.push(b.subarray(0, 191 * 72));
  for (let o = 0; o < 72; o++) { const s = new Uint8Array(255); for (let i = 0; i < 255; i++) s[i] = b[o + 72 * i]; if (rsCoz(s, 64) !== 0) throw 2; }
}
const geri = new Uint8Array(3 * 13752); for (let i = 0; i < 3; i++) geri.set(ham[i], i * 13752);
console.log('ham okuma ayni mi', veri.every((v, i) => v === geri[i]));
t = performance.now();
const d = Y.damlala(y[0], { koyuluk: (x, y) => (x + y) & 255 });
console.log('damla', d.length / 3, performance.now() - t, Array.from(d.slice(0, 45)));
let kontrol = 0; for (const v of y[0].gozeler) kontrol += v === 1; console.log('birler', kontrol, kontrol / g.N);
