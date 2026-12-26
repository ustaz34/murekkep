// Okuyucu sayfası gerçek bir tarayıcıda: bilgisayar kâğıttan da kâğıtsız da açılıyor mu, makinenin
// bütün aygıtları sayfaya bağlı mı? Sayfa geçici bir dizine, küçük bir deneme bilgisayarıyla
// (okuyucu/araclar/deneme.kalem) yapılır; o bilgisayar gördüğü her olayı günlüğüne yazar.
//
// Tarayıcı için Playwright ile Chromium gerekir; yoksa yalnız tarayıcısız sınamalar koşar. Safari
// ile Firefox'un motorları da denenebilir:  TARAYICI=webkit node --test testler/okuyucu.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { KÖK, sistemiDerle, dolapYap } from '../araclar/ortak.mjs';
import { görüntü as sistemGörüntüsü } from '../araclar/yap.mjs';
import { yaprakla, damlala } from '../js/yaprak-yaz.js';
import { Dolap, özet } from '../okuyucu/saklama.js';
import { TR, EN } from '../okuyucu/sozler.js';
import { pdfYap } from '../okuyucu/pdf.js';
import { Çevirici } from '../okuyucu/ornekleme.js';
import { bölümler, kâğıtBiçimi } from '../okuyucu/araclar/bas.mjs';
import { yapraklarıDiz } from '../okuyucu/kagit.js';
import { denemeGörüntüsü } from '../okuyucu/araclar/deneme.mjs';
import { kâğıdaDök, fotoğrafla } from './cekim.mjs';

const DİZİN = mkdtempSync(join(tmpdir(), 'murekkep-okuyucu-')), SİTE = join(DİZİN, 'site'), KAMERA = join(DİZİN, 'kamera.y4m');
const görüntü = denemeGörüntüsü(), biçim = kâğıtBiçimi();
// Kâğıttaki bilgisayar, sayfaya gömülü olandan ayırt edilsin diye birkaç bayt uzundur.
const kâğıttaki = Uint8Array.from([...görüntü, 1, 2, 3, 4]);

// ---------------------------------------------------------------- kâğıtlar ve fotoğraflar

// Yaprakları matbaanın dizdiği gibi ikişer ikişer dizer. → { en, boy, damlalar }
function bas(veri, { m, n, p, göze = 22, ara = 21, sol = 300, üst = 300, ...boy }, seçenek) {
  const S = 28 * m + 5, T = 28 * n + 5, damlalar = [];
  for (const y of yaprakla(veri, { m, n, p, ...seçenek })) {
    const d = damlala(y, { adim: göze, ox: sol + (y.no % 2 * (S + ara) - 0.5) * göze, oy: üst + ((y.no >> 1) * (T + ara) - 0.5) * göze, koyuluk: () => 128 });
    for (let i = 0; i < d.length; i += 3) damlalar.push([d[i], d[i + 1], d[i + 2]]);
  }
  return { en: 2 * sol + (2 * S + ara) * göze, boy: 2 * üst + (2 * T + ara) * göze, ...boy, damlalar };
}

