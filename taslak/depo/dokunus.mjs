// node dokunus.mjs <adres> <kaç kez> [basılı ms]: içindekilerden bir bölüme girip çıkar, boşa giden dokunuşları sayar
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
const [adres, kaç = 12, basılı = 0] = process.argv.slice(2);
const t = await chromium.launch(), b = await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'tr-TR' });
const s = await b.newPage(); s.on('pageerror', (e) => console.log('HATA:', e.message));
await s.goto(adres, { waitUntil: 'load' }); await s.waitForTimeout(1500);
await s.locator('[data-iş="dene"]').click();
const özet = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] < 128; n += v; h = h * 33 + v | 0; } return n / (d.length / 4) > 0.02 ? h : 0; });
const durul = async (ms = 500) => { let ö = null; for (let i = 0; i < 80; i++) { const k = await özet(); if (k && k === ö) return k; ö = k; await s.waitForTimeout(ms); } return ö; };
const tuval = s.locator('#makine canvas').first(), cdp = await b.newCDPSession(s);
const dokun = async (x, y) => {
  const k = await tuval.boundingBox(), p = [{ x: k.x + x / 360 * k.width, y: k.y + y / 512 * k.height }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p }); if (+basılı) await s.waitForTimeout(+basılı);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
// İçindekiler sayfası çift çizgisinden ve alttaki çizgisinden tanınır.
const içindekilerde = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'), ö = c.width / 360, ç = c.getContext('2d'), koyu = (x, y) => ç.getImageData(Math.floor((x + 0.5) * ö), Math.floor((y + 0.5) * ö), 1, 1).data[0] < 128; return [30, 100, 200, 330].every((x) => koyu(x, 92) && koyu(x, 96) && koyu(x, 460) && !koyu(x, 94)); });
const bekle = async (ne, sn = 4) => { const t = Date.now(); while (Date.now() - t < sn * 1000) { if (await içindekilerde() === ne) return true; await s.waitForTimeout(80); } return false; };
await durul(); await dokun(180, 400); if (!await bekle(true, 30)) { console.log('içindekiler gelmedi'); process.exit(1); }
let boş = 0, geri = 0, girilen = 0; const son = Date.now() + +(process.argv[5] ?? 200) * 1000;
for (let i = 0; i < +kaç && Date.now() < son; i++) {
  await s.waitForTimeout(100 + 700 * Math.random());
  await dokun(180, 290); girilen++;
  if (!await bekle(false)) { boş++; console.log(i, 'giriş boşa'); continue; }
  await s.waitForTimeout(500 + 700 * Math.random());
  let d = 0; for (; d < 5; d++) { await dokun(60, 10); if (await bekle(true)) break; geri++; console.log(i, 'dönüş boşa'); }
}
console.log(`basılı ${basılı} ms: ${girilen} girişin ${boş} tanesi boşa gitti; dönüşte ${geri}`);
await t.close();
