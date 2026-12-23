// Mangala'nın kuralı: makinede çalışan hamle_yap (kaynak/mangala.kalem), resmî talimatın 22. maddesinin
// aşağıdaki bağımsız yazımıyla rastgele konumlarda aynı sonucu veriyor mu? Kaynak: belgeler/kaynakca.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';

const TUR = 200, N = 128, TAHTALAR = 0xC6000, EKRAN = 0xC0000;
const kaynak = readFileSync(new URL('../kaynak/mangala.kalem', import.meta.url), 'utf8');
const baş = kaynak.indexOf('iş boşaldı'), kural = kaynak.slice(baş, kaynak.indexOf('# ----', baş));

// k = { ben: altı kuyum, hazinem, o: rakibin altı kuyusu, hazinesi }; i, oynanan kuyu (0 .. 5).
function madde22({ ben, hazinem, o, hazinesi }, i) {
  ben = [...ben]; o = [...o];
  let avuç = ben[i], yer = i, boştu = false, yine = false;
  ben[i] = 0;
  if (avuç > 1) { ben[i] = 1; avuç--; }              // c, ç: ilk taş alındığı kuyuya; d: tek taş yandakine
  for (; avuç > 0; avuç--) {                         // e: sağa doğru; rakibin hazinesi atlanır
    yer = (yer + 1) % 13;                            // 0-5 kuyularım, 6 hazinem, 7-12 rakibin kuyuları
    if (yer < 6) { boştu = ben[yer] === 0; ben[yer]++; } else if (yer === 6) hazinem++; else o[yer - 7]++;
  }
  if (yer === 6) yine = true;                        // f/1: son taş hazineme düştü
  else if (yer < 6) {                                // f/2: son taş boş kuyuma düştü, karşısı dolu
    if (boştu && o[5 - yer]) { hazinem += o[5 - yer] + ben[yer]; o[5 - yer] = ben[yer] = 0; }
  } else if (o[yer - 7] % 2 === 0) { hazinem += o[yer - 7]; o[yer - 7] = 0; }   // f/3: çift yaptı
  const top = (d) => d.reduce((x, y) => x + y, 0);
  if (!top(ben)) { hazinem += top(o); o.fill(0); }   // ı: kalanlar, taşı biten oyuncunundur
  else if (!top(o)) { hazinesi += top(ben); ben.fill(0); }
  return { ben, hazinem, o, hazinesi, yine };
}

let tohum = 1;
const rast = (n) => { tohum = Math.imul(tohum, 1664525) + 1013904223 | 0; return (tohum >>> 8) % n; };
const dolu = (d) => d.some((x) => x);
const açılış = () => ({ ben: Array(6).fill(4), hazinem: 0, o: Array(6).fill(4), hazinesi: 0 });
let oyun = açılış();

// Konumların yarısı baştan oynanan oyunlardan, yarısı gelişigüzel dağıtılmış 48 taştan gelir.
function konum(sıra) {
  if (sıra & 1) {
    if (!dolu(oyun.ben) || !dolu(oyun.o)) oyun = açılış();
    const bu = oyun, olur = [0, 1, 2, 3, 4, 5].filter((i) => bu.ben[i]), s = madde22(bu, olur[rast(olur.length)]);
    oyun = s.yine ? s : { ben: s.o, hazinem: s.hazinesi, o: s.ben, hazinesi: s.hazinem };
    return bu;
  }
  for (;;) {
    const y = { ben: Array(6).fill(0), hazinem: 0, o: Array(6).fill(0), hazinesi: 0 }, az = 1 + rast(6);
    for (let i = 0; i < 48; i++) {
      const j = rast(4 + az * 2);
      if (j < az) y.ben[(j * 5 + az) % 6]++; else if (j < 2 * az) y.o[(j * 5 + 1) % 6]++;
      else if (j & 1) y.hazinem++; else y.hazinesi++;
    }
    if (dolu(y.ben) && dolu(y.o)) return y;
  }
}

test('mangala, resmî talimattaki gibi oynar', () => {
  const b = new Başsız(sistemiDerle({ sessiz: true, uygulama: 'sınama', ekMetin: kural + `
iş sınama()
    q = yer(64)
    döngü
        döngü a = 0 .. ${N}
            döngü i = 1 .. 7
                r = EKRAN + (a * 6 + i - 1) * 32
                eğer ${TAHTALAR}{a * 16 + i}
                    r{16} = hamle_yap(${TAHTALAR} + a * 16, i, q)
                    kopyala(r, q, 16)
        aygıt(1, EKRAN)
` }));
  let sayı = 0;
  for (let tur = 0; tur <= TUR; tur++) {
    const konumlar = Array.from({ length: N }, (_, sıra) => konum(sıra)), bayt = b.makine.bayt;
    konumlar.forEach((k, a) => bayt.set([0, ...k.ben, k.hazinem, 8, ...k.o, k.hazinesi], TAHTALAR + a * 16));
    b.kareYürüt();
    if (!tur) continue;                              // ilk karede sistem açılır
    konumlar.forEach((k, a) => k.ben.forEach((taş, i) => {
      if (!taş) return;
      const p = EKRAN + (a * 6 + i) * 32, s = madde22(k, i);
      const ben = [0, ...s.ben, s.hazinem], o = [8, ...s.o, s.hazinesi];
      assert.deepEqual([...bayt.subarray(p, p + 17)], [...s.yine ? [...ben, ...o] : [...o, ...ben], +s.yine],
        `${JSON.stringify(k)}, ${i + 1}. kuyu`);
      sayı++;
    }));
  }
  assert.ok(sayı > 90000, `yalnız ${sayı} hamle denendi`);
});

