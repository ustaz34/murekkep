import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { kâğıtPng } from './kagitpng.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/';
const b = new Başsız(sistemiDerle({ uygulama: 'matdene', ek: ['/home/user/murekkep/veri/gravur/gravur.kalem', '/home/user/murekkep/kaynak/matbaa.kalem', S + 'matdene.kalem'] }), { sesliGünlük: true });
let n = 0; const t = performance.now();
while (!b.kâğıtlar.length && n++ < 2000) { b.kareYürüt(); if (n === 60) b.çek(S + 'a.png', 1); }
b.kareYürüt(); b.çek(S + 'b.png', 1);
console.log('kare', n, 'ms', performance.now() - t | 0, 'damla', b.kâğıtlar[0].damlalar.length, 'komut', (b.makine.sayaç / 1e6).toFixed(1) + 'M', 'en uzun kare', Math.max(...b.komutlar) / 1e6);
kâğıtPng(S + 'c.png', b.kâğıtlar[0], +(process.argv[2] ?? 100));
kâğıtPng(S + 'd.png', b.kâğıtlar[0], 200, [500, 400, 20000, 6000]);
