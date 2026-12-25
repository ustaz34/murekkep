// Kılavuzdaki programların ve örneklerin hepsi, okur onlara dokunmuş gibi, bütün sistemin üstünde
// derlenip çalıştırılır: makine durmamalı, sayfaya bir şey çizilmeli, başlıktaki oka dokununca
// çıkılabilmeli. Kitabın kendisi de baştan sona çevrilir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basename, join } from 'node:path';
import { KÖK, sıra, kaynağıOku, sistemiDerle, dolapYap, ekranBit, Başsız } from '../araclar/ortak.mjs';
import { bayta, metne } from '../js/harfler.js';

const kaynak = (ad) => kaynağıOku(join(KÖK, 'kaynak', ad));
const EN = 360, BAŞLIK = 23, ÇUBUK = 486;

// ---------------------------------------------------------------------- düzenek

// Bütün sistem; açılışta içindekiler yerine verilen iş döner durur.
function sistem(iş, ekMetin) {
  const var_ = sıra().sistem.map(({ yol }) => basename(yol));
  const ek = ['katip.kalem', 'okuma.kalem'].filter((d) => !var_.includes(d)).map((d) => join(KÖK, 'kaynak', d));
  const { metin } = sistemiDerle({ sessiz: true, ek, ekMetin });
  return { metin: metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + `döngü: Boş = Taban; ${iş}()\n` };
}

// Dolaptaki "sınanan" dosyasını çalıştırır, çıkınca günlüğe "çıktı" yazar. Dosya derlenmezse
// günlüğe nedenini yazıp makineyi durdurur.
const SINAYAN = sistem('sına', `
iş günlüğe(m): döngü m{0}: aygıt(10, m{0}); m += 1
iş sına()
    d = dosya("sınanan")
    eğer çalıştır(d[D_METİN], d[D_BOY]) >= 0: günlüğe(TAMPONLAR); aygıt(0)
    günlüğe("çıktı")
    döngü Tutuyor: kare()`);

const kur = (program, dosyalar = {}) => new Başsız(SINAYAN, { saklanan: dolapYap({ sınanan: bayta(program), ...dosyalar }) });
const günlük = (b) => metne(b.günlük);
const sayfa = (b) => ekranBit(b.makine.bayt, b.adres).subarray(BAŞLIK * EN, ÇUBUK * EN);
const mürekkep = (b) => sayfa(b).reduce((n, v) => n + v, 0);
// (assert.deepEqual, tutmayan iki sayfayı nokta nokta karşılaştırıp bütün belleği yer.)
const aynı = (a, b, ileti) => assert.ok(Buffer.compare(a, b) === 0, ileti ?? 'iki sayfa aynı değil');

// Programı, senaryodaki okurla birlikte çalıştırır; sayfanın son hâlini ve sesini döndürür.
function koştur(ad, program, senaryo) {
  const b = kur(program);
  b.sesKaydı = true;
  b.senaryo(senaryo);
  assert.equal(günlük(b), '', `${ad} çalışmadı`);
  const son = { sayfa: sayfa(b), sesli: b.sesler.some((p) => p.some((v) => v)) };
  assert.ok(mürekkep(b) > 60, `${ad} sayfaya bir şey çizmedi`);
  const [, ...kareler] = b.komutlar;                       // ilki sistemin açılışıdır
  const ortalama = kareler.reduce((n, k) => n + k, 0) / kareler.length;
  assert.ok(ortalama < 1.5e6 && Math.max(...kareler) < 4e6, `${ad} bir telefon için ağır: ${ortalama | 0}`);
  b.senaryo('dokun 40 10; bekle 5');
  assert.match(günlük(b), /çıktı/, `${ad} programından çıkılamıyor`);
  return son;
}

// ---------------------------------------------------------------------- kılavuzdaki programlar