// ---------------------------------------------------------------------- oyunun kendisi

const YOL = new URL('../kaynak/mangala.kalem', import.meta.url).pathname;
const BÜTÇE = 1300000;                               // bir karede en çok bu kadar komut

// Oyunu açar; parmakla ve tuşla oynatır. Okurun sırası gelince Bekliyor 1 olur. Sınama uzamasın
// diye bir kare 100 ms sayılır; bir karenin komut sayısı bundan etkilenmez.
function oyunuAç() {
  const d = sistemiDerle({ sessiz: true, ek: [YOL], uygulama: 'mangala' }), b = new Başsız(d, { kareMs: 100 });
  const genel = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
  const oku = (ad, n) => [...b.makine.bayt.subarray(genel(ad), genel(ad) + n)];
  b.kareYürüt();                                     // sistemin açılışı bütçeye girmez
  b.komutlar.length = 0;
  const o = {
    b, genel, tahta: () => oku('Tahta', 16), duran: () => oku('Duran', 16),
    kare(n) { while (n--) b.kareYürüt(); },
    bekle() { let n = 0; do { b.kareYürüt(); assert.ok(++n < 2000, `takıldı: ${o.tahta()}`); } while (!genel('Bekliyor')); },
    dokun(x, y) { b.dokun(3, x, y); o.kare(2); b.dokun(5, x, y); o.kare(2); },
    düğme(ad) { const [x, y] = { 'Geri al': [39, 69], Kurallar: [39, 43], Çırak: [54, 497], Kalfa: [138, 497], Usta: [222, 497], Arkadaş: [306, 497] }[ad]; o.dokun(x, y); },
    kuyu(i) {                                        // sıradakinin i kuyusuna dokunur
      const yer = i ^ o.tahta()[0], q = 0x4000000 / (41358 - (yer > 7 ? 15 - yer : yer) * 1024);
      o.dokun(Math.round(180 + (yer > 7 ? 481 : -481) * q / 16384), Math.round(q - 1560));
    },
    tuş(...t) { for (const a of t) { b.tuş(a); o.kare(1); b.tuş(a, 2); o.kare(1); } },
  };
  o.bekle();
  return o;
}

// Tahtayı madde22'nin diline çevirir, i kuyusu oynanınca olması gereken tahtayı verir.
const çöz = (t) => ({ ben: t.slice(1, 7), hazinem: t[7], o: t.slice(9, 15), hazinesi: t[15] });
function beklenen(t, i) {
  const s = madde22(çöz(t), i - 1), ben = [t[0], ...s.ben, s.hazinem], o = [t[8], ...s.o, s.hazinesi];
  return s.yine ? [...ben, ...o] : [...o, ...ben];
}
// Sayfada duran taşlar: tahtanın i kuyusu sayfanın i ^ yan yeridir. 0 avuçtur; 8 taş değil, yandır.
const sayfadaki = (t) => t.map((_, k) => k === 0 ? 0 : t[k ^ t[0]]);

test('parmakla, okla oynanır; son hamle geri alınır; kurallar okunur', () => {
  const o = oyunuAç(), baş = o.tahta();
  assert.deepEqual(baş, [0, 4, 4, 4, 4, 4, 4, 0, 8, 4, 4, 4, 4, 4, 4, 0]);
  o.kuyu(4);                                         // dördüncü taş hazineye düşer, sıra geçmez
  o.bekle();
  const orta = o.tahta();
  assert.deepEqual(orta, beklenen(baş, 4));
  o.tuş('aşağı', 'aşağı', 'giriş');                  // ikinci kuyu
  o.bekle();                                         // çırak da oynadı, sıra yine okurda
  assert.equal(o.tahta()[0], 0);
  assert.notDeepEqual(o.tahta(), orta);
  assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  o.düğme('Geri al'); o.bekle();
  assert.deepEqual(o.tahta(), orta);
  assert.deepEqual(o.duran(), sayfadaki(orta));
  o.düğme('Geri al'); o.düğme('Geri al'); o.bekle(); // başlangıçtan öteye gidilmez
  assert.deepEqual(o.tahta(), baş);
  o.düğme('Kurallar'); o.kare(3);
  assert.equal(o.genel('Bekliyor'), 0);
  o.tuş('giriş'); o.bekle();
  o.tuş('giriş'); o.kare(5);                         // kapanınca hiçbir düğme seçili kalmaz
  assert.deepEqual(o.tahta(), baş);
  o.tuş('sol', 'sol', 'sol', 'giriş');               // soldan üçüncü düğme: usta; bu kez o başlar
  o.bekle();
  assert.equal(o.genel('Rakip'), 3);
  assert.equal(o.tahta().reduce((x, y) => x + y), 56);
  assert.ok(Math.max(...o.b.komutlar) < BÜTÇE, `bir kare ${Math.max(...o.b.komutlar)} komut`);
});

