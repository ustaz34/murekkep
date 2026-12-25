// Sabit nokta sınaması: Kalem derleyicisi kendini derlediğinde yine kendisi çıkar.
//
// Kâğıttaki tohumu js/derleyici.js üretir; o günden sonra bilgisayarı kaynak/derleyici.kalem
// yeniden kurar ve basar. Bu ikisi bütün sistemi aynı baytlara çevirmiyorsa kâğıdın torunu
// dedesine benzemez. Bozuk bir kaynakta da ikisi aynı yanlışı, aynı yerde göstermelidir.
//
//   node --test testler/sabitnokta.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { KÖK, TOHUM_YERİ, birleştir, kaynağıOku, sistemiDerle, sıra, tohumuDerle } from '../araclar/ortak.mjs';
import { karşılaştır, sistemKaynağı } from '../araclar/sabitnokta.mjs';
import { hamGörüntü } from '../araclar/yap.mjs';
import { bayta } from '../js/harfler.js';
import { EKRAN } from '../js/makine.js';
import { WasmMakine } from '../okuyucu/makine-wasm.js';
import { boz, derleyicileriKarşılaştır, hataMetni, ilkDerle, İçDerleyici, Üretici } from './derleyici-bulanik.mjs';

const iç = new İçDerleyici(), sistem = sistemKaynağı();
const eşit = (a, b, ne) => assert.equal(Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)), 0, `${ne} ayrı`);

test('bütün sistem, iki derleyiciden de aynı baytlarla çıkar', (t) => {
  const s = {};
  assert.equal(derleyicileriKarşılaştır(sistem, iç, s), null);
  assert.equal(hataMetni(s.ilk.hata), 'hata yok');
  assert.ok(s.ilk.kod.length > 5000 && s.ilk.veri.length > 5000);
  t.diagnostic(`${sistem.length} harf → ${s.ilk.kod.length} sözcük kod, ${s.ilk.veri.length} bayt veri; içeride ${(s.iç.komut / sistem.length).toFixed(1)} komut/harf`);
  assert.ok(s.iç.komut < sistem.length * 65, 'derleyici yavaşladı: açılışı uzatır');
});

test('çalışan sistemin içindeki derleyici de aynısını üretir', () => {
  const s = karşılaştır(sistem);
  assert.ok(s.aynı, s.not);
});

test('sistemin üstüne derlenen programlar: uygulamalar ve örnekler', (t) => {
  const içeride = new Set(sıra().sistem.map((d) => basename(d.yol)));
  const dosyalar = [...readdirSync(join(KÖK, 'kaynak')).filter((d) => d.endsWith('.kalem') && !içeride.has(d) && d !== 'acilis.kalem').map((d) => join(KÖK, 'kaynak', d)),
    ...readdirSync(join(KÖK, 'kaynak/ornekler')).filter((d) => d.endsWith('.kalem')).map((d) => join(KÖK, 'kaynak/ornekler', d))];
  assert.ok(dosyalar.length > 5);
  for (const yol of dosyalar) {
    const s = {};
    assert.equal(derleyicileriKarşılaştır(kaynağıOku(yol), iç, s, sistem), null, yol);
    if (s.ilk.hata) t.diagnostic(`${basename(yol)} derlenmedi: ${hataMetni(s.ilk.hata)}`);
  }
});

test('tohum makinenin içinde derlenince yine tohum çıkar', () => {
  const { derleyici: d, giriş, metin } = tohumuDerle();
  const y = iç.derle(bayta(metin), undefined, { ...TOHUM_YERİ, kayma: 0x200000 });
  assert.equal(hataMetni(y.hata), 'hata yok');
  assert.deepEqual([y.giriş, y.Kod, y.Veri, y.Genel, y.taşma], [giriş, d.Kod, d.Veri, d.Genel, -1]);
  eşit(y.kod, d.sözcük.slice(d.başlangıç.kod, d.Kod), 'kod');
  eşit(y.veri, d.bellek.slice(d.başlangıç.veri, d.Veri), 'veri');
});

