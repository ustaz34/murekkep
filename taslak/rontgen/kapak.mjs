import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')('playwright');
const [ad, en, boy, dpr, dil = 'tr'] = process.argv.slice(2), t = await chromium.launch(), b = await t.newContext({ viewport: { width: +en, height: +boy }, deviceScaleFactor: +dpr, locale: dil === 'tr' ? 'tr-TR' : 'en-US', reducedMotion: 'reduce' });
const s = await b.newPage(); s.on('pageerror', (e) => console.log('hata:', e.stack));
await s.goto('file:///tmp/claude-0/s/919849602988/scratchpad/birlesik/yapim/site/index.html'); await s.waitForTimeout(6000); await s.screenshot({ path: ad + '.png' }); await t.close();
