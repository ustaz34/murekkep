import { aç } from './tarayici.mjs';
import { readFileSync } from 'node:fs';
import { metne } from '/home/user/murekkep/js/harfler.js';
const o = await aç('masa', { cpu: +(process.argv[2] ?? 1) }), p = o.p;
const bek = (n) => p.waitForTimeout(n);
const tık = async (x, y) => { const [a, b] = await o.yer(x, y); await p.mouse.move(a, b); await p.mouse.down(); await bek(50); await p.mouse.up(); await bek(300); };
await tık(100, 240); await bek(5000);
await tık(100, 120); await bek(3000);
await tık(100, 72); await bek(500);
await p.keyboard.type('yapışan', { delay: 40 }); await p.keyboard.press('Enter'); await bek(500);
const m = readFileSync('/home/user/murekkep/kaynak/derleyici.kalem', 'utf8');
await p.evaluate((m) => navigator.clipboard.writeText(m), m);
await p.keyboard.press('Control+Shift+V'); 
const t = Date.now();
const dolap = () => p.evaluate(() => new Promise((r) => { const i = indexedDB.open('murekkep', 1); i.onsuccess = () => { const g = i.result.transaction('saklanan').objectStore('saklanan').get('dolap'); g.onsuccess = () => r(g.result ? [...new Uint8Array(g.result)] : null); }; }));
let son = null;
for (;;) {
  await bek(1500);
  const b = Buffer.from(await dolap() ?? []); const d = {};
  for (let r = 8; b.length > 8 && r < b.readInt32LE(4); r += b.readInt32LE(r)) d[metne(b.subarray(r + 8, r + 32)).replace(/\0.*/s, '')] = metne(b.subarray(r + 32, r + 32 + b.readInt32LE(r + 4)));
  if (d['yapışan'] && d['yapışan'] === son || Date.now() - t > 60000) { console.log('saklanan', d['yapışan']?.length, 'harf; aslı', m.length, d['yapışan'] === m ? 'TIPKISI' : 'FARKLI', ((Date.now() - t) / 1000).toFixed(0) + ' sn', Object.keys(d)); break; }
  son = d['yapışan'];
}
await o.çek('t4-1');
await p.keyboard.press('Control+z'); await bek(500); await o.çek('t4-2');
await p.keyboard.press('Control+y'); await bek(500);
await p.keyboard.press('Control+f'); await bek(300); await p.keyboard.type('girinti', { delay: 30 }); await p.keyboard.press('Enter'); await bek(500); await o.çek('t4-3');
await o.kapat();
