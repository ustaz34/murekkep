// node tarayici.mjs: gerçek okuyucu sayfasını telefon gibi açar, kılavuzu parmakla çevirir, program çalıştırır
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const K = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/', A = K + 'agac/', SITE = K + 'tmp/site';
const { pdfYap } = await import(pathToFileURL(A + 'okuyucu/pdf.js'));
if (!existsSync(SITE + '/index.html') || process.argv.includes('--yap')) {
  mkdirSync(SITE, { recursive: true });
  writeFileSync(K + 'tmp/deneme.pdf', await pdfYap([{ en: 21000, boy: 29700, damlalar: Int32Array.of(10500, 14850, 1000) }]));
  execFileSync(process.execPath, [A + 'araclar/site.mjs', A + 'yapim/murekkep.img', '--pdf', K + 'tmp/deneme.pdf', '--cikti', SITE], { stdio: 'inherit' });
}
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
const sunucu = http.createServer((i, y) => { const ad = new URL(i.url, 'http://x').pathname.replace(/\/$/, '/index.html'); try { const b = readFileSync(join(SITE, ad)); y.writeHead(200, { 'content-type': TUR[extname(ad)] ?? 'application/octet-stream' }); y.end(b); } catch { y.writeHead(404); y.end(); } });
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://localhost:${sunucu.address().port}/`;
const { chromium } = createRequire(import.meta.url)('playwright');
let t; try { t = await chromium.launch(); } catch { t = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
const sorun = [];
try {
  const b = await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'tr-TR' }), s = await b.newPage();
  s.setDefaultTimeout(60000);
  s.on('pageerror', (e) => sorun.push(e.stack)); s.on('console', (m) => { if (m.type() === 'error') sorun.push(m.text()); });
  await s.goto(adres); await s.waitForFunction(() => window.mürekkep);
  await s.screenshot({ path: K + 'g/w0.png' });
  await s.click('[data-iş="dene"]');
  const c = await b.newCDPSession(s), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  await s.waitForFunction(() => window.mürekkep.makine.bilgisayar.çalışıyor);
  await bekle(6000);
  let n = 0; const çek = async (ad) => { await s.screenshot({ path: K + `g/w${ad}.png` }); n++; };
  await çek('1');
  const yer = async (x, y) => { const k = await s.locator('#makine canvas').first().boundingBox(), o = k.width / 360; return { x: k.x + (x + 0.5) * o, y: k.y + (y + 0.5) * o }; };
  const dok = async (tür, x, y) => c.send('Input.dispatchTouchEvent', { type: tür, touchPoints: tür === 'touchEnd' ? [] : [await yer(x, y)] });
  const dokun = async (x, y, ms = 60) => { await dok('touchStart', x, y); await bekle(ms); await dok('touchEnd'); };
  const cek_ = async (x0, y0, x1, y1, ms, adım = 12) => { await dok('touchStart', x0, y0); for (let i = 1; i <= adım; i++) { await dok('touchMove', x0 + (x1 - x0) * i / adım, y0 + (y1 - y0) * i / adım); await bekle(ms / adım); } };
  globalThis.araç = { s, bekle, çek, dok, dokun, cek_, yer };
  await (await import(pathToFileURL(process.argv.find((a) => a.endsWith('.oyun.mjs')) ?? K + 'telefon.oyun.mjs'))).default(globalThis.araç);
} catch (e) { console.log('HATA', e.message.slice(0, 600)); }
console.log(sorun.length ? 'sayfa sorunları:\n' + sorun.join('\n').slice(0, 1500) : 'sayfada hata yok');
await t.close(); sunucu.close();
