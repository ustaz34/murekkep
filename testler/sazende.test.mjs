// Sazende: motorun (kaynak/saz.kalem) sesi beklenen ses mi; sayfası (kaynak/sazende.kalem) yalnız
// parmakla da yalnız klavyeyle de çalınabiliyor mu, çıkınca susuyor mu?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız, crc32 } from '../araclar/ortak.mjs';
import { metne } from '../js/harfler.js';
import { Saz, ÖRNEKLEME, ÇALGILAR } from '../veri/saz/makinede.mjs';

// Her makamın tanburla ve udla ilk altı saniyesinin sesi ile baştan sona bestesi. Motor, derleyici
// ya da makine değişince bunlar da değişir. Bilerek değiştirdiysen önce dinle, sonra yenile:
//   YENILE=1 node --test testler/sazende.test.mjs
const ALTIN = {
  Rast: ['9a55c402 88d6e320', '5aa4c00e f6b808e7'],
  Uşşak: ['44c5b18d 7b62a384', '6406492f 011806cc'],
  Hüseynî: ['be44d172 9ab90497', 'a9a444ea 6fa6ba2e'],
  Hicaz: ['343e0a81 de3cf9f8', 'c1fbd0f2 1312aae2'],
  Nihavend: ['a6dfad3b 06395968', '79d3472f f3bc2c14'],
  Kürdî: ['0d036ae5 2983a0b4', '9304b43a 831fa20a'],
  Segâh: ['8378a4f8 4eaeb363', '27c41c9c 9590695e'],
  Sabâ: ['e8f65b39 e1307490', '56ba201e e4c17d65'],
  Hüzzam: ['4a1ea804 61e016c7', 'd2751230 809bc272'],
  Hicazkâr: ['a58e2ec1 a18cad02', '45975bdb 155bd186'],
};

const özet = (dizi) => (~crc32(new Uint8Array(dizi.buffer, dizi.byteOffset, dizi.byteLength)) >>> 0).toString(16).padStart(8, '0');
const tepe = (x) => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0);

// Taksimin bütün cümlelerini çalmadan kurar; verdiği dizi çalınacak olaylardır.
function beste(saz, makam, tohum, çalgı) {
  const işler = ['tel_çek', 'ezgi_çek', 'ezgi_kaydır', 'ezgi_titret'].map((ad) => saz.sabit(ad)), olaylar = [];
  saz.çağır('saz_kur', makam, tohum, çalgı);
  for (;;) {
    saz.çağır('cümle_kur');
    if (!saz.oku('Taksim')) return Int32Array.from(olaylar);
    const o = saz.dizi('Olaylar', saz.oku('Olay_ucu') - saz.oku('Olaylar') >> 2);
    o.forEach((x, i) => olaylar.push(i & 3 ? x : işler.indexOf(x)));
  }
}

test('on makam, iki çalgı: ses de beste de beklenen gibi', () => {
  const saz = new Saz(), çıkan = {};
  saz.makamlar.forEach((ad, m) => {
    çıkan[ad] = ÇALGILAR.map((_, ç) => {
      const olaylar = beste(saz, m, 1, ç);
      saz.çağır('saz_kur', m, 1, ç);
      return özet(saz.çal(6 * ÖRNEKLEME)) + ' ' + özet(olaylar);
    });
  });
  if (process.env.YENILE) console.log(Object.entries(çıkan).map(([ad, x]) => `  ${ad}: ['${x.join("', '")}'],`).join('\n'));
  else assert.deepEqual(çıkan, ALTIN);
});

// ---------------------------------------------------------------- sayfa

const derlenmiş = sistemiDerle({
  sessiz: true, uygulama: 'dene', ek: ['saz', 'sazende'].map((ad) => join(KÖK, 'kaynak', ad + '.kalem')),
  ekMetin: 'iş dene()\n    sazende()\n    döngü kare(): geç',      // çıkınca sessiz bir sayfa gelir
});
const satır = (d) => 416 - 24 * (d + 4);               // derecenin ekrandaki çizgisi

class Okur extends Başsız {
  constructor() { super(derlenmiş, { kareMs: 40 }); this.sesKaydı = true; this.senaryo('bekle 3'); }

  değer(ad) { return this.makine.sözcük[derlenmiş.derleyici.simgeler.get(ad).değer]; }
  perdesi(d, dizi = 'İnen') { return this.makine.sözcük[(this.değer(dizi) >> 2) + d]; }
  get makam() { const y = this.makine.sözcük[this.değer('Makam') >> 2]; return metne(this.makine.bayt.slice(y, y + 24)).replace(/\0.*/s, ''); }

  // Senaryoyu oynar, o sırada kuyruğa konan sesi verir.
  dinle(senaryo) { this.sesler = []; this.senaryo(senaryo); return this.sesler.flatMap((p) => [...p]); }

  // Sayfadan çıkar: tel birden kesilmemeli, sönmeli; sonra hiçbir şey çalmamalı.
  çık(nasıl) {
    const son = this.dinle(nasıl + '; bekle 3');
    assert.equal(this.değer('Çalan'), 0, 'çıkınca çalan bir şey kaldı');
    assert.ok(tepe(son.slice(-40)) < 200, `son örnekler: ${son.slice(-5)}`);
    for (let i = son.length - 2048; i < son.length; i += 256) assert.ok(tepe(son.slice(i, i + 256)) <= 33000 * (son.length - i) / 2048);
    assert.deepEqual(this.dinle('bekle 25'), [], 'çıktıktan sonra da ses geldi');
  }
}

