#!/usr/bin/env node
// Okuyucuyu yapar: her şeyi içinde taşıyan tek bir HTML dosyası ve çevresindeki birkaç küçük dosya.
//
//   node araclar/site.mjs [görüntü]            olağan görüntü: yapim/ham.img
//       --adres https://…/                     sitenin adresi; olağanı kâğıttaki adrestir
//       --depo  https://github.com/…           kaynak kodunun adresi
//       --pdf   dosya.pdf                      yazdırılacak kâğıt; verilmezse makineye bastırılır
//       --cikti dizin                          olağan çıktı: yapim/site
//
// Yalnız Node ister. Makinenin WebAssembly hâli derlenmiş olarak okuyucu/makine.wasm'dadır.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { KÖK } from './ortak.mjs';
import { metne } from '../js/harfler.js';
import { TR } from '../okuyucu/sozler.js';
import { pdfYap } from '../okuyucu/pdf.js';
import { bağla } from '../okuyucu/araclar/bagla.mjs';
import { bastır, kâğıtBiçimi, damlalarıSıkıştır } from '../okuyucu/araclar/bas.mjs';
import { hurufatOku, yazıTipi, SİMGE } from '../okuyucu/araclar/hurufat.mjs';

const seçenek = {}, düz = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) seçenek[a.slice(2)] = process.argv[++i]; else düz.push(a);
}
const görüntüYolu = resolve(düz[0] ?? join(KÖK, 'yapim/ham.img')), çıktı = resolve(seçenek.cikti ?? join(KÖK, 'yapim/site'));
const kâğıttakiAdres = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8').match(/^Adres = "(.+)"/m)?.[1];
const adres = (seçenek.adres ?? `https://${kâğıttakiAdres}`).replace(/\/?$/, '/');
const [, kullanıcı, ad] = adres.match(/^https:\/\/([^.]+)\.github\.io\/([^/]*)/) ?? [];
const depo = seçenek.depo ?? (kullanıcı ? `https://github.com/${kullanıcı}/${ad || `${kullanıcı}.github.io`}` : adres);
const oku = (a) => readFileSync(join(KÖK, 'okuyucu', a), 'utf8');
mkdirSync(çıktı, { recursive: true });
const boylar = [], yaz = (a, b) => { writeFileSync(join(çıktı, a), b); boylar.push(`${a} ${(Buffer.byteLength(b) / 1024).toFixed(0)} KB`); };

// ---------------------------------------------------------------- kâğıt

// Kâğıdı makinenin kendisi basar. Üstündeki yazılar, kapaktaki kâğıda da konmak üzere saklanır.
const biçim = kâğıtBiçimi(), ÜSTLÜK = join(KÖK, 'okuyucu/ustluk.txt');
let üstlük = existsSync(ÜSTLÜK) ? readFileSync(ÜSTLÜK, 'utf8') : '', yüzler = null;
if (!seçenek.pdf || !üstlük) {
  try {
    yüzler = bastır();
    üstlük = damlalarıSıkıştır(yüzler[0].damlalar.filter(([, y]) => y < biçim.üst - biçim.göze));
    writeFileSync(ÜSTLÜK, üstlük);
  } catch (e) { console.error(`uyarı: matbaa çalışmadı, saklanan üst yazı kullanılıyor: ${e.message}`); }
}
if (seçenek.pdf) yaz('murekkep.pdf', readFileSync(seçenek.pdf));
else if (yüzler) yaz('murekkep.pdf', await pdfYap(yüzler.map((y) => ({ en: y.en, boy: y.boy, damlalar: Int32Array.from(y.damlalar.flat()) }))));

// ---------------------------------------------------------------- sayfa

const yazılar = hurufatOku(join(KÖK, 'kaynak/hurufat.kalem')), harfler = [];
for (let k = 1; k < 256; k++) harfler.push(k < 32 ? [SİMGE + k, k] : [metne([k]).codePointAt(0), k]);
const hurufat = [['Defter', {}], ['Defter', { eğik: true }], ['Defter', { kalın: true }], ['Daktilo', {}]].map(([a, b]) =>
  `@font-face { font-family: ${a}; font-weight: ${b.kalın ? 700 : 400}; font-style: ${b.eğik ? 'italic' : 'normal'}; src: url(data:font/woff;base64,${yazıTipi(a, yazılar[a], harfler, b).toString('base64')}) format('woff'); }`).join('\n');

const görüntü = readFileSync(görüntüYolu), sıkı = görüntü.length > 200000;
const gömülü = JSON.stringify({
  görüntü: (sıkı ? deflateRawSync(görüntü, { level: 9 }) : görüntü).toString('base64'), sıkı,
  wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),
  hat: readFileSync(join(KÖK, 'veri/hat/hat.txt'), 'utf8').replace(/^#.*\n/gm, ''), biçim, üstlük,
}).replaceAll('<', '\\u003c');

const kaçış = (s) => s.replace(/[&<>"]/g, (h) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[h]);
const söz = (a) => { if (typeof TR[a] !== 'string') throw new Error(`sözlükte yok: ${a}`); return kaçış(TR[a]); };
const stil = `${hurufat}\n${oku('stil.css')}`, betik = bağla('okuyucu/ana.js', KÖK);
let sayfa = oku('index.html')
  .replaceAll('{pdf}', 'murekkep.pdf').replaceAll('{depo}', kaçış(depo))
  .replace(/(<[^<>]*\bdata-söz="([^"]+)"[^<>]*>)/g, (_, im, a) => im + söz(a))
  .replace(/data-etiket="([^"]+)"/g, (im, a) => `${im} aria-label="${söz(a)}"`);
const parça = {
  '/*{hurufat}*/\n/*{stil}*/': stil,
  '/*{hoparlor-isci}*/': bağla('okuyucu/hoparlor-isci.js', KÖK),
  '/*{oku-isci}*/': bağla('okuyucu/oku-isci.js', KÖK),
  '/*{gömülü}*/': gömülü,
  '/*{betik}*/': betik,
  '<!--{baş}-->': [
    `<title>${söz('sayfa.ad')}</title>`,
    `<meta name="description" content="${söz('sayfa.anlat')}">`,
  ].join('\n'),
};
for (const [yer, metin] of Object.entries(parça)) {
  if (!sayfa.includes(yer)) throw new Error(`index.html içinde ${yer} yok`);
  sayfa = sayfa.replace(yer, () => metin);
}
yaz('index.html', sayfa);
console.log(`${çıktı}\n  ${boylar.join('\n  ')}\n  görüntü: ${görüntüYolu} (${görüntü.length} bayt)`);
