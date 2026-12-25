// Gravürü iki kez çizer: makinenin içinde (gravur.kalem) ve dışında (veri/gravur/gravur.mjs).
// Bayt bayt aynı çıkmalıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, birleştir, derleYaDaHata } from '../araclar/ortak.mjs';
import { Makine, DURDU } from '../js/makine.js';
import { gravür, EN, BOY } from '../veri/gravur/gravur.mjs';

const TUVAL = 0x200000, ÇİZİM = 0x3f0000;
const çizim = readFileSync(join(KÖK, 'veri/gravur/gravur.txt'), 'latin1');
const kaynak = birleştir(['kaynak/cekirdek.kalem', 'kaynak/sayilar.kalem', 'veri/gravur/gravur.kalem'].map((y) => ({ yol: join(KÖK, y), ad: y })));

function makinede(en, boy, ölçek) {
  const { derleyici, giriş } = derleYaDaHata(`${kaynak}#: sınama\ngravür(${ÇİZİM}, ${TUVAL}, ${en}, ${boy}, ${ölçek})\naygıt(0)\n`);
  const m = new Makine();
  m.aç(derleyici.bellek);
  m.bayt.set(Buffer.from(çizim, 'latin1'), ÇİZİM);
  m.pc = giriş;
  while (m.yürüt(1e8) !== DURDU);
  return m.bayt.slice(TUVAL, TUVAL + en * boy);
}

const matbaa = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8');
const sabit = (ad) => +matbaa.match(new RegExp(`\\b${ad} = (\\d+)`))[1];
const kâğıtEni = 2 * (28 * sabit('PUL_ENİ') + 5) + sabit('YAPRAK_ARASI'), kâğıtBoyu = 2 * (28 * sabit('PUL_BOYU') + 5) + sabit('YAPRAK_ARASI');

for (const [ad, en, boy] of [['kapaktaki', 360, 474], ['kâğıttaki', kâğıtEni, kâğıtBoyu]]) test(`${ad} gravür`, () => {
  const ölçek = en * 256 / EN | 0, beklenen = new Uint8Array(en * boy);
  gravür(beklenen, en, boy, ölçek);
  assert.ok(beklenen.some((v) => v > 200), 'boş çıktı');
  assert.ok(Buffer.from(makinede(en, boy, ölçek)).equals(Buffer.from(beklenen)));
});

test('çizimin iki kopyası aynı', async () => {
  const { ÇİZİM: gömülü } = await import('../veri/gravur/gravur.mjs');
  assert.equal(gömülü.trim(), çizim.trim());
  assert.equal(EN, 703);
  assert.equal(BOY, 927);
});