test('parmakla: okur söze girer, makine karşılık verir, taksim dolaba konur', () => {
  const b = new Okur();
  assert.ok(tepe(b.dinle('bekle 60')) > 3000, 'sayfa açılınca çalmıyor');
  assert.equal(b.makam, 'Hicaz');
  for (const d of [0, 4, 9]) {                         // başparmak titrese de dokunulan çizgi çalar
    b.senaryo(`bas 200 ${satır(d) + 9}; sürükle 204 ${satır(d) + 5} 3; sürükle 197 ${satır(d) + 11} 3`);
    assert.equal(b.değer('Taksim'), 0);
    assert.ok([b.perdesi(d), b.perdesi(d, 'Çıkan')].includes(b.değer('Varılan')), `${d}. çizgi`);
    b.senaryo('kaldır; bekle 4');
  }
  b.senaryo(`bas 200 ${satır(4)}; sürükle 200 ${satır(5)} 8`);
  assert.equal(b.değer('Varılan'), b.perdesi(5), 'kayan parmak komşu perdeye varmadı');
  b.senaryo('bekle 60');
  assert.equal(b.değer('Taksim'), 0, 'okur daha bırakmamıştı');
  assert.ok(tepe(b.dinle('kaldır; bekle 60')) > 3000);
  assert.deepEqual([b.değer('Taksim'), b.değer('Bölüm')], [1, 10], 'okur duraladı, karşılık gelmedi');
  b.senaryo('bekle 250');
  assert.equal(b.değer('Taksim'), 0, 'karşılık bitmedi');

  b.senaryo('dokun 108 469; dokun 108 494');           // Segâh, Ud
  assert.deepEqual([b.makam, b.değer('Sazende_çalgısı'), b.değer('Taksim')], ['Segâh', 1, 1]);
  b.senaryo('dokun 200 493');
  assert.equal(b.değer('Taksim'), 0, 'Sus');
  b.senaryo('dokun 200 493; bekle 90');
  assert.equal(b.değer('Taksim'), 1, 'Taksim et');
  b.senaryo('dokun 300 493; bekle 110; dokun 120 493');         // Bütün taksim, Dolaba koy
  const dolap = Buffer.from(b.saklanan ?? []);
  assert.match(metne(dolap.subarray(16, 40)), /^Segâh taksim \d+\0/);
  assert.equal(dolap.readInt32LE(12), 24576, 'resim bir ekran boyunda olmalı');
  assert.ok(dolap.subarray(40, 40 + 22 * 48).every((x) => !x), 'başlık resme girmemeli');
  b.senaryo('dokun 240 493; bekle 5');                 // Yeni taksim
  assert.equal(b.değer('Taksim'), 1);
  b.senaryo('bekle 60');
  b.çık('dokun 40 10');
});

test('klavyeyle: perdeler, makamlar, çalgılar, düğmeler', () => {
  const b = new Okur();
  b.senaryo('tuş sağ; tuş sağ; tuş sol; tuş aşağı; bekle 20');
  assert.deepEqual([b.makam, b.değer('Sazende_çalgısı')], ['Nihavend', 1]);
  [...'vcxzasdfghjklşi'].forEach((h, i) => {
    b.senaryo(`tuş ${h}; bekle 2`);
    assert.equal(b.değer('Varılan'), b.perdesi(i - 4, i ? 'Çıkan' : 'İnen'), h);
  });
  b.senaryo('tuş boşluk');
  assert.equal(b.değer('Taksim'), 1);
  b.senaryo('bekle 50; tuş boşluk');
  assert.equal(b.değer('Taksim'), 0);
  b.senaryo('tuş sekme; tuş sekme; tuş giriş; bekle 110');      // Bütün taksim
  b.senaryo('tuş sekme; tuş giriş');
  assert.ok(b.saklanan, 'Dolaba koy');
  b.senaryo('tuş boşluk; bekle 40');
  assert.equal(b.değer('Taksim'), 1, 'yeni taksim');
  b.çık('tuş çık');
});

test('rastgele dokunan, sürükleyen, tuşlara basan bir okur sayfayı bozamaz', () => {
  const b = new Okur(), tuşlar = [...'vcxzasdfghjklşi', 'boşluk', 'sol', 'sağ', 'yukarı', 'giriş', 'sekme', 'sil'];
  let t = 12345, enGür = 0;
  const r = (n) => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return (t >>> 1) % n; };
  const nokta = () => `${r(360)} ${24 + r(488)}`;
  for (let i = 0; i < 140; i++) {
    const ne = r(10), ses = b.dinle(ne < 4 ? `dokun ${nokta()}`
      : ne < 7 ? `bas ${nokta()}; sürükle ${nokta()} ${1 + r(8)}; sürükle ${nokta()} 3; kaldır`
        : ne < 9 ? `tuş ${tuşlar[r(tuşlar.length)]}` : `bekle ${1 + r(60)}`);
    enGür = Math.max(enGür, tepe(ses));
  }
  assert.ok(enGür > 3000 && enGür < 32767, `tepe ${enGür}`);
  b.çık('tuş çık');
});
