#!/usr/bin/env node
// Paylaşım resmini çeker: bağlantı bir yere yapıştırılınca görünen 1200 × 630 noktalık resim.
//
//   node okuyucu/araclar/paylasim.mjs [yapim/site/index.html]
//
// Resim kapağın kendisidir, yalnız düzeni başkadır. Playwright ister (yalnız geliştirirken gerekir),
// bu yüzden sonucu depoda durur: okuyucu/paylasim.png.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { KÖK } from '../../araclar/ortak.mjs';
import { tonluPng } from './resim.mjs';

const EN = 1200, BOY = 630, GÖZ = { x: 0.335, y: 0.458 };      // büyüteç, mürekkepbalığının gözüne bakar
const { chromium } = createRequire(import.meta.url)('playwright');
const sayfa = resolve(process.argv[2] ?? join(KÖK, 'yapim/site/index.html'));
const tarayıcı = await chromium.launch();
const s = await tarayıcı.newPage({ viewport: { width: EN, height: BOY }, locale: 'tr-TR', reducedMotion: 'reduce', bypassCSP: true });
await s.goto(pathToFileURL(sayfa).href);
await s.waitForFunction(() => window.mürekkep?.kapak.ölçek);
await s.addStyleTag({ content: `
  #kapak { max-width: none; display: block; padding: 0; height: ${BOY}px; overflow: hidden; position: relative; }
  #kapak > :not(.giriş, .a4), .kapılar, .yollar { display: none !important; }
  .giriş { position: absolute; left: 56px; top: 128px; width: 620px; padding: 0; }
  .giriş .alt { margin: 26px 0 0 8px; }
  .a4 { position: absolute; left: 700px; top: 56px; width: 600px; margin: 0; }
` });
await s.evaluate((göz) => { const k = window.mürekkep.kapak; k.elde = { ...göz, an: Infinity }; k.tazele(); }, GÖZ);
await s.waitForFunction((göz) => { const { yeri } = window.mürekkep.kapak; return yeri && Math.hypot(yeri.x - göz.x, yeri.y - göz.y) < 2e-5; }, GÖZ);
await s.waitForTimeout(500);

// İki renk ve araları: 16 ton yeter, dosya küçülür.
const resim = (await s.screenshot()).toString('base64');
const koyu = await s.evaluate(async ([resim, en, boy]) => {
  const ç = new OffscreenCanvas(en, boy).getContext('2d');
  ç.drawImage(await createImageBitmap(await (await fetch(`data:image/png;base64,${resim}`)).blob()), 0, 0);
  return [...ç.getImageData(0, 0, en, boy).data].filter((_, i) => i % 4 === 0);
}, [resim, EN, BOY]);
writeFileSync(join(KÖK, 'okuyucu/paylasim.png'), tonluPng(koyu.map((v) => (0xf7 - v) / (0xf7 - 0x16)), EN, BOY));
await tarayıcı.close();