// Gri resim → BMP dosyası (sıkıştırmasız olduğu için çabuk yazılır)
function bmp({ gri, en, boy }) {
  const satır = en + 3 & -4, b = Buffer.alloc(1078 + satır * boy);
  b.write('BM'); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(1078, 10);
  b.writeUInt32LE(40, 14); b.writeInt32LE(en, 18); b.writeInt32LE(-boy, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(8, 28);
  for (let i = 0; i < 256; i++) b.writeUInt32LE(i * 0x10101, 54 + 4 * i);
  for (let y = 0; y < boy; y++) b.set(gri.subarray(y * en, (y + 1) * en), 1078 + y * satır);
  return b;
}
const dosya = (foto, ad = 'kağıt') => ({ name: `${ad}.bmp`, mimeType: 'image/bmp', buffer: bmp(foto) });

// Aynı kâğıda birkaç bakış: kameranın yerine konan video
function video(kareler) {
  const { en, boy } = kareler[0], renksiz = Buffer.alloc(en * boy / 2, 128);
  return Buffer.concat([Buffer.from(`YUV4MPEG2 W${en} H${boy} F5:1 Ip A1:1 C420jpeg\n`), ...kareler.flatMap((k) => [Buffer.from('FRAME\n'), k.gri, renksiz])]);
}
const kırp = ({ gri, en, boy }, E, B) => { const g = new Uint8Array(E * B); for (let y = 0; y < B; y++) g.set(gri.subarray(y * en, y * en + E), y * E); return { gri: g, en: E, boy: B }; };

// ---------------------------------------------------------------- tarayıcısız

test('iki dilin sözlüğü denktir', () => {
  assert.deepEqual(Object.keys(EN).sort(), Object.keys(TR).sort());
  const boşluklar = (s) => (JSON.stringify(s).match(/\{\w+\}/g) ?? []).sort();
  for (const [ad, s] of Object.entries(TR)) {
    if (ad === 'içindekiler') continue;
    assert.deepEqual(boşluklar(EN[ad]), boşluklar(s), ad);
    if (Array.isArray(s)) assert.equal(EN[ad].length, s.length, ad);
  }
  assert.deepEqual(Object.keys(EN['içindekiler']), bölümler().map((b) => b.ad), 'İngilizce içindekiler defterinkiyle aynı değil');
});

test('ses hoparlörün hızına bozulmadan çevrilir', () => {
  for (const [hız, perde] of [[44100, 440], [48000, 440], [48000, 7000], [96000, 3000]]) {
    const ç = new Çevirici(hız), n = 22050, çıkış = new Float32Array(hız / 2);
    ç.ekle(Float32Array.from({ length: n }, (_, i) => 0.5 * Math.sin(2 * Math.PI * perde * i / 22050)));
    ç.doldur(çıkış);
    // Uçlar dışında, çıkan ses aynı sinüsün hoparlör hızındaki hâlidir.
    let hata = 0, güç = 0;
    for (let i = 2000; i < çıkış.length - 2000; i++) {
      const s = 0.5 * Math.sin(2 * Math.PI * perde * i / hız);
      hata += (çıkış[i] - s) ** 2;
      güç += s * s;
    }
    const db = 10 * Math.log10(güç / hata);
    assert.ok(db > 50, `${hız} Hz, ${perde} Hz: gürültüye oranı ${db.toFixed(1)} dB`);
  }
});

// PDF'in çizim komutlarını izler: damlaların kâğıttaki yeri ve çapı, milimetre olarak. Küçük
// damlalar üst üste iki dikdörtgen, büyükler dört eğriden birer dairedir (okuyucu/pdf.js).
function pdfOku(b) {
  const yazı = b.toString('latin1'), kutular = [...yazı.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)].map(([, e, y]) => [+e, +y]);
  const akışlar = [...yazı.matchAll(/\/Length (\d+) \/Filter \/FlateDecode >>\nstream\n/g)].map((e) => inflateSync(b.subarray(e.index + e[0].length, e.index + e[0].length + +e[1])).toString('latin1'));
  const mm = (v) => v * 25.4 / 72;
  return akışlar.map((metin, i) => {
    const damlalar = [], yığın = [], sayılar = [];
    let d = { a: 1, e: 1, x: 0, y: 0, renk: null }, sağ = 0, eğri = 0, dik = null;
    const koy = (x, y, çap) => damlalar.push([mm(d.x + d.a * x), mm(kutular[i][1] - d.y - d.e * y), mm(d.a * çap), d.renk]);
    for (const s of metin.split(/\s+/)) {
      const [a, b, c, e, x, y] = sayılar;
      if (s === 'q') yığın.push({ ...d });
      else if (s === 'Q') d = yığın.pop();
      else if (s === 'cm') d = { ...d, x: d.x + d.a * x, y: d.y + d.e * y, a: d.a * a, e: d.e * e };
      else if (s === 'g') d.renk = a;
      else if (s === 'm') { sağ = a; eğri = 0; }
      else if (s === 'c') { if (++eğri === 2) koy((sağ + x) / 2, 0, sağ - x); }        // yarım çemberin sonu
      else if (s === 're' && !dik) dik = [a, b, c, e];
      else if (s === 're') {
        const kesişim = c * dik[3];                                                    // ikisinin birleşimi, daire kadar
        assert.ok(Math.abs(a + c / 2 - dik[0] - dik[2] / 2) < 0.011, 'iki dikdörtgenin ortası bir değil');
        koy(a + c / 2, 0, 2 * Math.sqrt((c * e + dik[2] * dik[3] - kesişim) / Math.PI));
        dik = null;
      } else if (s && !Number.isNaN(+s)) { sayılar.push(+s); continue; }
      sayılar.length = 0;
    }
    return { en: mm(kutular[i][0]), boy: mm(kutular[i][1]), damlalar };
  });
}

