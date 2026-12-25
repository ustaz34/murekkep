// Makinenin kendi yaprak dizgisi (kaynak/yaprak.kalem), bilgisayardaki kodlayıcıyla (js/yaprak-yaz.js)
// aynı damlaları, aynı sırayla basıyor mu?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';
import { yaprakla, damlala } from '../js/yaprak-yaz.js';

function makinedeBas({ m, n, p, uzun, d, e, adım }) {
  const b = new Başsız(sistemiDerle({ sessiz: true, uygulama: 'sınama', ekMetin: `
iş göz_bas(x, y): aygıt(5, ${adım >> 1} + x * ${adım}, ${adım >> 1} + y * ${adım}, 24 * ${adım} / 28)
iş im_bas(x, y, ç): aygıt(5, ${adım >> 1} + x * ${adım}, ${adım >> 1} + y * ${adım}, ç * ${adım} / 7)
iş sınama()
    yaprak_kur(${m}, ${n}, ${p})
    v = yer(${d} * Yük)
    döngü i = 0 .. ${uzun}: v{i} = i * i >> 5 ^ i
    döngü no = 0 .. ${d + e}
        yaprağı_hazırla(v, ${uzun}, 1, no, ${d}, ${e})
        işaretleri_gez(im_bas)
        gözeleri_gez(göz_bas)
        aygıt(5, 0, 0, 0)
    döngü kare(): geç` }));
  b.kareYürüt();
  return b.kâğıtlar.map((k) => Int32Array.from(k.damlalar.flat()));
}

for (const { ad, ...boy } of [
  { ad: 'olağan yaprak, eşlikli', m: 12, n: 16, p: 64, uzun: 30000, d: 3, e: 1, adım: 28 },
  { ad: 'küçük yaprak, tek', m: 6, n: 8, p: 48, uzun: 2000, d: 1, e: 0, adım: 24 },
]) test(`matbaa ile kodlayıcı aynı damlaları basar: ${ad}`, () => {
  const veri = new Uint8Array(boy.uzun).map((_, i) => (i * i >> 5) ^ i);
  const beklenen = yaprakla(veri, { tur: 1, m: boy.m, n: boy.n, p: boy.p, eslik: boy.e })
    .map((y) => damlala(y, { adim: boy.adım, koyuluk: () => 128 }));
  const basılan = makinedeBas(boy);
  assert.equal(basılan.length, beklenen.length);
  basılan.forEach((d, i) => assert.ok(Buffer.compare(Buffer.from(d.buffer), Buffer.from(beklenen[i].buffer)) === 0, `yaprak ${i} farklı`));
});
