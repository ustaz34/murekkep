// node cek.mjs <ad> <en> <boy> <dpr> [dil] [#adres] [betik]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/')( 'playwright');
const [ad, en, boy, dpr, dil = 'tr', karma = '', betik] = process.argv.slice(2);
const t = await chromium.launch(), b = await t.newContext({ viewport: { width: +en, height: +boy }, deviceScaleFactor: +dpr, locale: dil === 'tr' ? 'tr-TR' : 'en-US', hasTouch: +en < 700, isMobile: +en < 700 });
const s = await b.newPage(); s.on('console', (m) => console.log('konsol:', m.text())); s.on('pageerror', (e) => console.log('hata:', e.stack));
await s.goto('file:///tmp/claude-0/s/919849602988/scratchpad/birlesik/yapim/site/rontgen.html' + karma);
await s.waitForSelector('html.hazır', { timeout: 60000 }); await s.waitForTimeout(500);
if (betik) { await (new Function('s', `return (async () => { ${betik} })()`))(s); await s.waitForTimeout(400); }
await s.screenshot({ path: ad + '.png', fullPage: +en < 700 }); await t.close();