function pdfDenk({ en, boy, damlalar }, beklenen) {
  assert.ok(Math.abs(en - beklenen.en / 100) < 0.01 && Math.abs(boy - beklenen.boy / 100) < 0.01, `kâğıt ${en} × ${boy} mm`);
  const sırala = (l) => l.sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2] || a[3] - b[3]);
  const çıkan = sırala(damlalar.map(([x, y, ç, renk]) => [+x.toFixed(2), +y.toFixed(2), ç, renk]));
  const basılan = sırala(beklenen.damlalar.map(([x, y, ç]) => [x / 100, y / 100, Math.abs(ç) / 100, ç > 0 ? 0 : 1]));
  assert.deepEqual(çıkan.map(([x, y, , renk]) => [x, y, renk]), basılan.map(([x, y, , renk]) => [x, y, renk]));
  çıkan.forEach(([, , ç], i) => assert.ok(Math.abs(ç - basılan[i][2]) < 0.004, `çap ${ç}, beklenen ${basılan[i][2]}`));
}

test('PDF, damlaları yerli yerine ve kendi çaplarında koyar', async () => {
  const k = { en: 21000, boy: 29700, damlalar: [[100, 200, 25], [20900, 29600, 5000], [20900, 29600, -3000], [20900, 29600, 40], [55, 200, 25], [54, 200, 6]] };
  pdfDenk(pdfOku(Buffer.from(await pdfYap([{ ...k, damlalar: Int32Array.from(k.damlalar.flat()) }])))[0], k);
});

// ---------------------------------------------------------------- tarayıcıda

const MOTOR = process.env.TARAYICI ?? 'chromium';
let motor = null, tarayıcı = null, sunucu = null, adres = null;
try {
  motor = createRequire(import.meta.url)('playwright')[MOTOR];
  tarayıcı = await motor.launch();
} catch { /* tarayıcı yok */ }
const seçenek = { skip: !tarayıcı && `Playwright ya da ${MOTOR} yok`, timeout: 240_000 };
const siteyiYap = (görüntü, yer) => execFileSync(process.execPath, [join(KÖK, 'araclar/site.mjs'), görüntü, '--pdf', join(DİZİN, 'deneme.pdf'), '--cikti', yer], { stdio: ['ignore', 'ignore', 'inherit'] });
const yalnız = (...motorlar) => ({ ...seçenek, skip: seçenek.skip || (!motorlar.includes(MOTOR) && `${MOTOR} ile denenemez`) });

if (tarayıcı) {
  writeFileSync(join(DİZİN, 'deneme.img'), görüntü);
  writeFileSync(join(DİZİN, 'deneme.pdf'), await pdfYap([{ en: 21000, boy: 29700, damlalar: Int32Array.of(10500, 14850, 1000) }]));
  siteyiYap(join(DİZİN, 'deneme.img'), SİTE);
  const TÜR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.pdf': 'application/pdf', '.webmanifest': 'application/manifest+json' };
  sunucu = http.createServer((i, y) => {
    const ad = new URL(i.url, 'http://x').pathname.replace(/\/$/, '/index.html');
    try { const b = readFileSync(join(SİTE, ad)); y.writeHead(200, { 'content-type': TÜR[extname(ad)] }); y.end(b); } catch { y.writeHead(404); y.end(); }
  });
  await new Promise((r) => { sunucu.listen(0, '127.0.0.1', r); });
  adres = `http://localhost:${sunucu.address().port}/`;
}
after(async () => {
  await tarayıcı?.close();
  sunucu?.close();
  rmSync(DİZİN, { recursive: true, force: true });
});

const TELEFON = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const günlük = (s) => s.evaluate(() => window.mürekkep.makine.bilgisayar.günlükMetni());

