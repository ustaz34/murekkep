// node gez.mjs <adres> <önek> <en> <boy>: siteyi telefonda gibi gezer
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
const [adres, ön, en = 390, boy = 844] = process.argv.slice(2), uzak = adres.startsWith('https');
const vekil = process.env.HTTPS_PROXY;
const t = await chromium.launch(uzak && vekil ? { proxy: { server: vekil } } : {});
const b = await t.newContext({ viewport: { width: +en, height: +boy }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'tr-TR' });
const s = await b.newPage(); const t0 = Date.now(), sn = () => ((Date.now() - t0) / 1000).toFixed(1) + ' sn';
s.on('pageerror', (e) => console.log('HATA:', e.message)); s.on('console', (m) => { if (m.type() === 'error') console.log('konsol:', m.text()); });
const y = await s.goto(adres, { waitUntil: 'load' }); console.log('açıldı', y?.status(), sn());
await s.waitForTimeout(2500); await s.screenshot({ path: ön + '1-kapak.png' });
await s.locator('[data-iş="dene"]').click(); const t1 = Date.now();
await s.waitForTimeout(1500); await s.screenshot({ path: ön + '2-gecis.png' });
const mürekkep = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] < 128; return n / (d.length / 4); });
const durul = async (ne, enÇok = 60) => {                       // ekran iki kez üst üste aynıysa durulmuştur
  let önce = '', t = Date.now();
  while (Date.now() - t < enÇok * 1000) {
    await s.waitForTimeout(700);
    const [m, k] = await s.evaluate(() => { const c = document.querySelector('#makine canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, h = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] < 128; n += v; if (v) h = h * 31 + i | 0; } return [n / (d.length / 4), h]; });
    if (m > 0.02 && k === önce) break;
    önce = k;
  }
  console.log(ne, ((Date.now() - t1) / 1000).toFixed(1), 'sn');
};
// Kapak: altta "sayfayı çevir" yazar, köşeleri boştur. Uyanırken akan belleğin köşeleri doludur.
const kapakta = () => s.evaluate(() => { const c = document.querySelector('#makine canvas'), ö = c.width / 360, d = c.getContext('2d').getImageData(0, Math.round(478 * ö), c.width, Math.round(30 * ö)); let köşe = 0, orta = 0; for (let i = 0; i < d.data.length; i += 4) { const x = (i / 4) % c.width / ö; if (d.data[i] < 128) { if (x < 90 || x > 270) köşe++; else orta++; } } return !köşe && orta > 100; });
for (let i = 0; i < 150 && !await kapakta(); i++) await s.waitForTimeout(400);
console.log('kapak', ((Date.now() - t1) / 1000).toFixed(1), 'sn'); await s.waitForTimeout(500); await s.screenshot({ path: ön + '3-ilk.png' });
const tuval = s.locator('#makine canvas').first(), dokun = async (x, y) => { const k = await tuval.boundingBox(); await s.touchscreen.tap(k.x + x / 360 * k.width, k.y + y / 512 * k.height); };
await dokun(180, 400); await s.waitForTimeout(1500); await durul('içindekiler'); await s.screenshot({ path: ön + '4-icindekiler.png' });
await dokun(180, 290); await s.waitForTimeout(2500); await durul('Meddah'); await s.screenshot({ path: ön + '5-meddah.png' });
await dokun(180, 481); await s.waitForTimeout(2500); await s.screenshot({ path: ön + '6-okuma.png' });
const hazır = s.locator('[data-iş="hazır"]'); console.log('"Kâğıdım yok" görünüyor mu:', await hazır.isVisible());
if (await hazır.isVisible()) { await hazır.click(); await s.waitForTimeout(9000); await s.screenshot({ path: ön + '7-siir.png' }); }
await t.close(); console.log('bitti', sn());
