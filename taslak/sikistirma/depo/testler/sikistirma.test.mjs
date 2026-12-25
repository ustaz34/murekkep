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
import { sıkıştır, aç, KOD, FİLİZ } from '../js/sikistir.js';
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
// Her girdi, görüntüdeki gibi üç parçadır: filizin açacağı kod, modelin açacağı kod, yazı.
const GİRDİLER = {
  'boş': [[], [], []], 'tek bayt': [[7], [3], [65]], 'tek komut': [[], [3, 1, 2, 3], []],
  'kod ile yazı': [kod.subarray(0, 600), kod.subarray(600, 1600), yazı],
  'rastgele': [rastgele.subarray(0, 402), rastgele.subarray(0, 401), rastgele],
  'sıfırlar': [new Uint8Array(900), new Uint8Array(6), new Uint8Array(2000)],
  '255ler': [new Uint8Array(900).fill(255), new Uint8Array(6).fill(255), new Uint8Array(2000).fill(255)],
  'bütün harfler': [[], [], Uint8Array.from({ length: 1024 }, (_, i) => i * 7)],
  'ayraçlar': [[], [], bayta(')'.repeat(90) + '([,'.repeat(90) + '\n"(#"[,'.repeat(20))],
};
const TÜRÜ = [FİLİZ, KOD, undefined], sık = (girdi) => sıkıştır(girdi.map((bayt, i) => ({ bayt, tür: TÜRÜ[i] })));

test('açılan, sıkıştırılanın aynısıdır', () => {
  for (const [ad, girdi] of Object.entries(GİRDİLER)) {
    // Akışın ardında ne durduğunun önemi yoktur
    for (const ardı of [0, 255]) {
      const a = aç(Buffer.concat([sık(girdi), Buffer.alloc(8, ardı)]), girdi.map((x, i) => ({ boy: x.length, tür: TÜRÜ[i] })));
      a.forEach((x, i) => aynı(x, girdi[i], `${ad}: ${i + 1}. parça`));
    }
  }
  assert.ok(sıkıştır([{ bayt: yazı }]).length < yazı.length * 0.4, 'yazı sıkışmıyor');
  assert.ok(sıkıştır([{ bayt: rastgele }]).length < rastgele.length * 1.2, 'sıkışmayan veri çok şişiyor');
});

test('makinenin içinde de aynı baytlar çıkar', () => {
  // Çekirdek, model, sıkıştırma ve isteneni yapıp bekleyen küçük bir program
  const çekirdekte = sıra().çekirdek.map((d) => d.yol);
  const d = sistemiDerle({ sessiz: true, uygulama: 'sınama', ek: ['model', 'filiz', 'sikistirma'].map(kaynak).filter((y) => !çekirdekte.includes(y)), ekMetin: `
Girdi = yer(0x10000)
Çıktı = yer(0x10000)
Boylar = yer(12)
İstek = 0; Sonuç = 0
iş sınama()
    döngü kare()
        eğer İstek
            y = Girdi + Boylar[0]
            k = y + Boylar[1] + 3 & -4
            Sonuç = sıkıştır(Çıktı, Girdi, y, y + Boylar[1], k, k + Boylar[2])
            İstek = 0` });
  const b = new Başsız(d), { bayt, sözcük } = b.makine, yeri = (ad) => d.derleyici.simgeler.get(ad).değer, değeri = (ad) => sözcük[yeri(ad)];
  b.senaryo('bekle 2');
  const dolabı = () => bayt.slice(DOLAP, değeri('Kayıtlar') + 8), dolap = dolabı();
  for (const [ad, girdi] of Object.entries(GİRDİLER)) {
    const [f, k, y] = girdi, p = değeri('Girdi') + f.length, ç = değeri('Çıktı');
    bayt.set(f, değeri('Girdi')); bayt.set(y, p); bayt.set(k, p + y.length + 3 & -4);
    sözcük.set([f, y, k].map((x) => x.length), değeri('Boylar') >> 2);
    sözcük[yeri('İstek')] = 1;
    while (değeri('İstek')) b.kareYürüt();
    aynı(bayt.subarray(ç, ç + değeri('Sonuç')), sık(girdi), ad);
  }
  aynı(dolabı(), dolap, 'sıkıştırırken ödünç alınan dolap');
});

// Görüntüyü, tohum işini bitirip yerini derleyiciye bırakana kadar yürütür; belleğe bakar.
function tohumuBekle(m, g, metin) {
  const ilk = TOHUM_YERİ.genel;                             // derleyicinin değer verdiği ilk değişken
  let kare = 0;
  m.aç(g);
  for (let i = g.length + 3 >> 2; i < m.sözcük.length; i++) m.sözcük[i] = i * 0x9E3779B9;   // bellek kirli de olabilir
  const eski = m.sözcük[ilk];
  while (m.sözcük[ilk] === eski) {
    const durum = m.yürüt(1000);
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