// Sayfayı açar, işi yapar, kapatır. Hiçbir hata yazılmamalı, dışarıya hiçbir istek gitmemelidir.
async function sayfada(iş, { yer = adres, hangi = tarayıcı, ...bağlam } = {}) {
  const b = await hangi.newContext({ viewport: { width: 1100, height: 900 }, locale: 'tr-TR', reducedMotion: 'reduce', ...bağlam }), s = await b.newPage();
  // Playwright'ın WebKit'inde kamera yoktur, sorulunca sayfa çöker.
  if (MOTOR === 'webkit') await s.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  const sorunlar = [];
  s.setDefaultTimeout(90_000);
  s.on('pageerror', (e) => sorunlar.push(e.stack));
  // Safari'nin motoru, dosya olarak açılan sayfanın kurulum bildirimini okumaz ve bunu söyler.
  s.on('console', (m) => { if (m.type() === 'error' && !(yer.startsWith('file:') && /Origin null/.test(m.text()))) sorunlar.push(m.text()); });
  s.on('request', (i) => { if (!/^(data:|blob:)/.test(i.url()) && !i.url().startsWith(yer.replace(/[^/]*$/, ''))) sorunlar.push(`dışarıya istek: ${i.url()}`); });
  try {
    await s.goto(yer);
    await s.waitForFunction(() => window.mürekkep);
    await iş(s, b);
    assert.deepEqual(sorunlar, []);
  } finally { await b.close(); }
}
const çalışınca = (s) => s.waitForFunction(() => window.mürekkep.makine.bilgisayar.çalışıyor && /getir/.test(window.mürekkep.makine.bilgisayar.günlükMetni()));
const dene = async (s) => { await s.click('[data-iş="dene"]'); await çalışınca(s); };
const yazılsın = (s, metin) => s.waitForFunction((m) => window.mürekkep.makine.bilgisayar.günlükMetni().includes(m), metin);
// Kâğıttan okunup saklanan bilgisayar
const okunan = (s) => s.evaluate(() => new Promise((r) => {
  indexedDB.open('murekkep').onsuccess = (e) => { e.target.result.transaction('saklanan').objectStore('saklanan').get('bilgisayar').onsuccess = (i) => r([...i.target.result]); };
}));

test('kâğıtsız açılır; tuşlar ve parmak makineye ulaşır', seçenek, () => sayfada(async (s) => {
  await dene(s);
  // ğ gibi tuşlar için Playwright'ın adı yoktur; olay elden verilir.
  const tuş = (tür, key, code, ek) => s.evaluate(([tür, o]) => document.activeElement.dispatchEvent(new KeyboardEvent(tür, { bubbles: true, cancelable: true, ...o })), [tür, { key, code, ...ek }]);
  for (const [h, yer] of [['ğ', 'BracketLeft'], ['ı', 'KeyI'], ['İ', 'Quote']]) { await tuş('keydown', h, yer); await tuş('keyup', h, yer); }
  await s.keyboard.press('ArrowLeft');
  await s.keyboard.press('Enter');
  // Ölü tuş: ^ ardından a, tarayıcıda â olur.
  await tuş('keydown', 'Dead', 'Digit3'); await tuş('keyup', 'Dead', 'Digit3');
  await tuş('keydown', 'a', 'KeyA');
  await s.keyboard.insertText('â');
  await tuş('keyup', 'a', 'KeyA');
  await yazılsın(s, 'bırak 226');
  assert.match(await günlük(s), /bas 240\nbırak 240\nbas 253\nbırak 253\nbas 221\nbırak 221\nbas 1\nbırak 1\nbas 10\nbırak 10\nbas 226\nbırak 226\n/);

  // Ekranın bilinen bir noktasına basılıp sürüklenir.
  const k = await s.locator('#makine canvas').boundingBox(), kat = k.width / 360, yer = (x, y) => [k.x + (x + 0.5) * kat, k.y + (y + 0.5) * kat];
  await s.mouse.move(...yer(100, 200));
  await s.mouse.down();
  await s.mouse.move(...yer(359, 511), { steps: 3 });
  await s.mouse.up();
  const kod = (x, y) => x << 12 | y;
  await yazılsın(s, 'kalk');
  const g = await günlük(s);
  assert.ok(g.includes(`değ ${kod(100, 200)}\n`) && g.includes(`kay ${kod(359, 511)}\nkalk ${kod(359, 511)}\n`), g);

  // Her makine noktası, tam sayıda aygıt noktasıdır.
  assert.equal(k.width % 360, 0);
  assert.equal(k.height, k.width * 512 / 360);
}));

