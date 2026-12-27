#!/usr/bin/env node
// Okuyucuyu yapar: her şeyi içinde taşıyan tek bir HTML dosyası ve çevresindeki birkaç küçük dosya.
//
//   node araclar/site.mjs [görüntü]            olağanı yapim/murekkep.img, yoksa yapim/ham.img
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
import { KÖK, meddahınAklı, yaprağınaKoy } from './ortak.mjs';
import { metne } from '../js/harfler.js';
import { TR } from '../okuyucu/sozler.js';
import { özet } from '../okuyucu/saklama.js';
import { pdfYap } from '../okuyucu/pdf.js';
import { bağla } from '../okuyucu/araclar/bagla.mjs';
import { baskılar, zeyilBas } from './zeyil.mjs';
import { bastır, bölümler, kâğıtBiçimi, önYüz, damlalarıSıkıştır } from '../okuyucu/araclar/bas.mjs';
import { hurufatOku, yazıTipi, SİMGE } from '../okuyucu/araclar/hurufat.mjs';
import { sekmeSimgesi, uygulamaSimgesi } from '../okuyucu/araclar/resim.mjs';

const seçenek = {}, düz = [];
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) seçenek[a.slice(2)] = process.argv[++i]; else düz.push(a);
}
const görüntüYolu = düz[0] ? resolve(düz[0]) : ['murekkep', 'ham'].map((a) => join(KÖK, `yapim/${a}.img`)).find(existsSync);
if (!görüntüYolu) { console.error('Sayfaya gömülecek görüntü yok. Önce: node araclar/yap.mjs'); process.exit(1); }
const görüntü = readFileSync(görüntüYolu), çıktı = resolve(seçenek.cikti ?? join(KÖK, 'yapim/site'));
const kâğıttakiAdres = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8').match(/^Adres = "(.+)"/m)?.[1];
const adres = (seçenek.adres ?? `https://${kâğıttakiAdres}`).replace(/\/?$/, '/');
const [, kullanıcı, ad] = adres.match(/^https:\/\/([^.]+)\.github\.io\/([^/]*)/) ?? [];
const depo = seçenek.depo ?? (kullanıcı ? `https://github.com/${kullanıcı}/${ad || `${kullanıcı}.github.io`}` : adres);
const oku = (a) => readFileSync(join(KÖK, 'okuyucu', a), 'utf8');
mkdirSync(çıktı, { recursive: true });
const yazılan = new Map(), yaz = (ad, içerik) => { writeFileSync(join(çıktı, ad), içerik); yazılan.set(ad, Buffer.from(içerik)); };

// ---------------------------------------------------------------- kâğıt

// Yazdırılan kâğıt son baskıdır. Ondan sonra bir şey değiştiyse yenisi basılmaz, zeyili basılır.
const baskı = görüntü.length < 200000 ? baskılar().findLast((b) => b.görüntü) : null, kâğıttaki = baskı?.görüntü ?? görüntü;
const zeyil = baskı && zeyilBas(baskı);
if (zeyil) yaz('zeyil.pdf', await pdfYap([{ ...zeyil, damlalar: Int32Array.from(zeyil.damlalar.flat()) }]));

// Kâğıdı makinenin kendisi basar. Üstündeki yazılar, kapaktaki kâğıda da konmak üzere saklanır.
const biçim = kâğıtBiçimi(), ÜSTLÜK = join(KÖK, 'okuyucu/ustluk.txt');
let üstlük = existsSync(ÜSTLÜK) ? readFileSync(ÜSTLÜK, 'utf8') : '';
if (seçenek.pdf && üstlük) yaz('murekkep.pdf', readFileSync(seçenek.pdf));
else {
  let ön, arka;
  try { [ön, arka] = bastır(kâğıttaki); } catch (e) {
    console.error(`Kâğıt basılamadı: ${e.message}\nYazdırılacak kâğıt hazırsa --pdf ile verilebilir.`);
    process.exit(1);
  }
  const yüz = önYüz(ön, kâğıttaki, biçim);
  üstlük = damlalarıSıkıştır(yüz.üstlük);
  writeFileSync(ÜSTLÜK, üstlük);
  yaz('murekkep.pdf', seçenek.pdf ? readFileSync(seçenek.pdf)
    : await pdfYap([{ ...ön, damlalar: yüz.damlalar }, arka].map((y) => ({ ...y, damlalar: Int32Array.from(y.damlalar.flat()) }))));
}

