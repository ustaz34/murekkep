// Sıkıştırma: kâğıda giren bayt, kâğıttan aynen çıkmalıdır.
//
// Aynı model iki kez yazılıdır: js/sikistir.js ve kaynak/model.kalem. Tek bir bitte ayrılırlarsa
// yazının gerisi anlamsız çıkar; bu yüzden burada hep ikisi karşılaştırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, TOHUM_YERİ, DOLAP, ÖZ, Başsız, sıra, arşiv, kaynağıOku, sistemiDerle, tohumuDerle } from '../araclar/ortak.mjs';
import { görüntü } from '../araclar/yap.mjs';
import { sıkıştır, aç } from '../js/sikistir.js';
import { Makine, EKRAN, BÜTÇE, DURDU } from '../js/makine.js';
import { WasmMakine } from '../okuyucu/makine-wasm.js';
import { bayta, metne } from '../js/harfler.js';

const kaynak = (ad) => join(KÖK, 'kaynak', `${ad}.kalem`), matbaa = kaynağıOku(kaynak('matbaa'));
const aynı = (a, b, ne) => assert.equal(Buffer.compare(Buffer.from(a), Buffer.from(b)), 0, `${ne} farklı`);
const { derleyici: tohum } = tohumuDerle(), sistem = sistemiDerle({ sessiz: true });
const kod = tohum.bellek.slice(TOHUM_YERİ.kod, tohum.Kod * 4), veri = tohum.bellek.slice(TOHUM_YERİ.veri, tohum.Veri);
const wasm = readFileSync(join(KÖK, 'okuyucu/makine.wasm'));