test('Dur düğmesi programı keser; duran makine bunu söyler', seçenek, () => sayfada(async (s) => {
  await dene(s);
  await s.click('[data-araç="dur"]');
  await yazılsın(s, 'kesildi 1');
  await s.keyboard.press('Control+g');
  await s.waitForSelector('#durdu[open]');
  assert.match(await s.textContent('#durdu pre'), /dur 0/);
  await s.click('#durdu [data-iş="yeniden"]');
  await çalışınca(s);
  assert.doesNotMatch(await günlük(s), /kesildi/);
}));

test('ses hoparlöre doğru perdede ulaşır', yalnız('chromium'), () => sayfada(async (s) => {
  await dene(s);
  await s.evaluate(() => { const { ses } = window.mürekkep, a = window.dinleyen = ses.bağlam.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; ses.çıkış.connect(a); });
  await s.waitForFunction(() => window.mürekkep.ses.gönder);
  await s.keyboard.press('Control+s');
  const perde = await s.waitForFunction(() => {
    const a = window.dinleyen, g = new Float32Array(a.frequencyBinCount);
    a.getFloatFrequencyData(g);
    const i = g.indexOf(Math.max(...g));
    return g[i] > -40 && i * a.context.sampleRate / a.fftSize;
  }).then((h) => h.jsonValue());
  assert.ok(Math.abs(perde - 1307 * 22050 / 65536) < 8, `${perde} Hz`);
  assert.match(await günlük(s), /ses \d+/);
}));

test('ses düğmesi kapalıyken ne yapacağını söyler; kapalılık sonraki açılışa kalmaz', seçenek, () => sayfada(async (s) => {
  await dene(s);
  const düğme = s.locator('[data-araç="ses"]'), açık = () => s.evaluate(() => window.mürekkep.ses.açık);
  assert.equal(await açık(), true);
  await düğme.click();
  assert.equal(await düğme.textContent(), 'Sesi aç');
  assert.equal(await açık(), false);
  await s.reload();
  await s.waitForFunction(() => window.mürekkep);
  await dene(s);
  assert.equal(await düğme.textContent(), 'Ses');
  assert.equal(await açık(), true);
}));

test('dolap, sayfa kapanınca da durur', seçenek, () => sayfada(async (s) => {
  await dene(s);
  assert.match(await günlük(s), /getir 0\n/);
  await s.keyboard.press('Control+y');
  await yazılsın(s, 'sakla 1');
  await s.waitForTimeout(300);
  await s.reload();
  await s.waitForFunction(() => window.mürekkep);
  await dene(s);
  assert.match(await günlük(s), /getir 1000\n/);
}));

test('kâğıdın fotoğrafından açılır; örtülü yaprak ötekilerden dizilir', seçenek, () => sayfada(async (s) => {
  const yapraklar = yapraklarıDiz(kâğıttaki, biçim), damlalar = yapraklar.flatMap((d) => Array.from({ length: d.length / 3 }, (_, i) => d.slice(3 * i, 3 * i + 3)));
  // Sol üst yaprağın üstünde bir fincan duruyor.
  const kâğıt = kâğıdaDök({ en: 21000, boy: 29700, damlalar: [...damlalar, [5600, 9200, 7000], [5600, 9200, -6200]] }, 1050 / 100);
  await s.click('[data-iş="oku"]');
  await s.setInputFiles('#okuma .işler label input', [dosya(fotoğrafla(kâğıt))]);
  await çalışınca(s);
  assert.ok(Buffer.from(await okunan(s)).equals(Buffer.from(kâğıttaki)), 'okunan, kâğıttaki değil');
  const { m, n, göze, sol, üst } = biçim, S = 28 * m + 5, basılan = new Uint8Array(S * (28 * n + 5));
  for (let i = 36; i < yapraklar[0].length; i += 3) basılan[(yapraklar[0][i + 1] - üst) / göze * S + (yapraklar[0][i] - sol) / göze] = 1;
  const dizilen = Uint8Array.from(await s.evaluate(() => [...window.mürekkep.okuma.okunan.get(0).gözeler]));
  for (const { ad, x, y } of [{ ad: 'ortası', x: 100, y: 200 }, { ad: 'sağ altı', x: 300, y: 450 }]) for (let j = y; j < y + 20; j++) for (let i = x; i < x + 20; i++) {
    if (i % 28 > 4 || j % 28 > 4) assert.equal(dizilen[j * S + i], 1 + basılan[j * S + i], `yaprağın ${ad}: ${i}, ${j}`);
  }
}, { reducedMotion: 'no-preference' }));