const KILAVUZ = kaynak('kilavuz.txt');
const PROGRAMLAR = new Map([...KILAVUZ.matchAll(/^ {4}# (.*)\n(?: {4}.*\n|\n(?= {4}))*/gm)].map((e) => [e[1], e[0].replace(/^ {4}/gm, '')]));

// Okurun yapması gereken bir şey varsa
const OKUR = {
  Tanışma: 'yaz Ayşegül; tuş giriş; bekle 30',
  Fırça: 'bas 80 200; sürükle 280 320 20; kaldır',
  Meraklı: 'bas 300 100; bekle 5; kaldır; bekle 5',
  Kanun: 'bas 5 200; sürükle 355 220 24; kaldır; bekle 5',
  Yağmur: 'bekle 200',
};

// Metnin söylediği sonuç: bu satırlar da sayfada aynı izi bırakmalı.
const satırSayısı = (metin) => metin.replace(/^#: .*\n/gm, '').split('\n').length - 1;
const SONUÇ = {
  Satranç: () => 'yazı(Daktilo, 0)\n' + Array.from({ length: 33 }, (_, k) => `yaz "${k + 1}. karede ${2 ** k | 0} buğday"`).join('\n'),
  Kedi: () => [8, 7, 6, 5, 4, 3, 2, 1, 0].map((c) => `yaz "Dört ayak üstüne! Kalan can: ${c}"`).join('\n'),
  Bugün: () => 'hat("salı", 40, 270, 44)',                   // sınama makinesinde 22 Aralık 2026
  Ayna: () => 'yaz "Anastas mum satsana"\nyaz "anastas mum satsanA"',
  Sayaç: () => 'yaz "Bu programı 1 kez çalıştırdın."',
  'Kaç satır': (program) => {
    const n = [SINAYAN.metin, ...sıra().dolap.map(({ yol }) => kaynağıOku(yol)), program].reduce((a, m) => a + satırSayısı(m), 0);
    return `yaz "Dolapta ${n} satır yazı var."`;
  },
  Elle: () => 'yaz "12 kere 12, 144 eder."',
};

test('kılavuzda çalışacak program var, hepsi çerçevesine sığıyor', () => {
  assert.ok(PROGRAMLAR.size >= 15);
  for (const ad of [...Object.keys(OKUR), ...Object.keys(SONUÇ)]) assert.ok(PROGRAMLAR.has(ad), `kılavuzda ${ad} yok`);
  for (const satır of KILAVUZ.split('\n')) assert.ok([...satır].length <= (satır.startsWith('    ') ? 54 : 58), `uzun satır: ${satır}`);
});

for (const [ad, program] of PROGRAMLAR) test(`kılavuz: ${ad}`, () => {
  const { sayfa, sesli } = koştur(ad, program, OKUR[ad] ?? 'bekle 3');
  if (SONUÇ[ad]) aynı(sayfa, koştur(ad, SONUÇ[ad](program), 'bekle 3').sayfa, `${ad} beklenen sonucu vermedi`);
  if (/\bnota\(/.test(program)) assert.ok(sesli, `${ad} sessiz`);
});

test('kılavuz: cep sözlüğünde yazan her şey gerçekten var', () => {
  const satırlar = KILAVUZ.split('= Cep Sözlüğü')[1].split('\n').filter((s) => s.startsWith('    ')).map((s) => s.slice(4, 30).trimEnd());
  assert.ok(satırlar.length > 16);
  const program = satırlar.map((s, i) => {                     // her satır kendi işinde
    const gövde = /^(yaz|döngü) /.test(s) ? [s]
      : s.startsWith('çık') ? s.split(', ').map((deyim) => `döngü k = 0 .. 2: ${deyim}`) : [`yaz ${s},`];
    return `iş söz${i}(x, y, en, boy, r, x0, y0, x1, y1, n, a, b, ad)\n${gövde.map((g) => `    ${g}\n`).join('')}`
      + `söz${i}(99, 99, 40, 40, 20, 50, 50, 90, 90, 9, 3, 2, "a")\n`;
  });
  koştur('sözlük', program.join(''), 'bekle 3');
});

test('kılavuz: Sayaç, kaldığı yerden sayar', () => {
  const b = kur(PROGRAMLAR.get('Sayaç'));
  b.senaryo('bekle 3; dokun 180 300; bekle 5; dokun 180 300; bekle 5');
  aynı(sayfa(b), koştur('', 'yaz "Bu programı 3 kez çalıştırdın."\n', 'bekle 3').sayfa);
});

// ---------------------------------------------------------------------- örnekler

const ÖRNEK = {
  merhaba: 'yaz Ayşe; tuş giriş; bekle 200; bas 180 250; sürükle 100 200 20; kaldır; bekle 20',
  yılan: 'bekle 170; tuş aşağı; bekle 30; tuş sağ; bekle 30; bas 60 400; bekle 40; kaldır',
  ağaç: 'bekle 90; dokun 100 480; bekle 40',
  kilim: 'bekle 90; dokun 180 200; bekle 90',
  ebru: 'bas 180 200; bekle 20; kaldır; bas 100 300; bekle 20; sürükle 260 260 20; kaldır; bekle 5',
  kum: 'bekle 40; bas 180 60; sürükle 240 80 30; kaldır; tut sağ; bekle 30; bırak sağ',
  yaşam: 'bekle 130; bas 100 200; sürükle 260 300 20; kaldır; bekle 20',
  mandelbrot: 'bekle 30; dokun 200 200; bekle 40; tuş sağ; bekle 20',
  saat: 'bekle 90',
};
const örnekler = sıra().dolap.filter(({ yol }) => yol.includes('ornekler'));

for (const { yol, ad } of örnekler) test(`örnek: ${ad}`, () => {
  const program = kaynağıOku(yol);
  assert.match(program, /^# [^:\n]+: [^.]+\./, 'Örnekler sayfası adı ve açıklamayı ilk cümleden okur');
  for (const satır of program.split('\n')) assert.ok([...satır].length <= 58, `Kâtip'in sayfasına sığmıyor: ${satır}`);
  koştur(ad, program, ÖRNEK[ad] ?? 'bekle 90');
});

test('yaşam: 32 hücreyi birden toplamak, tek tek saymakla aynı kuşağı verir', () => {
  const { yol } = örnekler.find(({ ad }) => ad === 'yaşam'), b = kur(kaynağıOku(yol));
  const hücreler = () => Uint8Array.from({ length: 384 * 512 }, (_, i) => b.makine.bayt[b.adres + (i >> 3)] >> (i & 7) & 1);
  b.senaryo('bekle 140');
  const önce = hücreler(); b.kareYürüt(); const sonra = hücreler();
  let yanlış = 0, canlı = 0;
  for (let i = BAŞLIK * 384; i < 511 * 384; i++) {
    let n = 0;
    for (const j of [-385, -384, -383, -1, 1, 383, 384, 385]) n += önce[i + j];
    yanlış += sonra[i] !== +(n === 3 || n === 2 && önce[i] === 1);
    canlı += sonra[i];
  }
  assert.ok(canlı > 1000, `yalnızca ${canlı} hücre canlı`);
  assert.equal(yanlış, 0);
});

// ---------------------------------------------------------------------- kitap

const çevir = (b, tuş) => b.senaryo(`tuş ${tuş}; bekle 190`);    // yaprak döner, başlık yazılır

test('kılavuz baştan sona ve geri çevrilir, her bölüm tek sayfadır, kaldığı yer unutulmaz', () => {
  const b = new Başsız(sistem('kılavuz', ''), {});
  b.senaryo('bekle 190');
  const sayfalar = [sayfa(b)];
  for (;;) {
    çevir(b, 'sağ');
    const yeni = sayfa(b);
    if (Buffer.compare(yeni, sayfalar.at(-1)) === 0) break;
    assert.ok(mürekkep(b) > 1000, `${sayfalar.length + 1}. sayfa boş`);
    sayfalar.push(yeni);
  }
  assert.equal(sayfalar.length, [...KILAVUZ.matchAll(/^= /gm)].length, 'bir bölüm sayfasından taşıyor');
  for (let s = sayfalar.length - 1; s--;) {
    çevir(b, 'sol');
    aynı(sayfa(b), sayfalar[s], `geri dönünce ${s + 1}. sayfa aynı değil`);
  }
  b.senaryo('dokun 170 440; bekle 190');                       // ilk sayfadaki listenin son satırları
  const açılan = sayfalar.findIndex((s) => Buffer.compare(s, sayfa(b)) === 0);
  assert.ok(açılan > sayfalar.length - 4, 'listeden bölüme gidilemedi');
  b.senaryo('dokun 40 10; bekle 190');                         // çık, yeniden aç
  aynı(sayfa(b), sayfalar[açılan], 'kaldığı sayfadan açılmadı');
});

test('sabırsız okur: yaprak dönerken yenisi istenir, çekilir, bırakılır, çıkılır', () => {
  const b = new Başsız(sistem('kılavuz', ''), {});
  b.senaryo('bekle 190');
  const sayfalar = [sayfa(b)];
  for (let s = 0; s < 5; s++) { çevir(b, 'sağ'); sayfalar.push(sayfa(b)); }
  const varır = (senaryo, s, ileti) => { b.senaryo(senaryo + '; bekle 190'); aynı(sayfa(b), sayfalar[s], ileti); };
  varır('tuş sol; tuş sol; tuş sol; tuş sol; tuş sol', 0, 'art arda basılan tuşlar yitti');
  varır('dokun 330 480; dokun 330 480; dokun 330 480; dokun 30 480', 2, 'art arda dokunuşlar yitti');
  varır('bas 320 470; sürükle 300 470 5; kaldır', 2, 'az çekilen yaprak geri düşmedi');
  varır('bas 320 470; sürükle 120 470 5; kaldır', 3, 'yaprak parmakla çevrilemedi');
  varır('bas 200 200; sürükle 200 420 5; kaldır', 2, 'yaprak aşağı çekilince geri dönmedi');
  varır('tuş sağ; dokun 40 10', 2, 'yaprak dönerken çıkılamadı');           // çıkınca yeniden açılır
  varır('tuş sol; bekle 60; tuş sol; bekle 60; tuş aşağı; tuş aşağı; tuş aşağı; tuş giriş', 3, 'listeden tuşlarla gidilemedi');
});

test('kılavuzda çerçeveye dokununca program çalışır, kalemine dokununca Kâtip açılır', () => {
  const b = new Başsız(sistem('kılavuz', ''), {});
  b.senaryo('bekle 10; tuş sağ; bekle 190');
  const kitap = sayfa(b), orta = (256 - BAŞLIK) * EN + 180;
  b.senaryo('dokun 100 130; bekle 5');
  const güneş = sayfa(b);
  assert.ok(güneş[orta] && güneş[orta - 85] && !güneş[orta - 95], 'güneş doğmadı');
  b.senaryo('dokun 180 300; bekle 190');
  aynı(sayfa(b), kitap, 'program bitince sayfaya dönülmedi');
  b.senaryo('dokun 326 130; bekle 5');
  assert.ok(metne(b.saklanan).includes(PROGRAMLAR.get('Güneş').trim()), 'program dolaba konmadı');
  assert.notDeepEqual(sayfa(b), kitap);
  b.senaryo('dokun 40 10; bekle 190');
  aynı(sayfa(b), kitap, 'Kâtip kapanınca sayfaya dönülmedi');
});

test('okur sistemin kaynağını bozsa da, kapatıp açınca kâğıttaki aslı uyanır', () => {
  const sistem = sistemiDerle({ sessiz: true });
  const [asıl, bozuk] = [null, dolapYap({ içindekiler: bayta('bu bir program değil\n') })].map((saklanan) => {
    const b = new Başsız(sistem, { saklanan });
    b.senaryo('bekle 150');
    return ekranBit(b.makine.bayt, b.adres);
  });
  assert.ok(asıl.reduce((n, v) => n + v, 0) > 1000, 'içindekiler açılmadı');
  aynı(bozuk, asıl);
});

test('önsöz tek sayfadır', () => {
  const b = new Başsız(sistem('önsöz', ''), {});
  b.senaryo('bekle 190');
  const ilk = sayfa(b);
  çevir(b, 'sağ');
  aynı(sayfa(b), ilk);
});
