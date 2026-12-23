#!/usr/bin/env node
// Okuyucuyu yapar: her şeyi içinde taşıyan tek bir HTML dosyası ve çevresindeki birkaç küçük dosya.
//
//   node araclar/site.mjs [görüntü]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { KÖK } from './ortak.mjs';
import { metne } from '../js/harfler.js';
import { bağla } from '../okuyucu/araclar/bagla.mjs';
import { hurufatOku, yazıTipi, SİMGE } from '../okuyucu/araclar/hurufat.mjs';

const görüntüYolu = process.argv[2] ?? join(KÖK, 'yapim/ham.img');
const çıktı = join(KÖK, 'yapim/site');
const oku = (ad) => readFileSync(join(KÖK, 'okuyucu', ad), 'utf8');

const yüzler = hurufatOku(join(KÖK, 'kaynak/hurufat.kalem'));
const harfler = [];
for (let k = 1; k < 256; k++) harfler.push(k < 32 ? [SİMGE + k, k] : [metne([k]).codePointAt(0), k]);
const hurufat = [['Defter', {}], ['Defter', { eğik: true }], ['Defter', { kalın: true }], ['Daktilo', {}]].map(([ad, b]) =>
  `@font-face { font-family: ${ad}; font-weight: ${b.kalın ? 700 : 400}; font-style: ${b.eğik ? 'italic' : 'normal'}; src: url(data:font/woff;base64,${yazıTipi(ad, yüzler[ad], harfler, b).toString('base64')}) format('woff'); }`).join('\n');

const görüntü = readFileSync(görüntüYolu), sıkı = görüntü.length > 200000;
const gömülü = JSON.stringify({
  görüntü: (sıkı ? deflateRawSync(görüntü, { level: 9 }) : görüntü).toString('base64'), sıkı,
  wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),
});

const parça = {
  '/*{hurufat}*/': hurufat,
  '/*{stil}*/': oku('stil.css'),
  '/*{hoparlor-isci}*/': bağla('okuyucu/hoparlor-isci.js', KÖK),
  '/*{oku-isci}*/': '',
  '/*{gömülü}*/': gömülü,
  '/*{betik}*/': bağla('okuyucu/ana.js', KÖK),
  '<!--{baş}-->': '',
};
let sayfa = oku('index.html');
for (const [yer, metin] of Object.entries(parça)) sayfa = sayfa.replace(yer, () => metin);
mkdirSync(çıktı, { recursive: true });
writeFileSync(join(çıktı, 'index.html'), sayfa);
console.log(`yapim/site/index.html: ${(Buffer.byteLength(sayfa) / 1024).toFixed(0)} KB (görüntü ${görüntü.length} bayt)`);
