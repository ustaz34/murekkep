import { aç } from './tarayici.mjs';
const ad = process.argv[2] ?? 'iphone';
const o = await aç(ad, { cpu: +(process.argv[3] ?? 1) });
const bek = (n) => o.p.waitForTimeout(n);
const g = await o.satır().catch(() => []);
await o.dokun(100, 240); await bek(5000);
await o.dokun(100, 120); await bek(3000);                         // Kâtip
await o.dokun(100, 72); await bek(700);                           // yeni bir yazı
await o.yaz('top'); await o.göz({ kod: 10 }); await bek(700);
const [, boy] = await o.satır(); console.log('görünen', boy);
await o.yaz('döngü i = 1 .. 6\nyaz "{i} kere {i} = {i * ii}"\n'); await bek(300); await o.çek(`t2-${ad}-2`);
await o.dokun(20, boy - 13); await bek(600); await o.çek(`t2-${ad}-3`);          // çalıştır: ii yok
await o.göz({ kod: 127 }).catch(() => o.göz({ kod: 2 })); await o.göz({ kod: 8 }).catch(() => {}); await bek(200); await o.çek(`t2-${ad}-4`);
await o.dokun(20, boy - 13); await bek(900); await o.çek(`t2-${ad}-5`);
await o.dokun(180, 495); await bek(500); await o.çek(`t2-${ad}-6`);
await o.kapat();