test('eksik yapraklar başka bir fotoğrafla tamamlanır, dördüncüsü gerekmez', seçenek, () => sayfada(async (s) => {
  const kâğıt = kâğıdaDök(bas(kâğıttaki, { m: 9, n: 16, p: 48 }), 1050 / 100);
  await s.click('[data-iş="oku"]');
  await s.setInputFiles('#okuma .işler label input', [dosya(fotoğrafla(kâğıt, { kes: [0, 0, 1, 0.52] }))]);
  await s.waitForFunction((m) => document.querySelector('#okuma .söz').textContent === m, TR['okuma.yetmedi'].replace('{n}', '1'));
  await s.setInputFiles('#okuma .işler label input', [dosya(fotoğrafla(kâğıt, { kes: [0.5, 0.5, 0.5, 0.5], dönük: 3.1 }))]);
  await çalışınca(s);
  assert.ok(Buffer.from(await okunan(s)).equals(Buffer.from(kâğıttaki)), 'okunan, kâğıttaki değil');
}));

// Yaprakların boyu, sayfanın beklediği boylardan değildir: başkasının bastığı kâğıt da okunur.
test('kamera kâğıdı görünce bilgisayar açılır', yalnız('chromium'), async (t) => {
  const kâğıt = kâğıdaDök(bas(kâğıttaki, { m: 9, n: 16, p: 48 }), 1050 / 100);
  const kareler = [1, 2, 3].map((tohum) => { const f = fotoğrafla(kâğıt, { dönük: 0.01, yatık: 0.02, kum: 3, tohum }); return kırp(f, f.en & -4, f.boy & -4); });
  writeFileSync(KAMERA, video(kareler));
  const hangi = await motor.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${KAMERA}`] });
  t.after(() => hangi.close());
  await sayfada(async (s) => {
    await s.click('[data-iş="oku"]');
    await çalışınca(s);
    assert.ok(Buffer.from(await okunan(s)).equals(Buffer.from(kâğıttaki)), 'okunan, kâğıttaki değil');
    assert.equal(await s.evaluate(() => document.querySelector('#okuma video').srcObject), null, 'kamera açık kaldı');
  }, { hangi, ...TELEFON });
});

test('makine ek yaprak isteyince okunur; vazgeçilince boş döner', seçenek, () => sayfada(async (s) => {
  await dene(s);
  await s.keyboard.press('Control+o');
  await s.click('#okuma [data-iş="vazgeç"]');
  await yazılsın(s, 'tara 0');
  const veri = new Uint8Array(3000).map((_, i) => i * 2654435761 >>> 24), toplam = veri.reduce((t, v) => Math.imul(t, 31) + v | 0, 0);
  await s.keyboard.press('Control+o');
  await s.waitForSelector('#okuma:not([hidden])');
  await s.setInputFiles('#okuma .işler label input', [dosya(fotoğrafla(kâğıdaDök(bas(veri, { m: 6, n: 8, p: 48 }, { tur: 1, eslik: 0 }), 1100 / 100)))]);
  await yazılsın(s, 'tara 3000');
  await yazılsın(s, `toplam ${toplam}\n`);
}));

test('matbaadan çıkan kâğıt PDF olarak iner', seçenek, () => sayfada(async (s) => {
  await dene(s);
  await s.keyboard.press('Control+b');
  await s.waitForSelector('#baskı[open]');
  const [inen] = await Promise.all([s.waitForEvent('download'), s.click('#baskı [data-iş="indir"]')]);
  const damlalar = [[5250, 7425, 5000], [5250, 7425, -3000], [5250, 7425, 1000]];
  for (let i = 0; i < 100; i++) damlalar.push([500 + i % 10 * 1055, 500 + (i / 10 | 0) * 1536, 100 + i]);
  const yüzler = pdfOku(readFileSync(await inen.path()));
  assert.equal(yüzler.length, 1);
  pdfDenk(yüzler[0], { en: 10500, boy: 14850, damlalar });
}));

test('telefonda klavye açılır, ekranın görünen satırlarını söyler', yalnız('chromium', 'webkit'), () => sayfada(async (s) => {
  await dene(s);
  await s.evaluate(() => window.mürekkep.makine.bilgisayar.olay(7, 'k'.charCodeAt()));
  await s.waitForSelector('.klavye.açık');
  await yazılsın(s, 'satır');
  const satır = +(await günlük(s)).match(/satır (\d+)/)[1];
  await s.waitForTimeout(400);
  const ekran = await s.locator('#makine canvas').boundingBox(), klavye = await s.locator('.klavye').boundingBox();
  assert.ok(satır > 300 && ekran.y + satır * ekran.height / 512 <= klavye.y + 1, `${satır} satır`);
  const bas = (seç) => s.locator(`.klavye .göz${seç}`).tap();
  await bas('[data-iş="üst"]'); await bas('[data-harf="ş"]'); await bas('[data-harf="ş"]');
  await bas('[data-iş="işaret"]'); await bas('[data-harf="{"]');
  await bas('[data-iş="denetim"]'); await bas('[data-iş="harf"]'); await bas('[data-harf="a"]');
  await s.waitForSelector('.klavye:not(.açık)', { state: 'attached' });
  await yazılsın(s, 'satır 512');
  assert.match(await günlük(s), /bas 222\nbırak 222\nbas 254\nbırak 254\nbas 123\nbırak 123\nsatır 512/);
  // Aygıt sağa 10, öne 20 derece eğilince
  await s.evaluate(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { alpha: 0, beta: -20, gamma: 10 })));
  await yazılsın(s, `eğ ${100 + 2048 << 12 | 200 + 2048}\n`);
}, TELEFON));

// Kâğıttaki sistemin kendisi birkaç yüz milyon komutta uyanır. Bu sınama, okuyucunun görüntünün
// başındaki sözcüklerden (kaynak/tohum.kalem) ne beklediğini de tutar: cetvel onlara göre iner.
test('sistem uyanırken ne kadarının açıldığı görünür; vazgeçilir, yeniden başlanır', seçenek, () => {
  const yer = join(DİZİN, 'sistem'), g = join(DİZİN, 'sistem.img');
  writeFileSync(g, sistemGörüntüsü(sistemiDerle({ sessiz: true })));
  siteyiYap(g, yer);
  return sayfada(async (s) => {
    const durum = () => s.evaluate(() => { const { bilgisayar: b } = window.mürekkep.makine, açık = (y) => !document.querySelector(y).hidden; return { açılan: b.açılan, uyanık: b.uyanık, çalışıyor: b.çalışıyor, kapak: açık('#kapak'), makine: açık('#makine'), sürdür: açık('[data-iş="sürdür"]') }; });
    const uyanınca = () => s.waitForFunction(() => window.mürekkep.makine.bilgisayar.çalışıyor && !document.querySelector('#geçiş'));
    await s.click('[data-iş="dene"]');
    await s.waitForFunction(() => window.mürekkep.makine.bilgisayar.açılan > 0.05);
    assert.match(await s.textContent('.cetvel'), new RegExp(TR['geçiş.derliyor']));
    await s.goBack();
    await s.waitForSelector('#geçiş', { state: 'detached' });
    const { açılan, ...kapakta } = await durum();
    assert.ok(açılan < 0.9);
    assert.deepEqual(kapakta, { uyanık: false, çalışıyor: false, kapak: true, makine: false, sürdür: false });
    // Bu kez sonuna kadar: açılan pay hiç geri gitmez, sonunda bire varır.
    await s.evaluate(() => { window.paylar = []; setInterval(() => window.paylar.push(window.mürekkep.makine.bilgisayar.açılan), 20); });
    await s.click('[data-iş="dene"]');
    await uyanınca();
    // Baştaki değerler önceki açılıştan kalmış olabilir; yenisi ilk düşüşte başlar.
    const paylar = (await s.evaluate(() => window.paylar)).filter((p, i, l) => i >= l.findIndex((q, j) => j && q < l[j - 1]));
    assert.ok(paylar.every((p, i) => !i || p >= paylar[i - 1]) && paylar.at(-1) > 0.95 && new Set(paylar).size > 5, paylar.join(' '));
    await s.click('[data-araç="diğer"]');
    await s.click('#diğer [data-iş="yeniden"]');
    await s.waitForFunction(() => !window.mürekkep.makine.bilgisayar.uyanık);
    await uyanınca();
    assert.ok((await durum()).uyanık);
  }, { yer: `file://${yer}/index.html` });
});

