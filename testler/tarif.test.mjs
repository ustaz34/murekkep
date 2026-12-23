// Kâğıdın arkasındaki tarif, ön yüzü anlatır: matbaanın ölçüleri değişirse tarif de değişmelidir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız } from '../araclar/ortak.mjs';
import { KOMUTLAR } from '../js/makine.js';

const oku = (yol) => readFileSync(join(KÖK, yol), 'utf8');
const tarif = oku('kaynak/tarif.txt'), matbaa = oku('kaynak/matbaa.kalem');
const sabit = (ad) => +matbaa.match(new RegExp(`\\b${ad} = (\\d+)`))[1];

test('tarifteki yaprak ölçüleri matbaanınkilerle aynı', () => {
  assert.ok(tarif.includes(`m = ${sabit('PUL_ENİ')}, n = ${sabit('PUL_BOYU')} (`));
  assert.ok(tarif.includes(`bir göze ${(sabit('GÖZE') / 100).toFixed(2).replace('.', ',')} mm`));
});

test('tarifteki hazır sayılar doğru', () => {
  const m = sabit('PUL_ENİ'), n = sabit('PUL_BOYU');
  const N = (28 * m + 5) * (28 * n + 5) - 4 * 256 - ((m + 1) * (n + 1) - 4) * 25;
  assert.ok(tarif.includes(`(N = ${String(N).replace(/(?=(\d{3})$)/, ' ')}, q = ${N / 512 | 0})`), `N = ${N}`);
  assert.ok(tarif.includes(`tam kısmı olsun (${(N - 512) / 8 / 255 | 0})`));
  const kat = 168 / sabit('GÖZE');
  assert.ok(matbaa.includes('x * 168') && matbaa.includes(`${kat.toFixed(1).replace('.', ',')} kat büyük`), `${kat} kat`);
});

test('tarif arka yüzün iki sütununu aşmıyor', () => {
  const b = new Başsız(sistemiDerle({
    sessiz: true, uygulama: 'sınama', ek: ['katip', 'okuma'].map((a) => join(KÖK, `kaynak/${a}.kalem`)),
    ekMetin: `iş sınama()
    Dizgi = yer(8192); Bölüm_adı = yer(64)
    Kitap = "tarif"; Bölünmez = KİTAP_BOYU * 3
    aygıt(10, kitabı_diz(0, 0) + 1)
    döngü kare(): geç`,
  }));
  b.senaryo('bekle 3');
  assert.equal(b.günlük[0], 6, 'tarif kaç ekran sayfası tutuyor');
});

test('dört yaprak kâğıda sığıyor, kenarlarda pay kalıyor', () => {
  const g = sabit('GÖZE'), ara = sabit('YAPRAK_ARASI');
  const en = (2 * (28 * sabit('PUL_ENİ') + 5) + ara) * g, boy = (2 * (28 * sabit('PUL_BOYU') + 5) + ara) * g;
  assert.ok(en <= 21000 - 2 * 700, `yanlarda en az 7 mm kalmalı: ${(21000 - en) / 200} mm`);
  assert.ok(boy <= 29700 - sabit('ALT_KENAR') - 2400, 'üstlüğe yer kalmıyor');
});

test('tarif bütün komutları, numaralarıyla sayıyor', () => {
  KOMUTLAR.forEach((ad, no) => assert.match(tarif, new RegExp(`^ {4} ?${no} ${ad}\\b`, 'm'), `${no} ${ad}`));
});

// Sayıyı okunduğu gibi yazar: 1008100 → "bir milyon sekiz bin yüz"
export function yazıyla(n) {
  const birler = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
  const onlar = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
  const üçlü = (k) => [k > 199 ? birler[k / 100 | 0] : '', k > 99 ? 'yüz' : '', onlar[k / 10 % 10 | 0], birler[k % 10]];
  const m = n / 1e6 | 0, b = (n / 1000 | 0) % 1000;
  return [...(m ? [...üçlü(m), 'milyon'] : []), ...(b > 1 ? üçlü(b) : []), b ? 'bin' : '', ...üçlü(n % 1000)].filter(Boolean).join(' ');
}

test('önsözdeki göze sayısı kâğıttakiyle aynı', () => {
  assert.equal(yazıyla(1234), 'bin iki yüz otuz dört');
  const göze = 4 * (28 * sabit('PUL_ENİ') + 5) * (28 * sabit('PUL_BOYU') + 5);
  assert.ok(oku('kaynak/onsoz.txt').includes(`Üstümde ${yazıyla(göze)} göze var`), `önsözde "${yazıyla(göze)}" yazmalı`);
});
