// node izle.mjs <kaç>: açılıştan Meddah'a gider; dokunuş boşa giderse iç durumu yazar
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
for (let n = 0; n < +process.argv[2]; n++) try {
  const t = await chromium.launch(), b = await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'tr-TR', bypassCSP: true });
  const s = await b.newPage(); s.on('pageerror', (e) => console.log('HATA:', e.message));
  await s.goto('http://127.0.0.1:8124/', { waitUntil: 'load' }); await s.waitForTimeout(1200);
  await s.locator('[data-iş="dene"]').click();
  const içindekilerde = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'), ö = c.width / 360, ç = c.getContext('2d'), koyu = (x, y) => ç.getImageData(Math.floor((x + 0.5) * ö), Math.floor((y + 0.5) * ö), 1, 1).data[0] < 128; return [30, 100, 200, 330].every((x) => koyu(x, 92) && koyu(x, 96) && koyu(x, 460) && !koyu(x, 94)); });
  const mürekkep = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, m = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] < 128; m += v; h = h * 33 + v | 0; } return m > 9000 ? h : 0; });
  let ö = null; for (let i = 0; i < 100; i++) { const k = await mürekkep(); if (k && k === ö) break; ö = k; await s.waitForTimeout(600); }
  const k = await s.locator('#makine canvas').first().boundingBox(), dokun = (x, y) => s.touchscreen.tap(k.x + x / 360 * k.width, k.y + y / 512 * k.height);
  await dokun(180, 400); let ok = false; for (let i = 0; i < 150 && !(ok = await içindekilerde()); i++) await s.waitForTimeout(100);
  await s.waitForTimeout(600 + 2600 * (n % 2));
  await dokun(180, 290); let girdi = false; for (let i = 0; i < 40 && !girdi; i++) { await s.waitForTimeout(100); girdi = !await içindekilerde(); }
  const d = await s.evaluate(() => ({ iz: globalThis.__iz, olay: __m.bilgisayar.olaylar?.length, çalışıyor: __m.bilgisayar.çalışıyor, durum: __m.bilgisayar.makine?.durum }));
  console.log(n, 'içindekiler', ok, 'girdi', girdi, girdi ? '' : JSON.stringify(d)); await t.close();
} catch (e) { console.log(n, 'yarıda:', e.message.split('\n')[0]); }