test('internetsiz de açılır', seçenek, () => sayfada(async (s, b) => {
  await s.evaluate(async () => { const k = await navigator.serviceWorker.ready; while (k.active.state !== 'activated') await new Promise((r) => { setTimeout(r, 50); }); });
  const saklanan = await s.evaluate(async () => { const [ad] = await caches.keys(); return (await (await caches.open(ad)).keys()).map((i) => new URL(i.url).pathname); });
  for (const ad of ['/', '/manifest.webmanifest', '/ikon-512.png']) assert.ok(saklanan.includes(ad), `${ad} saklanmamış`);
  // Kâğıt, ilk istendiğinde saklanır. Sayfanın kendisi hiçbir yere bağlanamaz; komşusu bağlanır.
  const komşu = await b.newPage();
  await komşu.goto(`${adres}ikon-512.png`);
  const kâğıt = () => komşu.evaluate(() => fetch('murekkep.pdf').then(async (y) => (await y.arrayBuffer()).byteLength, () => 0));
  assert.ok(!saklanan.includes('/murekkep.pdf') && await kâğıt() > 500);
  await s.waitForFunction(async () => { const [ad] = await caches.keys(); return (await caches.open(ad)).match('murekkep.pdf'); });
  // Sunucu kapanınca internet de gitmiş sayılır.
  const { port } = sunucu.address();
  await new Promise((r) => { sunucu.close(r); sunucu.closeAllConnections(); });
  try {
    assert.ok(await kâğıt() > 500);
    await s.reload();
    await s.waitForFunction(() => window.mürekkep);
    await dene(s);
  } finally { await new Promise((r) => { sunucu.listen(port, '127.0.0.1', r); }); }
}));

