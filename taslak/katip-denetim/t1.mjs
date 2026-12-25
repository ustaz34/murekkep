import { aç } from './tarayici.mjs';
const o = await aç('iphone');
await o.dokun(100, 240); await o.p.waitForTimeout(800);   // kapağı geç
await o.p.waitForTimeout(1500); await o.çek('t1a');
await o.dokun(100, 120); await o.p.waitForTimeout(1500); await o.çek('t1b');
await o.dokun(100, 72); await o.p.waitForTimeout(600); console.log(await o.satır()); await o.çek('t1c');
await o.yaz('deneme'); await o.göz({ kod: 10 }); await o.p.waitForTimeout(500);
await o.yaz('yaz "selam"\n'); await o.p.waitForTimeout(300); await o.çek('t1d');
console.log(await o.satır());
await o.kapat();