const yazı = bayta(kaynağıOku(kaynak('cekirdek')));
const rastgele = Uint8Array.from({ length: 3000 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 24);
const GİRDİLER = {
  'boş': [[], []], 'tek harf': [[65], []], 'tek komut': [[], [3, 1, 2, 3]],
  'yazı ile kod': [yazı, kod.subarray(0, 1000)],
  'rastgele': [rastgele, rastgele.subarray(0, 401)],
  'sıfırlar': [new Uint8Array(2000), new Uint8Array(6)], '255ler': [new Uint8Array(2000).fill(255), new Uint8Array(6).fill(255)],
  'bütün harfler': [Uint8Array.from({ length: 1024 }, (_, i) => i * 7), []],
};

test('açılan, sıkıştırılanın aynısıdır', () => {
  for (const [ad, [y, k]] of Object.entries(GİRDİLER)) {
    const s = sıkıştır([{ bayt: y }, { bayt: k, kod: true }]), a = aç(s, [{ boy: y.length }, { boy: k.length, kod: true }]);
    aynı(a[0], y, `${ad}: yazı`); aynı(a[1], k, `${ad}: kod`);
    // Akışın ardında ne durduğunun önemi yoktur
    aynı(aç(Buffer.concat([s, Buffer.alloc(8, 255)]), [{ boy: y.length }])[0], y, `${ad}: ardı dolu akış`);
  }
  assert.ok(sıkıştır([{ bayt: yazı }]).length < yazı.length * 0.4, 'yazı sıkışmıyor');
  assert.ok(sıkıştır([{ bayt: rastgele }]).length < rastgele.length * 1.2, 'sıkışmayan veri çok şişiyor');
});

// Çekirdek ile sıkıştırmayı, isteneni yapıp bekleyen küçük bir programla çalıştırır.
function sıkıştıranMakine() {
  const çekirdekte = sıra().çekirdek.map((d) => d.yol);
  const d = sistemiDerle({ sessiz: true, uygulama: 'sınama', ek: ['model', 'sikistirma'].map(kaynak).filter((y) => !çekirdekte.includes(y)), ekMetin: `
Girdi = yer(0x10000)
Çıktı = yer(0x10000)
Yazı_boyu = 0; Kod_boyu = 0; Sonuç = 0; İstek = 0
iş sınama()
    döngü kare()
        s = Girdi + Yazı_boyu
        k = s + 3 & -4
        eğer İstek == 1: Sonuç = sıkıştır(Çıktı, Girdi, s, k, k + Kod_boyu); İstek = 0
        eğer İstek == 2: Sonuç = yazıyı_aç(Çıktı, Girdi, s); İstek = 0` });
  const b = new Başsız(d), { bayt, sözcük } = b.makine, yeri = (ad) => d.derleyici.simgeler.get(ad).değer;
  b.senaryo('bekle 2');
  const iste = (istek, yazı, kod) => {
    sözcük[yeri('Yazı_boyu')] = yazı; sözcük[yeri('Kod_boyu')] = kod; sözcük[yeri('İstek')] = istek;
    while (sözcük[yeri('İstek')]) b.kareYürüt();
    return sözcük[yeri('Sonuç')];
  };
  const girdi = sözcük[yeri('Girdi')], çıktı = sözcük[yeri('Çıktı')];
  return {
    dolap: () => bayt.slice(DOLAP, sözcük[yeri('Kayıtlar')] + 8),
    sıkıştır(y, k) { bayt.set(y, girdi); bayt.set(k, girdi + y.length + 3 & -4); const n = iste(1, y.length, k.length); return bayt.slice(çıktı, çıktı + n); },
    aç(s, boy) { bayt.set(s, çıktı); bayt.fill(0, girdi, girdi + boy); assert.equal(iste(2, boy, 0), 1); return bayt.slice(girdi, girdi + boy); },
  };
}

test('makinenin içinde de aynı baytlar çıkar ve geri açılır', () => {
  const m = sıkıştıranMakine(), dolap = m.dolap();
  for (const [ad, [y, k]] of Object.entries(GİRDİLER)) {
    aynı(m.sıkıştır(y, k), sıkıştır([{ bayt: y }, { bayt: k, kod: true }]), `${ad}: sıkışmışı`);
    aynı(m.aç(sıkıştır([{ bayt: y }]), y.length), y, `${ad}: açılmışı`);
  }
  aynı(m.dolap(), dolap, 'sıkıştırırken ödünç alınan dolap');
});

// Görüntüyü, tohum işini bitirip yerini derleyiciye bırakana kadar yürütür; belleğe bakar.
function tohumuBekle(m, g, metin) {
  const ilk = TOHUM_YERİ.genel;                             // derleyicinin değer verdiği ilk değişken
  let kare = 0;
  m.aç(g);
  for (let i = g.length + 3 >> 2; i < m.sözcük.length; i++) m.sözcük[i] = i * 0x9E3779B9;   // bellek kirli de olabilir
  const eski = m.sözcük[ilk];
  while (m.sözcük[ilk] === eski) {
    const durum = m.yürüt(20000);
    if (durum === EKRAN) { kare++; m.yanıtla(0); } else assert.equal(durum, BÜTÇE, 'tohum yarıda durdu');
  }
  const a = arşiv(metin), yerinde = (yer, b, ne) => aynı(m.bayt.subarray(yer, yer + b.length), b, ne);
  yerinde(DOLAP, a, 'arşiv'); yerinde(TOHUM_YERİ.kod, kod, 'derleyicinin kodu'); yerinde(TOHUM_YERİ.veri, veri, 'derleyicinin verisi');
  yerinde(ÖZ, g, 'görüntünün saklanan kopyası');
  assert.equal(m.sözcük[2], DOLAP);
  assert.equal(m.sözcük[(ÖZ >> 2) + 3], g.length);
  return { kare, komut: m.sayaç / (a.length + kod.length + veri.length) };
}

test('görüntü JavaScript makinesinde açılır, içindeki program derlenip çalışır', () => {
  const metin = "#: deneme\ndöngü i = 'A' .. 'F': aygıt(10, i)\naygıt(0)\n", günlük = [];
  const m = new Makine({ günlük: (h) => günlük.push(h) });
  tohumuBekle(m, görüntü({ metin }), metin);
  while (m.yürüt(1e6) === BÜTÇE);
  assert.equal(m.durum, DURDU);
  assert.equal(metne(günlük), 'ABCDE');
});

test('bütün sistemin görüntüsü açılır; matbaa onu yeniden kurar', async (t) => {
  const g = görüntü(sistem), b = new Başsız(new Uint8Array(4)), m = await WasmMakine.kur(wasm, b.makine.aygıtlar);
  const { kare, komut } = tohumuBekle(m, g, sistem.metin);
  t.diagnostic(`${g.length} bayt; açılırken harf başına ${komut.toFixed(0)} komut, ${kare} kare`);
  assert.ok(komut < 4500, 'açılış yavaşladı');
  b.makine = m;
  b.senaryo('bekle 5');                                     // kaynak derlendi, kapak göründü
  if (!/^iş görüntüyü_kur\(\)[^]*sıkıştır\(/m.test(matbaa) || !sıra().uygulamalar.some((d) => d.ad === 'matbaa')) return t.diagnostic('matbaa henüz sıkıştırmıyor');
  // Makineyi görüntüyü_kur'u çağırıp duran üç komuta götürür (ÇAĞIR, GENELE, AYGIT).
  const yer = 0xfe00, kur = sistem.derleyici.simgeler.get('görüntüyü_kur').değer;
  m.sözcük.set([27 | kur << 16, 23 | yer + 3 << 16, 0], yer);
  m.yanıtla(0); m.dış.pckoy(yer);
  while (m.yürüt(1e7) !== DURDU) if (m.durum === EKRAN) m.yanıtla(0);
  const a = m.sözcük[yer + 3];
  assert.ok(a, 'matbaaya bellek yetmedi');
  aynı(m.bayt.subarray(a, a + m.sözcük[(a >> 2) + 3]), g, 'matbaanın kurduğu görüntü');
});
