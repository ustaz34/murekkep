// Kâğıdın arkasındaki tarif, ön yüzü anlatır: matbaanın ölçüleri değişirse tarif de değişmelidir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK } from '../araclar/ortak.mjs';
import { KOMUTLAR } from '../js/makine.js';

const oku = (yol) => readFileSync(join(KÖK, yol), 'utf8');
const tarif = oku('kaynak/tarif.txt'), matbaa = oku('kaynak/matbaa.kalem');
const sabit = (ad) => +matbaa.match(new RegExp(`\\b${ad} = (\\d+)`))[1];

test('tarifteki yaprak ölçüleri matbaanınkilerle aynı', () => {
  assert.ok(tarif.includes(`m = ${sabit('PUL_ENİ')}, n = ${sabit('PUL_BOYU')},`));
  assert.ok(tarif.includes(`bir göze ${(sabit('GÖZE') / 100).toFixed(2).replace('.', ',')} mm`));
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
