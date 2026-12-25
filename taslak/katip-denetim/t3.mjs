import { aç } from './tarayici.mjs';
const ad = process.argv[2] ?? 'se';
const o = await aç(ad, { cpu: +(process.argv[3] ?? 1) });
const bek = (n) => o.p.waitForTimeout(n);
const çek = (n) => o.çek(`t3-${ad}-${n}`);
await o.dokun(100, 240); await bek(5000);
await o.dokun(100, 120); await bek(3000);                         // Kâtip
await o.dokun(100, 72); await bek(700);
await o.yaz('sonsuz'); await o.göz({ kod: 10 }); await bek(600);
let [, boy] = await o.satır(); console.log('görünen', boy);
await o.yaz('döngü: geç\n'); await o.dokun(20, boy - 13); await bek(700); await çek(1);
const dur = await o.p.evaluate(() => { const d = [...document.querySelectorAll('button, [role=button], a')].find((d) => d.textContent.trim() === 'Dur' && d.offsetParent); if (!d) return null; const r = d.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
if (dur) { await o.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: dur[0], y: dur[1] }] }); await bek(60); await o.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await bek(700); }
await çek(2);
// uzun bas: "geç" seçilsin, kes, iki kez yapıştır, geri al
await o.dokun(55, 33, 700); await bek(300); await çek(3);
[, boy] = await o.satır();
await o.dokun(180, boy - 13); await bek(200);                     // kes
await o.dokun(260, boy - 13); await o.dokun(260, boy - 13); await bek(300); await çek(4);
await o.dokun(60, boy - 13); await o.dokun(60, boy - 13); await bek(300); await çek(5);
await o.kapat();
