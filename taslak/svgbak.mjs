import { createRequire } from 'module';
const require = createRequire('/home/user/');
let pw; try { pw = require('playwright'); } catch { pw = require('/usr/lib/node_modules/playwright'); }
const [,, girdi, cikti, en='1000', boy='700'] = process.argv;
const t = await pw.chromium.launch();
const s = await t.newPage({ viewport: { width: +en, height: +boy }, deviceScaleFactor: 1 });
await s.goto('file://' + girdi); await s.screenshot({ path: cikti }); await t.close();