test('kuşaklar: derleyicinin derlediği derleyicinin derlediği derleyici', () => {
  const { kod, veri } = ilkDerle(bayta(sistem));
  let kuşak = iç;
  for (let i = 1; i <= 3; i++) {
    const y = kuşak.derle(bayta(kuşak.kaynak), undefined, { ...TOHUM_YERİ, kayma: 0x200000 });
    assert.equal(hataMetni(y.hata), 'hata yok');
    eşit(y.kod, kuşak.baytlar.kod, `${i}. kuşağın kodu`); eşit(y.veri, kuşak.baytlar.veri, `${i}. kuşağın verisi`);
    kuşak = new İçDerleyici(KÖK, y);
    const s = kuşak.derle(bayta(sistem));
    eşit(s.kod, kod, `${i}. kuşağın derlediği sistemin kodu`); eşit(s.veri, veri, `${i}. kuşağın derlediği sistemin verisi`);
  }
});

test('her dosyanın sonundaki yanlış, doğru dosya ve satırla bildirilir', () => {
  const dosyalar = sıra().sistem;
  dosyalar.forEach(({ ad, yol }, i) => {
    const bozuk = birleştir(dosyalar.slice(0, i + 1)) + '\n  # açıklama\n) yanlış\n' + birleştir(dosyalar.slice(i + 1)), s = {};
    assert.equal(derleyicileriKarşılaştır(bozuk, iç, s), null);
    assert.equal(`${s.ilk.hata.dosya}:${s.ilk.hata.satır}: ${s.ilk.hata.ileti}`, `${ad}:${kaynağıOku(yol).split('\n').length + 2}: bu satır anlaşılmadı`);
  });
});

test('bozulmuş sistem: iki derleyici aynı yanlışı aynı yerde bulur', () => {
  let derlenen = 0;
  for (let tohum = 1; tohum <= 40; tohum++) {
    const s = {}, fark = derleyicileriKarşılaştır(boz(sistem, new Üretici(tohum)), iç, s);
    assert.equal(fark, null, `tohum ${tohum}: ${fark}`);
    derlenen += +!s.ilk.hata;
  }
  assert.ok(derlenen < 20, 'bozucu yeterince bozmuyor');
});

test('Kalem ile yazılmış makine de aynı baytlarla çıkar', () => {
  const s = {};
  assert.equal(derleyicileriKarşılaştır(kaynağıOku(join(KÖK, 'makine/kalem/makine.kalem')), iç, s), null);
  assert.equal(hataMetni(s.ilk.hata), 'hata yok');
});

test('tohumdaki derleyici kirli bellekte de aynı sistemi kurar', async () => {
  // Kâğıttan açılınca derleyicinin değişkenlerinin yerinde kâğıdın baytları durur: hiçbiri sıfırla
  // başladığını varsayamaz.
  const { derleyici: d } = tohumuDerle(), görüntü = hamGörüntü(sistemiDerle({ sessiz: true })), wasm = readFileSync(join(KÖK, 'okuyucu/makine.wasm'));
  const kur = async (kir) => {
    const m = await WasmMakine.kur(wasm, { ekran() {}, saat: () => 0, olay: () => 0, ses: () => 0, günlük() {} });
    m.aç(görüntü);
    m.sözcük.fill(kir, TOHUM_YERİ.genel, d.Genel);
    for (let i = 0; i < 100 && m.durum !== EKRAN; i++) m.yürüt(1e7);
    assert.equal(m.durum, EKRAN, 'sistem açılmadı');
    return Buffer.from(m.bayt.slice(0x4000, 0x38000));
  };
  assert.ok((await kur(0)).equals(await kur(0x5a5a5a5a)), 'kirli bellekte başka bir sistem çıktı');
});
