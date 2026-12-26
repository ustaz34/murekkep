// Dosya kâğıda (ya da ekrana) ek yaprak olarak basılır, fotoğrafı çekilir, başka bir makine onu
// okuyup dolabına koyar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız, ekranGri, dolapYap, meddahınAklı, yaprağınaKoy } from '../araclar/ortak.mjs';
import { yapraklariBul, Toplayici } from '../js/yaprak-oku.js';
import { bayta, metne } from '../js/harfler.js';
import { kâğıdaDök, fotoğrafla } from './cekim.mjs';

const kaynak = (yol) => join(KÖK, yol);
const matbaa = readFileSync(kaynak('kaynak/matbaa.kalem'), 'utf8');
const sabit = (ad) => +matbaa.match(new RegExp(`\\b${ad} = (\\d+)`))[1];
const mektup = 'Sevgili okur,\nbu mektup bir kâğıttan ötekine\nbir fotoğrafla geçti.\n'.repeat(9);

function makine(ilkİş, seçenek) {
  return new Başsız(sistemiDerle({
    sessiz: true, uygulama: 'sınama', ek: ['kaynak/katip.kalem', 'kaynak/okuma.kalem', 'veri/gravur/gravur.kalem', 'kaynak/matbaa.kalem'].map(kaynak),
    ekMetin: `iş sınama()\n    ${ilkİş}\n    matbaa()`,
  }), seçenek);
}
const yazan = `m = ${JSON.stringify(mektup).replace(/\\n/g, '\\n')}\n    dosya_yaz("mektup", m, uzunluk(m))`;

function oku({ gri, en, boy }, m, n) {
  const t = new Toplayici();
  t.ekle(yapraklariBul(gri, en, boy, { boylar: [[m, n]] }));
  const v = t.bitti();
  assert.ok(v, 'yaprak okunamadı');
  return v;
}

// Yaprağı ikinci bir makineye verir; dolabına konan dosyayı döndürür.
function başkaMakineyeVer(veri) {
  const b = makine('x = 0');
  b.taranacak.push(veri);
  b.senaryo('bekle 3; dokun 180 487; bekle 3; tuş giriş; bekle 3');
  const s = Buffer.from(b.saklanan ?? []);
  assert.ok(s.length > 32, 'dolaba bir şey konmadı');
  return { ad: metne(s.subarray(16, 40)).replace(/\0.*/s, ''), metin: metne(s.subarray(40, 40 + s.readInt32LE(12))) };
}

test('dosya kâğıtla geçer', () => {
  const b = makine(yazan);
  b.senaryo('bekle 3; tuş sekme; tuş sekme; tuş giriş');
  for (let i = 0; i < 400 && !b.kâğıtlar.length; i++) b.kareYürüt();
  assert.equal(b.kâğıtlar.length, 1);
  const foto = fotoğrafla(kâğıdaDök(b.kâğıtlar[0], 330 / sabit('GÖZE')), { kes: [0, 0.05, 1, 0.55] });
  assert.deepEqual(başkaMakineyeVer(oku(foto, sabit('PUL_ENİ'), sabit('PUL_BOYU'))), { ad: 'mektup', metin: mektup });
});

test('dosya ekrandan geçer', () => {
  const b = makine(yazan);
  b.senaryo('bekle 3; tuş sekme; tuş sekme; tuş sekme; tuş giriş; bekle 3');
  assert.deepEqual(başkaMakineyeVer(oku(ekranGri(b.makine.bayt, b.adres, 2), 6, 8)), { ad: 'mektup', metin: mektup });
});

// Arka yüzün son sütunundaki yaprak dolaptaki "akıl" dosyasıdır; sıkışıp sığar. Kâğıt baş aşağı
// da okunur.
test("Meddah'ın aklı arka yüzden okunur", () => {
  const akıl = meddahınAklı();
  const b = makine(`kâğıdı_ser(75, 36)
    yaprak_kur(PUL_ENİ, PUL_BOYU, ONARIM)
    arka_yüzü_bas(yer(0x12000), 1000)
    kâğıdı_çıkar()`, { saklanan: dolapYap({ akıl: akıl }) });
  for (let i = 0; i < 900 && !b.kâğıtlar.length; i++) b.kareYürüt();
  const [, m, n] = matbaa.match(/akıl = dosya[^]*?yaprak_kur\((\d+), (\d+)/).map(Number);
  const foto = fotoğrafla(kâğıdaDök(b.kâğıtlar[0], 300 / sabit('GÖZE')), { dönük: 3.1 });
  const v = Buffer.from(oku(foto, m, n)), paket = yaprağınaKoy('akıl', akıl);
  assert.ok(paket.length <= v.length, `akıl yaprağa sığmıyor: ${paket.length} > ${v.length}`);
  assert.ok(Buffer.compare(v.subarray(0, paket.length), paket) === 0, 'yapraktan çıkan, basılanla aynı değil');
  assert.deepEqual(başkaMakineyeVer(v), { ad: 'akıl', metin: metne(akıl) });
});
