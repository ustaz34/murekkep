// Belgelerdeki röntgen resimlerini yeniler (belgeler/resim/rontgen, buyutec, bedel .png). Playwright ister.
//
//   npm run yap && npm run site && node testler/foto/rontgen.mjs
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const yer = (y) => fileURLToPath(new URL(`../../${y}`, import.meta.url)), tarayıcı = await chromium.launch();
const s = await tarayıcı.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'tr-TR' });
await s.goto(`file://${yer('yapim/site/rontgen.html')}`);
await s.waitForSelector('html.hazır');
await s.waitForTimeout(500);
await s.screenshot({ path: yer('belgeler/resim/rontgen.png') });
const k = await s.locator('.büyüteç').boundingBox();
await s.screenshot({ path: yer('belgeler/resim/buyutec.png'), clip: { x: k.x - 60, y: k.y - 10, width: k.width + 120, height: k.height + 20 } });
await s.locator('.kaynak').screenshot({ path: yer('belgeler/resim/bedel.png') });
await tarayıcı.close();