test('iki kişi: her hamle kurala, sayfadaki her taş tahtaya uyar', () => {
  const o = oyunuAç();
  o.düğme('Arkadaş'); o.bekle();
  for (let hamle = 0; hamle < 300; hamle++) {
    const t = o.tahta(), olur = [1, 2, 3, 4, 5, 6].filter((i) => t[i]);
    if (!olur.length) { assert.equal(t[7] + t[15], 48); assert.ok(hamle > 10); return; }
    const i = olur[rast(olur.length)];
    o.kuyu(i); o.bekle();
    assert.deepEqual(o.tahta(), beklenen(t, i), `${t}, ${i}. kuyu`);
    assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  }
  assert.fail('oyun bitmedi');
});

test('oyun, sayfa kapanınca durur, açılınca sürer; en iyi sonuç dolapta kalır', () => {
  const o = oyunuAç();
  o.kuyu(1); o.kare(2);
  o.tuş('çık');                                      // taşlar havadayken çıkılır
  o.bekle();                                         // sınama düzeni sayfayı yeniden açar
  assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  assert.equal(o.tahta().reduce((x, y) => x + y), 56);
  assert.ok(o.tahta()[7] + o.tahta()[15] || o.genel('Hamle_sayısı') > 1, 'oyun baştan başladı');
  for (let t = o.tahta(); t.slice(1, 7).some((x) => x); t = o.tahta()) { o.kuyu([6, 5, 4, 3, 2, 1].find((i) => t[i])); o.bekle(); }
  const t = o.tahta(), benim = t[7 ^ t[0]];
  assert.equal(Buffer.from(o.b.saklanan).toString('latin1').match(/mangala sonu.lar.\0+0(.)00/)[1].charCodeAt(0) - 48, benim);
});

// Bilgisayar oyuncular birbiriyle oynar: her açılış iki kez, yer değiştirerek. İyi olanın aldığı
// puanın oranını döndürür (yenmek 1, berabere 1/2). Bir kare burada 240 ms sayılır, yani usta asıl
// süresinin ancak on dörtte biri kadar düşünür.
function karşılaştır(iyi, kötü, oyun) {
  const SONUÇ = 0xCC000 + 8192;                      // TAMPONLAR'ın boş bir köşesi
  const b = new Başsız(sistemiDerle({ sessiz: true, ek: [YOL], uygulama: 'karşılaşma', ekMetin: `
iş karşılaşma()
    sonuç = ${SONUÇ}
    döngü n = 0 .. ${oyun}
        yan = (n & 1) * 8                                 # iyi oyuncunun yanı
        eğer değil yan
            yeni_oyun()
            döngü k = 0 .. 4: hamle_yap(Tahta, 1 + rastgele(6), Tahta + 32); kopyala(Tahta, Tahta + 32, 16)
            kopyala(Hamleler, Tahta, 16)
        kopyala(Tahta, Hamleler, 16)
        döngü değil boşaldı(Tahta)
            Rakip = ${kötü}
            eğer Tahta{0} == yan: Rakip = ${iyi}
            hamle_düşün()
            hamle_yap(Tahta, Aday, Tahta + 32)
            kopyala(Tahta, Tahta + 32, 16)
        sonuç[n + 1] = Tahta{Tahta{0} ^ yan ^ 7}
    sonuç[0] = 1
    döngü kare(): geç
` }), { kareMs: 240 }), sonuç = b.makine.sözcük.subarray(SONUÇ / 4, SONUÇ / 4 + oyun + 1);
  while (!sonuç[0]) b.kareYürüt();
  return [...sonuç.subarray(1)].reduce((x, taş) => x + (taş > 24 ? 1 : taş === 24 ? 0.5 : 0), 0) / oyun;
}

test('usta kalfayı, kalfa çırağı yener', () => {
  const kalfa = karşılaştır(2, 1, 200), usta = karşılaştır(3, 2, 10);
  assert.ok(kalfa > 0.65, `kalfa çırağa karşı ${kalfa}`);
  assert.ok(usta > 0.65, `usta kalfaya karşı ${usta}`);
});
