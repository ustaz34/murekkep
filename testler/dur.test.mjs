// DUR tuşuna en olmadık anda basılınca geride bozuk bir şey kalmaz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';
import { bayta } from '../js/harfler.js';
import { EKRAN } from '../js/makine.js';

const d = sistemiDerle({ sessiz: true });
const aç = (bölüm) => {
  const b = new Başsız(d).bölümeGit(bölüm);
  b.genel = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
  b.dizi = (ad, n) => [...b.makine.bayt.subarray(b.genel(ad), b.genel(ad) + n)];
  return b;
};

test('mangala: taşlar yürürken DUR, sonra yeniden oynamak', () => {
  const b = aç(5);
  const oyna = (kuyu) => {
    for (let i = 0; i < 14 && b.genel('Aday') !== kuyu; i++) b.senaryo('tuş aşağı');
    b.senaryo('tuş giriş');
  };
  b.senaryo('bekle 200');
  oyna(2);
  for (let i = 0; !b.dizi('Duran', 1)[0]; i++) { assert.ok(i < 300, 'taş ele alınmadı'); b.kareYürüt(); }
  b.senaryo('bekle 12; kes; bekle 60; tuş giriş; bekle 200');
  assert.equal(b.dizi('Duran', 1)[0], 0, 'elde taş kaldı');
  oyna(2);
  for (let i = 0; i < 400; i++) b.kareYürüt(2e8);
  const taş = b.dizi('Duran', 16);
  taş[8] = 0;                                        // kuyu değil, sayımın bekçisi
  assert.equal(taş.reduce((x, y) => x + y), 48);
});

test('matbaa: derlerken DUR, derleyicinin adlarını bozmaz', () => {
  for (const komut of [1e6, 1.6e6]) {
    const b = aç(7), m = b.makine;
    const adlar = () => b.genel('Genel'), önce = adlar();
    b.senaryo('tuş sekme'); b.tuş('giriş'); b.kareYürüt(); b.tuş('giriş', 2);
    for (let n = 0; n < komut;) {
      const s = m.sayaç;
      if (m.durum === EKRAN) m.yanıtla(b.ms += 16);
      m.yürüt(1e5);
      n += m.sayaç - s;
    }
    assert.notEqual(adlar(), önce, 'DUR derlemenin ortasına denk gelmedi');
    m.kes();
    b.senaryo('bekle 60');
    assert.equal(adlar(), önce);
  }
});

test('meddah: beyin sayfası düşerken DUR, sonraki açılışı karartmaz', () => {
  const şair = readFileSync(new URL('../veri/sair/sair.bin', import.meta.url)), baş = Buffer.alloc(28);
  baş.set(bayta('şair')); baş.writeInt32LE(-şair.length, 24);
  const b = aç(6);
  b.taranacak.push(Buffer.concat([baş, şair]));
  b.senaryo('bekle 600; dokun 180 476');
  for (let i = 0; !b.genel('Örtü'); i++) { assert.ok(i < 100, 'sayfa okunmadı'); b.kareYürüt(); }
  b.senaryo('bekle 40; kes; bekle 40; tuş giriş; bekle 300');
  assert.equal(b.genel('Örtü'), 0);
});

test('hattat: geri alma 48 adımda durur, başa sarmaz', () => {
  const b = aç(2);
  const mürekkep = () => {
    let n = 0;
    for (let i = b.adres + 22 * 48; i < b.adres + 456 * 48; i++) for (let v = b.makine.bayt[i]; v; v &= v - 1) n++;
    return n;
  };
  for (let i = 0; i < 60; i++) b.senaryo(`dokun ${20 + i % 12 * 28} ${50 + Math.floor(i / 12) * 60}`);
  const dolu = mürekkep();
  for (let i = 0; i < 48; i++) b.senaryo('dokun 298 472');
  const son = mürekkep();
  assert.ok(son > 0 && son < dolu / 2, `${dolu} → ${son}`);
  for (let i = 0; i < 5; i++) b.senaryo('dokun 298 472');
  assert.equal(mürekkep(), son);
});
