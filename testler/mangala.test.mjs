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
const SONUÇLAR = 0xCC000 + 8192;                     // TAMPONLAR'ın oyunun yazmadığı köşesi

// Oyunu açar; parmakla ve tuşla oynatır. Okurun sırası gelince Bekliyor 1 olur. Sınama uzamasın
// diye bir kare kareMs sayılır; bir karenin komut sayısı bundan etkilenmez.
let sistem;                                          // bir kez derlenir
function oyunuAç(kareMs) {
  sistem ??= sistemiDerle({ sessiz: true, ek: [YOL], uygulama: 'mangala' });
  const b = new Başsız(sistem, { kareMs });
  const genel = (ad) => b.makine.sözcük[sistem.derleyici.simgeler.get(ad).değer];
  const oku = (ad, n) => [...b.makine.bayt.subarray(genel(ad), genel(ad) + n)];
  b.kareYürüt();
  b.komutlar.length = 0;                             // sistemin açılışı bütçeye girmez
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

// t tahtasında i kuyusu oynanınca, madde22'ye göre olması gereken tahta
function beklenen(t, i) {
  const s = madde22({ ben: t.slice(1, 7), hazinem: t[7], o: t.slice(9, 15), hazinesi: t[15] }, i - 1);
  const ben = [t[0], ...s.ben, s.hazinem], o = [t[8], ...s.o, s.hazinesi];
  return s.yine ? [...ben, ...o] : [...o, ...ben];
}
// Sayfada duran taşlar: tahtanın i kuyusu, sayfanın i ^ yan yeridir; 0 avuçtur.
const sayfadaki = (t) => t.map((_, k) => k && t[k ^ t[0]]);

test('parmakla, okla oynanır; son hamle geri alınır; kurallar okunur', () => {
  const o = oyunuAç(100), baş = o.tahta();
  assert.deepEqual(baş, [0, 4, 4, 4, 4, 4, 4, 0, 8, 4, 4, 4, 4, 4, 4, 0]);
  o.kuyu(4); o.bekle();                              // dördüncü taş hazineye düşer, sıra geçmez
  const orta = o.tahta();
  assert.deepEqual(orta, beklenen(baş, 4));
  o.tuş('yukarı', 'yukarı');                         // en alttakinin üstündeki
  assert.equal(o.genel('Aday'), 5);
  o.tuş('giriş'); o.bekle();                         // çırak da oynar
  assert.equal(o.tahta()[0], 0);
  assert.notDeepEqual(o.tahta(), orta);
  assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  o.düğme('Geri al'); o.bekle();
  assert.deepEqual(o.tahta(), orta);
  assert.deepEqual(o.duran(), sayfadaki(orta));
  o.düğme('Geri al'); o.düğme('Geri al'); o.bekle(); // başlangıçtan öteye gidilmez
  assert.deepEqual(o.tahta(), baş);
  o.düğme('Kurallar'); o.kare(25);                   // önce şekil oyulur
  assert.equal(o.genel('Bekliyor'), 0);
  o.tuş('giriş'); o.bekle();
  o.tuş('giriş'); o.kare(5);                         // sayfa kapanınca seçili düğme kalmaz
  assert.deepEqual(o.tahta(), baş);
  o.tuş('sol', 'sol', 'sol', 'sol', 'giriş');        // Kurallar, Geri al, Arkadaş, Usta
  o.bekle();                                         // bu kez usta başlar
  assert.equal(o.genel('Rakip'), 3);
  assert.notDeepEqual(o.tahta(), baş);
  assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  o.düğme('Geri al'); o.bekle();                     // yanlışlıkla başlanan oyundan eskisine dönülür
  assert.equal(o.genel('Rakip'), 1);
  assert.deepEqual(o.tahta(), baş);
  const en = Math.max(...o.b.komutlar);
  assert.ok(en < 1.2e6, `bir karede ${en} komut`);
});

test('iki kişi: her hamle kurala, sayfadaki her taş tahtaya uyar', () => {
  const o = oyunuAç(400);
  o.düğme('Arkadaş'); o.bekle();
  for (let hamle = 0; ; hamle++) {
    const t = o.tahta(), olur = [1, 2, 3, 4, 5, 6].filter((i) => t[i]);
    assert.deepEqual(o.duran(), sayfadaki(t));
    if (!olur.length) { assert.equal(t[7] + t[15], 48); assert.ok(hamle > 10); return; }
    const i = olur[rast(olur.length)];               // bir hamle parmakla, bir hamle okla
    if (hamle & 1) o.kuyu(i); else o.tuş(...Array(t[0] ? 7 - i : i).fill('aşağı'), 'giriş');
    o.bekle();
    assert.deepEqual(o.tahta(), beklenen(t, i), `${t}, ${i}. kuyu`);
  }
});

test('oyun, sayfa kapanınca durur, açılınca sürer; en iyi sonuç dolapta kalır', () => {
  const o = oyunuAç(100);
  o.kuyu(4); o.bekle();
  const ara = o.tahta();
  o.tuş('çık'); o.bekle();                           // sınama düzeni kapanan sayfayı yeniden açar
  assert.deepEqual(o.tahta(), ara);
  o.kuyu(1); o.kare(1);
  o.tuş('çık'); o.bekle();                           // bu kez taşlar avuçtayken: hamle yine de oynanmış olur
  assert.notDeepEqual(o.tahta(), ara);
  assert.deepEqual(o.duran(), sayfadaki(o.tahta()));
  const dolapta = () => Buffer.from(o.b.saklanan).toString('latin1').match(/mangala sonu.lar.\0+(0.00)/)[1];
  for (const [hazinem, kalan] of [[25, 30], [20, 30], [30, 35]]) {     // son taş; karşıda beş taş var
    o.b.makine.bayt.set([0, 0, 0, 0, 0, 0, 1, hazinem - 1, 8, 0, 5, 0, 0, 0, 0, 43 - hazinem], o.genel('Tahta'));
    o.kare(60); o.kuyu(6); o.bekle(); o.kare(2);
    assert.deepEqual(o.tahta().filter((x) => x), [hazinem + 5, 8, 43 - hazinem]);
    assert.equal(dolapta(), `0${String.fromCharCode(48 + kalan)}00`);  // yalnız daha iyisi yazılır
  }
  o.düğme('Usta'); o.bekle(); o.kuyu(1);
  while (!o.tahta()[0]) o.kare(1);
  o.kare(2);
  const t = o.tahta();
  o.tuş('çık'); o.kare(2);                           // usta düşünürken çıkılırsa aklına ilk geleni oynamaz
  assert.deepEqual(o.tahta(), t);
});

// ---------------------------------------------------------------------- bilgisayar oyuncular

// Kusursuz oyun: iki yan da en iyisini oynarsa, sırası gelenin hazinesi öbüründen kaç taş çok olur?
const çözülen = new Map();
function sonu(k) {
  const fark = k.hazinem - k.hazinesi, ad = `${k.ben}|${k.o}`;
  if (!dolu(k.ben) || !dolu(k.o)) return fark;
  if (!çözülen.has(ad)) çözülen.set(ad, Math.max(...k.ben.map((taş, i) => taş ? hamleninSonu(k, i) - fark : -99)));
  return fark + çözülen.get(ad);
}
function hamleninSonu(k, i) {
  const s = madde22(k, i);
  return s.yine ? sonu(s) : -sonu({ ben: s.o, hazinem: s.hazinesi, o: s.ben, hazinesi: s.hazinem });
}

test('oyun sonunda usta hiç yanılmaz, kalfa az, çırak çok yanılır', () => {
  const SAYI = 200, konumlar = [];
  while (konumlar.length < SAYI) {                   // kuyularda beş ile sekiz arasında taş kalmış
    const kuyu = Array(12).fill(0), n = 5 + rast(4), hazinem = rast(49 - n);
    for (let i = 0; i < n; i++) kuyu[rast(12)]++;
    const k = { ben: kuyu.slice(0, 6), hazinem, o: kuyu.slice(6), hazinesi: 48 - n - hazinem };
    if (dolu(k.ben) && dolu(k.o)) konumlar.push(k);
  }
  const b = new Başsız(sistemiDerle({ sessiz: true, ek: [YOL], uygulama: 'sınama', ekMetin: `
iş sınama()
    Kapandı = 0; Seçilen = 0
    kare()
    döngü p = ${SONUÇLAR} .. ${SONUÇLAR + SAYI * 32} adım 32
        kopyala(Tahta, p, 16)
        döngü r = 1 .. 4
            Rakip = r; Soluk = 4000                       # usta bir karelik düşünür
            hamle_düşün()
            p{16 + r} = Aday
    p = ${SONUÇLAR}; p{16} = 1
    döngü kare(): geç
` }), { kareMs: 1300 }), bellek = b.makine.bayt.subarray(SONUÇLAR);
  b.kareYürüt();
  konumlar.forEach((k, a) => bellek.set([0, ...k.ben, k.hazinem, 8, ...k.o, k.hazinesi, 0], a * 32));
  while (!bellek[16]) b.kareYürüt();
  const [çırak, kalfa, usta] = [1, 2, 3].map((r) => konumlar.reduce((yiten, k, a) => yiten + sonu(k) - hamleninSonu(k, bellek[a * 32 + 16 + r] - 1), 0));
  assert.equal(usta, 0);
  assert.ok(kalfa > 0 && çırak > 1.5 * kalfa, `yitirilen taş: kalfa ${kalfa}, çırak ${çırak}`);
});

test('usta kalfayı, kalfa çırağı yener', () => {     // her açılış iki kez, yer değiştirerek oynanır
  const b = new Başsız(sistemiDerle({ sessiz: true, ek: [YOL], uygulama: 'sınama', ekMetin: `
# "iyi" ile bir altındaki oynar; iyinin puanı döner: galibiyet 2, beraberlik 1
iş karşılaş(iyi, oyun)
    puan = 0
    döngü n = 0 .. oyun
        yan = (n & 1) * 8                                 # iyinin yanı
        eğer değil yan
            yeni_oyun()
            döngü k = 0 .. 4: hamle_yap(Tahta, 1 + rastgele(6), İlk_tahta); kopyala(Tahta, İlk_tahta, 16)
        kopyala(Tahta, İlk_tahta, 16)
        döngü değil boşaldı(Tahta)
            Rakip = iyi - (Tahta{0} != yan); Aday = 0
            döngü değil Aday: hamle_düşün()
            hamle_yap(Tahta, Aday, Tahta + 64)
            kopyala(Tahta, Tahta + 64, 16)
        f = Tahta{Tahta{0} ^ yan ^ 7} - 24
        puan += 1 + (f > 0) - (f < 0)
    dön puan
iş sınama()
    İlk_tahta = yer(32); Seçilen = 0; Kapandı = 0
    kare()
    (${SONUÇLAR})[1] = karşılaş(2, 200)
    (${SONUÇLAR})[2] = karşılaş(3, 32)                    # usta yalnız bir kare boyunca düşünür
    (${SONUÇLAR})[0] = 1
    döngü kare(): geç
` }), { kareMs: 1300 }), sonuç = b.makine.sözcük.subarray(SONUÇLAR / 4);
  while (!sonuç[0]) b.kareYürüt();
  assert.ok(sonuç[1] > 400 * 0.65, `kalfa çırağa karşı ${sonuç[1]} / 400`);
  assert.ok(sonuç[2] > 64 * 0.6, `usta kalfaya karşı ${sonuç[2]} / 64`);
});