test('dosya olarak açılır; dili değişir; olağan geçişle de makineye varır', seçenek, () => sayfada(async (s) => {
  assert.equal(await s.textContent('[data-iş="dene"]'), TR['kapak.dene']);
  await s.click('[data-iş="dil"]');
  assert.equal(await s.textContent('[data-iş="dene"]'), EN['kapak.dene']);
  assert.equal(await s.getAttribute('html', 'lang'), 'en');
  await dene(s);
  await s.waitForSelector('#geçiş', { state: 'detached' });
}, { yer: `file://${SİTE}/index.html`, reducedMotion: 'no-preference' }));

test("sayfanın eskiden verdiği akıl kalkar, okurun dokunduğu ve öğrettikleri kalır", () => {
  const eski = new Uint8Array(500).fill(65), defter = new Uint8Array(33).fill(66), d = new Dolap();
  d.sakla = (v) => { d.veri = v; return true; };
  const kur = (akıl) => { d.veri = dolapYap({ mektup: new Uint8Array(10).fill(67), akıl, 'meddah defteri': defter }); };
  kur(eski);
  assert.ok(d.eskiyseKaldır('akıl', [özet(eski)]));
  assert.deepEqual(d.veri, dolapYap({ mektup: new Uint8Array(10).fill(67), 'meddah defteri': defter }));
  const değişmiş = eski.slice(); değişmiş[7]++;
  kur(değişmiş);
  assert.ok(!d.eskiyseKaldır('akıl', [özet(eski)]) && d.içinde('akıl'));
});
