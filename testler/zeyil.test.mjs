// Zeyil: kâğıt basıldıktan sonraki yenilik küçük bir yaprakla gelir. Değişen dosyalar bir makinede
// basılır, fotoğrafı asıl kâğıttan açılmış başka bir makineye okutulur; o makine kendini yeniden
// kurar, bastığı kâğıt yeni sürümün tıpkısıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, DOLAP, Başsız, dolapYap, kaynağıOku, sistemiDerle } from '../araclar/ortak.mjs';
import { baskılar } from '../araclar/zeyil.mjs';
import { özet } from '../okuyucu/saklama.js';
import { görüntü } from '../araclar/yap.mjs';
import { bölümler, kâğıtBiçimi } from '../okuyucu/araclar/bas.mjs';
import { WasmMakine } from '../okuyucu/makine-wasm.js';
import { yapraklariBul, Toplayici } from '../js/yaprak-oku.js';
import { bayta, metne } from '../js/harfler.js';
import { kâğıdaDök, fotoğrafla } from './cekim.mjs';

const { m, n, göze } = kâğıtBiçimi(), ana = new Uint8Array(görüntü(sistemiDerle({ sessiz: true })));
const kaynak = (ad) => kaynağıOku(join(KÖK, 'kaynak', ad));
const yeniler = {
  içindekiler: bayta(kaynak('icindekiler.kalem').replace('"kısa programlar"', '"yepyeni programlar"')),
  önsöz: bayta(`${kaynak('onsoz.txt')}\nBu da zeyille geldi.\n`),
};
const AKIL = bayta('# küçük bir akıl\n');

async function uyandır(saklanan) {
  const b = new Başsız(new Uint8Array(0), { saklanan });
  b.makine = await WasmMakine.kur(readFileSync(join(KÖK, 'okuyucu/makine.wasm')), b.makine.aygıtlar);
  b.makine.aç(ana);
  return b;
}
const matbaayaGit = (b) => b.bölümeGit(bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1);
function kâğıdıBekle(b) {
  for (let i = 0; !b.kâğıtlar.length; i++) { assert.ok(i < 6000, 'kâğıt çıkmadı'); b.kareYürüt(); }
  return b.kâğıtlar[0];
}
function okut(kâğıt) {
  const foto = fotoğrafla(kâğıdaDök(kâğıt, 320 / göze)), t = new Toplayici();
  t.ekle(yapraklariBul(foto.gri, foto.en, foto.boy, { boylar: [[m, n]] }));
  const veri = t.bitti();
  assert.ok(veri, 'kâğıt okunamadı');
  return Buffer.from(veri);
}
// Matbaa'nın düğmesine basar: 1 bilgisayarı, 2 (değişen varsa) zeyili basar.
function bastır(b, düğme) {
  matbaayaGit(b).senaryo(`${'tuş sekme; '.repeat(düğme)}tuş giriş`);
  return okut(kâğıdıBekle(b));
}
function zeyiliOkut(b, zeyil) {
  matbaayaGit(b);
  b.taranacak.push(new Uint8Array(zeyil));
  b.senaryo('bekle 3; dokun 180 487; bekle 5');
}
// Kendini zeyilden yeniden kuran sistemin kaynağı artık kâğıttan gelen yerde değildir (8 adresi).
const yeniMi = (b) => b.bölümeGit().makine.sözcük[2] !== DOLAP;
const adlar = (saklanan) => {
  const s = Buffer.from(saklanan), a = [];
  for (let i = 8; i < s.length; i += s.readInt32LE(i)) a.push(metne(s.subarray(i + 8, i + 32)).split('\0')[0]);
  return a;
};

test('basılmış baskılara dokunulmamış', () => {
  for (const { ad, öz, görüntü: g } of baskılar()) if (g) assert.equal(özet(g), öz, `${ad} değişmiş; bir baskı değiştirilmez`);
});

let zeyil, yeni;
test('değişen dosyalar bir zeyil yaprağına sığar', async () => {
  const saklanan = dolapYap({ ...yeniler, akıl: AKIL, mektup: bayta('gizli') });
  [zeyil, yeni] = await Promise.all([uyandır(saklanan).then((b) => bastır(b, 2)), uyandır(saklanan).then((b) => bastır(b, 1))]);
  assert.equal(metne(zeyil.subarray(0, 5)), 'zeyil');
  assert.ok(!yeni.equals(Buffer.from(ana)), 'değişen kâğıt eskisinin aynı');
});

test('kâğıttan açılan başka bir makine zeyili okur, yeni sürüme döner, hep öyle açılır', async () => {
  const b = await uyandır();
  zeyiliOkut(b, zeyil);
  assert.deepEqual(adlar(b.saklanan), ['zeyil'], 'zeyil dolapta tek kayıttır, mektup onunla gelmez');
  assert.ok(okut((matbaayaGit(b).senaryo('tuş sekme; tuş giriş'), kâğıdıBekle(b))).equals(yeni), 'okuduktan sonra bastığı kâğıt yeni sürüm değil');
  assert.ok(yeniMi(await uyandır(b.saklanan)), 'yeniden açılınca zeyil unutulmuş');
});

test('başka baskının zeyili alınmaz; okurun değiştirdiği dosyaya sorulmadan dokunulmaz', async () => {
  const b = await uyandır();
  zeyiliOkut(b, zeyil);
  const kayıt = Buffer.from(b.saklanan);
  kayıt.writeInt32LE(kayıt.readInt32LE(40) ^ 1, 40);                     // başka kâğıdın özeti
  assert.ok(!yeniMi(await uyandır(new Uint8Array(kayıt))), 'yabancı zeyil işledi');
  const benim = bayta(`${kaynak('onsoz.txt')}\nBunu ben yazdım.\n`);
  for (const [sıra, kalan] of [[1, ['zeyil']], [2, ['önsöz', 'zeyil']]]) {
    const c = await uyandır(dolapYap({ önsöz: benim }));
    zeyiliOkut(c, zeyil);
    c.senaryo(`${'tuş sekme; '.repeat(sıra)}tuş giriş; bekle 5`);
    assert.deepEqual(adlar(c.saklanan).sort(), kalan.sort());
  }
});
