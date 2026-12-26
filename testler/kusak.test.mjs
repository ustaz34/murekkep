// Kuşak sınaması: kâğıttan uyanan bilgisayar kendini basar, basılanın fotoğrafından yenisi uyanır.
// Kâğıdın bir çeyreği her seferinde yırtılıp atılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, DOLAP, Başsız, dolapYap, kaynağıOku, sistemiDerle, meddahınAklı } from '../araclar/ortak.mjs';
import { görüntü } from '../araclar/yap.mjs';
import { bölümler, kâğıtBiçimi } from '../okuyucu/araclar/bas.mjs';
import { WasmMakine } from '../okuyucu/makine-wasm.js';
import { yapraklariBul, Toplayici } from '../js/yaprak-oku.js';
import { bayta, metne } from '../js/harfler.js';
import { kâğıdaDök, fotoğrafla } from './cekim.mjs';

const { m, n, göze } = kâğıtBiçimi(), ana = new Uint8Array(görüntü(sistemiDerle({ sessiz: true })));

// Kâğıttan okunan baytlarla açılmış bilgisayar. Milyarlarca komut yürütüleceği için makinenin
// WebAssembly hâli kullanılır.
async function uyandır(veri, dolap = {}) {
  const b = new Başsız(new Uint8Array(0), { saklanan: dolapYap(dolap) });
  b.makine = await WasmMakine.kur(readFileSync(join(KÖK, 'okuyucu/makine.wasm')), b.makine.aygıtlar);
  b.makine.aç(veri);
  return b;
}

// Bilgisayarı açar, Matbaa'dan bir kopyasını ister; çıkan kâğıdın ön yüzünü döndürür.
async function bastır(veri, dolap) {
  const b = (await uyandır(veri, dolap)).bölümeGit(bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1);
  b.senaryo('tuş sekme; tuş giriş');
  for (let i = 0; !b.kâğıtlar.length; i++) { assert.ok(i < 6000, 'kâğıt çıkmadı'); b.kareYürüt(); }
  return b.kâğıtlar[0];
}

// Kâğıdın bir çeyreğini yırtar, kalanının fotoğrafını okur.
function okut({ en, boy, damlalar }, yırtık) {
  const kalan = damlalar.filter(([x, y]) => (x > en / 2) + 2 * (y > boy / 2) !== yırtık);
  const foto = fotoğrafla(kâğıdaDök({ en, boy, damlalar: kalan }, 320 / göze));
  const t = new Toplayici();
  t.ekle(yapraklariBul(foto.gri, foto.en, foto.boy, { boylar: [[m, n]] }));
  const veri = t.bitti();
  assert.ok(veri, 'kâğıt okunamadı');
  return veri;
}
const aynı = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;

// Dolapta Meddah'ın aklı ile okurun bir yazısı da durur: bellek yine yetmelidir.
test('kâğıttan uyanan bilgisayar kendinin tıpkısını basar', async () => {
  const dolap = { akıl: meddahınAklı(), roman: new Uint8Array(30000).fill(97) };
  assert.ok(aynı(okut(await bastır(ana, dolap), 1), ana), 'basılan, basandan farklı');
});

test('değişen bilgisayar basılır, çocuğu değişmiş doğar, torunu çocuğun tıpkısıdır', async () => {
  const söz = 'bu kâğıdı ben değiştirdim';
  const yeni = kaynağıOku(join(KÖK, 'kaynak/icindekiler.kalem')).replace('yazı, program ve sistemin kendisi', söz);
  assert.ok(yeni.includes(söz));
  const çocuk = okut(await bastır(ana, { içindekiler: bayta(yeni) }), 2);
  const b = (await uyandır(çocuk)).bölümeGit();
  assert.ok(metne(b.makine.bayt.subarray(DOLAP, DOLAP + 0x80000)).includes(söz), 'değişiklik kâğıda geçmemiş');
  assert.ok(aynı(okut(await bastır(çocuk), 0), çocuk), 'torun çocuktan farklı');
});
