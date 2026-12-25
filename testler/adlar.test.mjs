// Kalem'de büyük harfle başlayan her ad bütün sistemde ortaktır; iki dosya farkında olmadan aynı
// adı kullanırsa derleyici ses çıkarmaz, programlar birbirinin belleğini bozar. Bu sınama, birden
// çok uygulamanın yazdığı ama çekirdekte tanımlı olmayan adları arar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sıra, kaynağıOku } from '../araclar/ortak.mjs';

// Bilerek paylaşılanlar: ad → neden
const ORTAK = {
  Dizgi: 'kitap dizgisi: okuma tanımlar, matbaa arka yüz için kurar',
  Bölüm_adı: 'aynı nedenle',
  Kitap: 'aynı nedenle: hangi dosyanın dizildiği',
  Bölünmez: 'aynı nedenle: tarifin tabloları sütun ortasında bölünmez',
};

const BÜYÜK = 'A-ZÇĞİÖŞÜÂÎÛ', HARF = `${BÜYÜK}a-zçğıöşüâîû0-9_`;
const ATAMA = new RegExp(`(?<![${HARF}{.])([${BÜYÜK}][${HARF}]*)\\s*(?:[-+*/%&|^]|<<|>>>?|[*/]\\.)?=(?!=)`, 'g');

export function yazdıkları(metin) {
  const yalın = metin.replace(/'(?:\\.|[^'\n])'/g, "' '").replace(/"(?:\\.|[^"\\\n])*"/g, '""').replace(/#.*$/gm, '').replace(/^\s*sabit .*$/gm, '');
  return new Set([...yalın.matchAll(ATAMA)].map((e) => e[1]));
}

// istanbul ile hezarfen tek uygulamadır: biri şehri, öteki uçuşu anlatır.
test('uygulamalar birbirinin genel adlarını ezmiyor', () => {
  const { çekirdek, uygulamalar } = sıra(), çekirdeğin = new Set(), yazan = new Map();
  for (const { yol } of çekirdek) for (const ad of yazdıkları(kaynağıOku(yol))) çekirdeğin.add(ad);
  assert.ok(çekirdeğin.has('Hedef') && çekirdeğin.has('Tuş') && çekirdeğin.has('Kip'), 'adlar okunamadı');
  for (const { yol, ad: dosya } of uygulamalar) for (const ad of yazdıkları(kaynağıOku(yol))) if (!çekirdeğin.has(ad)) yazan.set(ad, [...(yazan.get(ad) ?? []), dosya]);
  const çakışan = [...yazan].filter(([ad, d]) => d.length > 1 && !ORTAK[ad] && `${d}` !== 'istanbul,hezarfen').map(([ad, d]) => `${ad}: ${d.join(', ')}`);
  assert.deepEqual(çakışan, []);
});

test('aynı ad iki kez tanımlanmıyor', () => {
  const tanım = new Map();
  for (const { yol, ad: dosya } of sıra().sistem) {
    for (const [, ad] of kaynağıOku(yol).matchAll(new RegExp(`^iş ([${HARF}]+)`, 'gm'))) tanım.set(ad, [...(tanım.get(ad) ?? []), dosya]);
    for (const [, liste] of kaynağıOku(yol).matchAll(/^sabit (.*)$/gm)) for (const [, ad] of liste.replace(/#.*/, '').matchAll(new RegExp(`(?:^|,)\\s*([${HARF}]+)\\s*=`, 'g'))) tanım.set(ad, [...(tanım.get(ad) ?? []), dosya]);
  }
  assert.ok(tanım.size > 200, `yalnızca ${tanım.size} ad okundu`);
  assert.deepEqual([...tanım].filter(([, d]) => d.length > 1).map(([ad, d]) => `${ad}: ${d.join(', ')}`), []);
});
