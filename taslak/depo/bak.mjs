import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
const [adres, ad, en = 1280, boy = 1700] = process.argv.slice(2);
const vekil = process.env.HTTPS_PROXY || process.env.https_proxy;
const t = await chromium.launch(vekil ? { proxy: { server: vekil } } : {}), b = await t.newContext({ viewport: { width: +en, height: +boy }, ignoreHTTPSErrors: false });
const s = await b.newPage();
const y = await s.goto(adres, { waitUntil: 'load', timeout: 45000 }).catch((e) => console.log('hata', e.message));
console.log(y?.status()); await s.waitForTimeout(2500); await s.screenshot({ path: ad }); await t.close();