// ---------------------------------------------------------------- sayfa

const yazılar = hurufatOku(join(KÖK, 'kaynak/hurufat.kalem')), harfler = [];
for (let k = 1; k < 256; k++) harfler.push(k < 32 ? [SİMGE + k, k] : [metne([k]).codePointAt(0), k]);
const hurufat = [['Defter', {}], ['Defter', { eğik: true }], ['Defter', { kalın: true }], ['Daktilo', {}]].map(([a, b]) =>
  `@font-face { font-family: ${a}; font-weight: ${b.kalın ? 700 : 400}; font-style: ${b.eğik ? 'italic' : 'normal'}; src: url(data:font/woff;base64,${yazıTipi(a, yazılar[a], harfler, b).toString('base64')}) format('woff'); }`).join('\n');

// Meddah'ın kâğıdın arkasındaki yaprağı, matbaanın paketlediği gibi
const akıl = yaprağınaKoy('akıl', meddahınAklı());

const sıkı = görüntü.length > 200000;
const kodla = (b) => (sıkı ? deflateRawSync(b, { level: 9 }) : b).toString('base64');
const hat = readFileSync(join(KÖK, 'veri/hat/hat.txt'), 'utf8').replace(/^#.*\n/gm, '');

const kaçış = (s) => s.replace(/[&<>"]/g, (h) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[h]);
const söz = (a) => { if (typeof TR[a] !== 'string') throw new Error(`sözlükte yok: ${a}`); return kaçış(TR[a]); };

// Şablonu doldurur: sözleri Türkçe yazar; biçemleri, betikleri ve veriyi içine koyar.
// dosya: hem şablonun hem çıkan sayfanın adı; adı ve özeti: sözlükteki yerleri
function sayfaYap(dosya, { adı, özeti, biçemler, betik, işçiler, gömülü }) {
  const burası = adres + (dosya === 'index.html' ? '' : dosya);
  let sayfa = oku(dosya)
    .replaceAll('{pdf}', 'murekkep.pdf').replaceAll('{depo}', kaçış(depo))
    .replace(/(<[^<>]*\bdata-söz="([^"]+)"[^<>]*>)/g, (_, im, a) => im + söz(a))
    .replace(/data-etiket="([^"]+)"/g, (im, a) => `${im} aria-label="${söz(a)}"`);
  const parça = {
    '/*{hurufat}*/\n/*{stil}*/': [hurufat, ...biçemler.map(oku)].join('\n'),
    ...Object.fromEntries(işçiler.map((a) => [`/*{${a}}*/`, bağla(`okuyucu/${a}.js`, KÖK)])),
    '/*{gömülü}*/': JSON.stringify(gömülü).replaceAll('<', '\\u003c'),
    '/*{betik}*/': bağla(`okuyucu/${betik}.js`, KÖK),
    '<!--{baş}-->': `<meta http-equiv="Content-Security-Policy" content="{izinler}">
<title>${söz(adı)}</title>
<meta name="description" content="${söz(özeti)}">
<meta name="theme-color" content="#f7f2e7">
<link rel="canonical" href="${kaçış(burası)}">
<link rel="icon" type="image/png" href="data:image/png;base64,${sekmeSimgesi().toString('base64')}">
<link rel="apple-touch-icon" href="ikon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Mürekkep">
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:url" content="${kaçış(burası)}">
<meta property="og:title" content="${söz(adı)}">
<meta property="og:description" content="${söz(özeti)}">
<meta property="og:image" content="${kaçış(adres)}paylasim.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${söz('kapak.kâğıt')}">
<meta name="twitter:card" content="summary_large_image">`,
  };
  for (const [yer, metin] of Object.entries(parça)) {
    if (!sayfa.includes(yer)) throw new Error(`${dosya} içinde ${yer} yok`);
    sayfa = sayfa.replace(yer, () => metin);
  }
  // Sayfanın neye izni olduğu: yalnız kendi içindeki betik ve biçem çalışır, hiçbir yere
  // bağlanamaz. blob: adresleri sayfanın kendi ürettikleridir (işçiler, fotoğraflar, PDF).
  const özet = (im) => `'sha256-${createHash('sha256').update(sayfa.match(new RegExp(`<${im}>([^]*?)</${im}>`))[1]).digest('base64')}'`;
  sayfa = sayfa.replace('{izinler}', () => [
    "default-src 'none'", `script-src ${özet('script')} 'wasm-unsafe-eval' blob:`, "worker-src blob: 'self'", `style-src ${özet('style')}`,
    "img-src 'self' data: blob:", 'font-src data:', 'frame-src blob:', 'object-src blob:', "manifest-src 'self'", "base-uri 'none'", "form-action 'none'",
  ].join('; '));
  yaz(dosya, sayfa);
}

sayfaYap('index.html', {
  adı: 'sayfa.ad', özeti: 'sayfa.anlat', biçemler: ['stil.css'], betik: 'ana', işçiler: ['hoparlor-isci', 'oku-isci'],
  gömülü: { baskılar: baskılar().map(({ ad, öz }) => ({ ad, öz, zeyil: !!zeyil && öz === baskı.öz })), görüntü: kodla(görüntü), sıkı, akıl: akıl.toString('base64'), akılÖzeti: özet(meddahınAklı()), wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'), hat, biçim, üstlük, bölümler: bölümler().map(({ ad, ne }) => [ad, ne.replaceAll("'", '’')]) },
});
// Geliştirirken gömülen ham görüntü kâğıda sığmaz, röntgeni de çekilemez.
if (!sıkı) sayfaYap('rontgen.html', {
  adı: 'röntgen.sayfa', özeti: 'röntgen.anlat', biçemler: ['stil.css', 'rontgen.css'], betik: 'rontgen', işçiler: ['rontgen-isci'],
  gömülü: { görüntü: kodla(görüntü), hat, biçim, üstlük, ilk: { x: 625, y: 80 } },
});

// ---------------------------------------------------------------- çevresi

for (const n of [180, 192, 512]) yaz(`ikon-${n}.png`, uygulamaSimgesi(n));
yaz('paylasim.png', readFileSync(join(KÖK, 'okuyucu/paylasim.png')));
yaz('manifest.webmanifest', JSON.stringify({
  name: 'Mürekkep', short_name: 'Mürekkep', description: TR['sayfa.anlat'], lang: 'tr', dir: 'ltr',
  id: './', start_url: './', scope: './', display: 'standalone', background_color: '#f7f2e7', theme_color: '#f7f2e7',
  icons: [192, 512].flatMap((n) => ['any', 'maskable'].map((purpose) => ({ src: `ikon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose }))),
}, null, 1));
// Çevrimdışı saklananlar: paylaşım resmi dışında hepsi. Sürüm, içeriklerinin özetidir.
const saklanan = [...yazılan].filter(([ad]) => ad !== 'paylasim.png'), sürüm = createHash('sha256'), İSTENİNCE = ['murekkep.pdf', ...(zeyil ? ['zeyil.pdf'] : [])];
for (const [ad, içerik] of saklanan) sürüm.update(ad).update(içerik);
const liste = (l) => l.map((ad) => `'${ad === 'index.html' ? './' : ad}'`).join(', ');
yaz('cevrimdisi.js', oku('cevrimdisi.js').replace('{sürüm}', sürüm.digest('hex').slice(0, 12))
  .replace("'{dosyalar}'", liste(saklanan.map(([ad]) => ad).filter((ad) => !İSTENİNCE.includes(ad)))).replace("'{istenince}'", liste(İSTENİNCE)));
yaz('.nojekyll', '');

console.log(`${çıktı}  (görüntü: ${görüntüYolu}, ${görüntü.length} bayt)`);
for (const [ad, içerik] of yazılan) console.log(`  ${ad.padEnd(22)} ${(içerik.length / 1024).toFixed(1).padStart(7)} KB`);
