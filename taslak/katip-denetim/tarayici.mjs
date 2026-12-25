// Kâtip'i gerçek okuyucuda, dokunmatik telefon öykünmesiyle kullanır.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
const pw = createRequire('/')('playwright');
export const S = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/';
const TÜR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.pdf': 'application/pdf' };
export const AYGIT = {
  iphone: { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'tr-TR' },
  se: { viewport: { width: 375, height: 553 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'tr-TR' },
  galaxy: { viewport: { width: 360, height: 660 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'tr-TR' },
  masa: { viewport: { width: 1440, height: 789 }, deviceScaleFactor: 2, locale: 'tr-TR' },
};
export async function aç(aygıt = 'iphone', { cpu = 1 } = {}) {
  const kök = process.env.SITE ?? S + 'agac2/site';
  const s = await new Promise((r) => { const s = http.createServer((i, y) => { const ad = decodeURIComponent(new URL(i.url, 'http://x').pathname), yol = join(kök, ad.endsWith('/') ? ad + 'index.html' : ad); if (!existsSync(yol)) { y.writeHead(404); y.end(); return; } y.writeHead(200, { 'content-type': TÜR[extname(yol)] ?? 'application/octet-stream' }); y.end(readFileSync(yol)); }).listen(0, '127.0.0.1', () => r(s)); });
  const b = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ ...AYGIT[aygıt], permissions: aygıt === 'masa' ? ['clipboard-read', 'clipboard-write'] : [] });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('  HATA:', e.stack));
  await p.goto(`http://localhost:${s.address().port}/`);
  await p.waitForFunction(() => window.mürekkep?.kapak.ölçek, null, { timeout: 90000 });
  const cdp = await c.newCDPSession(p);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.click('[data-iş="dene"]');
  await p.waitForFunction(() => !document.querySelector('#geçiş') && window.mürekkep.makine.bilgisayar.çalışıyor, null, { timeout: 90000 });
  await p.waitForTimeout(3000);
  const o = {
    p, cdp, b,
    // makinenin (x, y) noktası → sayfadaki yer
    async yer(x, y) { const k = await p.evaluate(() => { const r = document.querySelector('#makine canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); return [k[0] + (x + 0.5) * k[2] / 360, k[1] + (y + 0.5) * k[3] / 512]; },
    async dokun(x, y, ms = 60) { const [a, c] = await o.yer(x, y); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a, y: c }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250); },
    async sürükle(x0, y0, x1, y1, ms = 200, bekle = 0) { const [a, c] = await o.yer(x0, y0), [e, f] = await o.yer(x1, y1); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a, y: c }] }); const n = Math.max(2, ms / 16 | 0); if (bekle) await p.waitForTimeout(bekle); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a + (e - a) * i / n, y: c + (f - c) * i / n }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(250); },
    // ekran klavyesinde bir göze bas
    async göz(seç) { const k = await p.evaluate((s) => { const d = [...document.querySelectorAll('.klavye .göz')].find((d) => s.kod ? d.dataset.kod == s.kod : s.iş ? d.dataset.iş === s.iş : d.textContent === s.harf); if (!d) return null; const r = d.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, seç); if (!k) throw new Error('göz yok: ' + JSON.stringify(seç)); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: k[0], y: k[1] }] }); await p.waitForTimeout(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(60); },
    async yaz(m) {
      const var_ = (h) => p.evaluate((h) => [...document.querySelectorAll('.klavye .göz')].some((d) => d.textContent === h), h);
      for (const h of m) {
        if (h === ' ') { await o.göz({ kod: 32 }); continue; }
        if (h === '\n') { await o.göz({ kod: 10 }); continue; }
        if (!await var_(h)) {
          const küçük = h.toLocaleLowerCase('tr');
          if (küçük !== h) { if (!await var_(küçük)) await o.göz({ iş: 'harf' }); await o.göz({ iş: 'üst' }); }
          else await o.göz({ iş: await var_('q') || await var_('Q') ? 'işaret' : 'harf' });
        }
        await o.göz({ harf: h });
      }
    },
    satır: () => p.evaluate(() => { const m = mürekkep.makine; return [m.klavyeAçık, m.klavyeAçık ? m.klavyeyi(true) : 512]; }),
    çek: (ad) => p.screenshot({ path: `${S}c/${ad}.png` }),
    async kapat() { await b.close(); s.close(); },
  };
  return o;
}
