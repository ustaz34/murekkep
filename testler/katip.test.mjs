// Kâtip'i (kaynak/katip.kalem) bir okur gibi kullanır: yazı yazar, çalıştırır, bozar, onarır;
// yalnız parmakla da, yalnız klavyeyle de.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sistemiDerle, Başsız, sıra, dolapYap } from '../araclar/ortak.mjs';
import { bayta, metne, harfKodu } from '../js/harfler.js';

const KÂTİP = new URL('../kaynak/katip.kalem', import.meta.url).pathname;
const kaynak = (ad) => readFileSync(new URL(`../kaynak/${ad}.kalem`, import.meta.url), 'utf8').replace(/\n*$/, '\n');
const kâtibinYolu = sıra().çekirdek.some((d) => d.ad === 'kâtip') ? [] : [KÂTİP];
const derlenmiş = sistemiDerle({ sessiz: true, uygulama: 'kâtip', ek: kâtibinYolu });
const adresi = (ad) => derlenmiş.derleyici.simgeler.get(ad).değer;

const METİN_ÜSTÜ = adresi('METİN_ÜSTÜ');

const ÇALIŞTIR = 0, GERİ_AL = 1, YİNELE = 2, SEÇ = 3, KES = 4, KOPYALA = 5, YAPIŞTIR = 6, BUL = 7, KLAVYE = 8;

// Okurun daha önce yazıp sakladığı dosyalar: { ad: metin }
const dolap = (dosyalar) => dolapYap(Object.fromEntries(Object.entries(dosyalar).map(([ad, m]) => [ad, bayta(m)])));

class Okur extends Başsız {
  constructor(seçenek) { super(derlenmiş, seçenek); this.bekle(2); }

  bekle(n = 1) { for (let i = 0; i < n; i++) this.kareYürüt(); }
  değer(ad) { return this.makine.sözcük[adresi(ad)]; }
  yazı(adres, n = 256) { return metne(this.makine.bayt.slice(adres, adres + n)); }
  sözü(adres) { return this.yazı(adres).replace(/\0.*/s, ''); }

  get metin() { return this.yazı(this.değer('Metin'), this.değer('Metin_sonu') - this.değer('Metin')); }
  get dipnot() { return this.sözü(this.değer('Dipnot')).replace(/\n/g, ' '); }
  get açılan() { return this.sözü(this.değer('Açılan')); }
  get seçili() { const [a, b] = [this.değer('Çapa'), this.değer('İmleç')].sort((x, y) => x - y); return this.yazı(a, b - a); }
  // İmlecin yeri: [satır, sütun], 1'den ve 0'dan başlayarak
  get imleç() { const ö = this.yazı(this.değer('Metin'), this.değer('İmleç') - this.değer('Metin')).split('\n'); return [ö.length, ö.at(-1).length]; }
  // Saklananlar: bilgisayar kapanıp açılsa geriye kalacak olan
  get dolap() {
    const d = {}, b = Buffer.from(this.saklanan ?? dolap({}));
    for (let r = 8; r < b.readInt32LE(4); r += b.readInt32LE(r)) d[metne(b.subarray(r + 8, r + 32)).replace(/\0.*/s, '')] = metne(b.subarray(r + 32, r + 32 + b.readInt32LE(r + 4)));
    return d;
  }

  bas(...tuşlar) { for (const t of tuşlar) { this.tuş(t); this.bekle(); this.tuş(t, 2); this.bekle(); } }
  yaz(metin) { for (const h of metin) { this.tuş(h === '\n' ? 10 : h); this.bekle(); } }
  denetim(harf) { this.olaylar.push(7 << 24 | harfKodu(harf)); this.bekle(2); }
  değ(x, y) { this.dokun(3, x, y); this.bekle(2); this.dokun(5, x, y); this.bekle(2); }
  çubuk(i) { this.değ(i * 40 + 20, this.değer('Görünen') - 13); }
  dur() { this.makine.kes(); this.bekle(2); }

  // Metindeki [satır, sütun]'un ekrandaki yeri
  yeri(satır, sütun) {
    const m = this.metin.split('\n'), p = this.değer('Metin') + m.slice(0, satır - 1).join('\n').length + (satır > 1) + sütun;
    const S = this.değer('Satırlar') >> 2, w = this.makine.sözcük;
    let r = 0; while (r + 1 < this.değer('Satır_sayısı') && w[S + r * 2 + 2] <= p) r++;
    return [6 + (w[S + r * 2 + 1] + p - w[S + r * 2]) * 6, METİN_ÜSTÜ + r * 12 - this.değer('Kaydı') + 6];
  }

  // Dolabın dizinindeki satırların adları
  get dizin() {
    const w = this.makine.sözcük, D = this.değer('Dizin') >> 2;
    const başlık = ['Senin yazdıkların', 'Kâğıttakiler', 'Sistemin kaynağı', 'yeni bir yazı'];
    return Array.from({ length: this.değer('Dizin_n') }, (_, i) => başlık[w[D + i]] ?? this.sözü(w[w[D + i] >> 2]));
  }
  // Dizinde bir ada dokunur. Ad ekranda yoksa önce en başa kadar, sonra aşağı doğru kaydırıp arar.
  satırıDeğ(ad, x = 100) {
    for (const yön of [0, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1]) {
      if (yön) this.sürü(200, 250 - yön * 100, 200, 250 + yön * 100);
      const bulunan = this.ara(ad, { x: 28 });
      if (bulunan) { this.son_y = bulunan[1] + 8; this.değ(x, this.son_y); return; }
    }
    assert.fail(`dizinde “${ad}” yok`);
  }
  // Parmağı yavaşça sürükler; bırakmadan önce bekler ki sayfa süzülmesin
  sürü(x0, y0, x1, y1) {
    this.dokun(3, x0, y0); this.bekle(2);
    for (let i = 1; i <= 10; i++) { this.dokun(4, Math.round(x0 + (x1 - x0) * i / 10), Math.round(y0 + (y1 - y0) * i / 10)); this.bekle(); }
    this.dokun(4, x1, y1 + 1); this.dokun(4, x1, y1); this.bekle(30);
    this.dokun(5, x1, y1); this.bekle(2);
  }
  aç(ad) { this.satırıDeğ(ad); assert.equal(this.açılan, ad); }
  yeni(ad) { this.satırıDeğ('yeni bir yazı'); this.yaz(ad); this.bas('giriş'); this.bekle(2); assert.equal(this.açılan, ad); }
  çık() { this.bas('çık'); this.bekle(); }

  // Bu yazı şu anda ekranın neresinde? Harfler bellekteki hurufattan alınır, nokta nokta aranır.
  ara(yazı, { hurufat = 'Defter', kalın = 0, x: sütun } = {}) {
    const F = this.değer(hurufat), { sözcük: w, bayt } = this.makine, E = this.adres >> 2;
    const satır = Array(w[(F >> 2) + 4160]).fill(0n); let en = 0n;
    for (const h of bayta(yazı)) {
      for (let y = 0; y < satır.length; y++) { const s = BigInt(w[(F >> 2) + h * 16 + y] >>> 0); satır[y] |= (kalın ? s | s << 1n : s) << en; }
      en += BigInt(bayt[F + 16384 + h] + kalın);
    }
    const maske = (1n << en) - 1n;
    for (let y = 0; y <= 496; y++) {
      const e = satır.map((_, j) => { let s = 0n; for (let i = 11; i >= 0; i--) s = s << 32n | BigInt(w[E + (y + j) * 12 + i] >>> 0); return s; });
      for (let x = BigInt(sütun ?? 0); x + en <= 360n; x++) {
        if (satır.every((s, j) => (e[j] >> x & maske) === s)) return [Number(x), y];
        if (sütun !== undefined) break;
      }
    }
    return null;
  }
  ekrandaMı(yazı, seçenek) { return !!this.ara(yazı, seçenek); }
  // Ekranın y0 ile y1 arasındaki noktaları bembeyaz mı?
  boşMu(y0, y1) { return this.makine.bayt.subarray(this.adres + y0 * 48, this.adres + y1 * 48).every((b) => !b); }
}

// ---------------------------------------------------------------- dizin

test('dizin üç bölümdür, dokunulan dosya açılır', () => {
  const o = new Okur({ saklanan: dolap({ selam: 'yaz "merhaba"\n' }) });
  const adlar = o.dizin;
  assert.deepEqual(adlar.slice(0, 4), ['Senin yazdıkların', 'selam', 'yeni bir yazı', 'Kâğıttakiler']);
  assert.ok(adlar.indexOf('hat') < adlar.indexOf('Sistemin kaynağı') && adlar.indexOf('Sistemin kaynağı') < adlar.indexOf('sayfa'));
  assert.ok(o.ekrandaMı('Kâğıttakiler', { kalın: 1 }));
  assert.ok(o.ekrandaMı('0,1 KB'));
  o.aç('selam');
  assert.equal(o.metin, 'yaz "merhaba"\n');
  o.çık();
  o.bas('aşağı', 'aşağı', 'giriş');                      // başlıkta giriş tuşu bir şey yapmaz
  assert.equal(o.açılan, '');
  o.bas('aşağı', 'aşağı', 'giriş');
  assert.equal(o.açılan, adlar[adlar.indexOf('Kâğıttakiler') + 2]);
});

test('dizin parmakla kayar, süzülür ve durur', () => {
  const o = new Okur({ saklanan: dolap(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`yazı ${i + 1}`, 'x\n']))) });
  o.aç('derleyici');
  o.çık();
  assert.ok(!o.ekrandaMı('Senin yazdıkların', { kalın: 1 }));
  o.senaryo('bas 200 300; sürükle 200 330 3; kaldır; bekle 2');
  o.komutlar = [];
  o.bekle(180);
  assert.ok(Math.max(...o.komutlar.slice(0, 20)) < 1.2e6);
  assert.ok(Math.max(...o.komutlar.slice(-20)) < 20000, 'süzülüş durmuyor');
});

test('silinecek dosyanın önce üstü çizilir, ikincide silinir', () => {
  const o = new Okur({ saklanan: dolap({ bir: '1\n', iki: '2\n' }) });
  o.satırıDeğ('bir', 346);
  assert.ok(o.ekrandaMı('silinsin mi?'));
  o.satırıDeğ('iki');                                    // başka yere dokunmak vazgeçmektir
  assert.equal(o.açılan, '');
  assert.ok(!o.ekrandaMı('silinsin mi?'));
  o.satırıDeğ('bir', 346); o.değ(346, o.son_y);
  assert.deepEqual(o.dolap, { iki: '2\n' });
  o.bas('sil'); o.bas('sil');                            // klavyeyle de olur
  assert.deepEqual(o.dolap, {});
  assert.ok(!o.dizin.includes('iki'));
});

test('ekran boyundaki dosya resim olarak gösterilir', () => {
  const resim = new Uint8Array(24576).fill(0x55), o = new Okur({ saklanan: dolapYap({ resim }) });
  o.satırıDeğ('resim');
  assert.ok(Buffer.from(o.makine.bayt.slice(o.adres, o.adres + 24576)).equals(Buffer.from(resim)));
  o.sürü(180, 300, 180, 200);                            // resmi kapatan parmak dizine dokunmuş sayılmaz
  assert.equal(o.açılan, '');
  assert.ok(o.ekrandaMı('Senin yazdıkların', { kalın: 1 }));
});

test('başlığa dokunan parmak, altından çıkan sayfayı oynatmaz', () => {
  const o = new Okur({ saklanan: dolap({ p: 'döngü kare(): geç\n' + '# satır\n'.repeat(99) }) });
  const başlık = () => { o.dokun(3, 40, 10); o.bekle(2); };
  const çek = () => { for (let y = 60; y < 460; y += 100) { o.dokun(4, 60, y); o.bekle(); } o.dokun(5, 60, 460); o.bekle(40); };
  o.aç('p');
  o.sürü(150, 400, 150, 200);
  const kaydı = o.değer('Kaydı'), imleç = o.imleç;
  assert.ok(kaydı > 150);
  o.bas('çalıştır'); o.bekle(3);
  başlık(); çek();                                       // programdan metne
  assert.deepEqual([o.açılan, o.değer('Kaydı'), o.imleç], ['p', kaydı, imleç]);
  o.çık();
  o.aç('derleyici');
  başlık();                                              // metinden dizine
  const yer = o.ara('derleyici', { x: 28 });
  çek();
  assert.deepEqual([o.açılan, o.ara('derleyici', { x: 28 })], ['', yer]);
});

test('uzun adın başı alınır', () => {
  const o = new Okur();
  o.satırıDeğ('yeni bir yazı');
  o.yaz('sığmayacak kadar uzun bir ad'); o.bas('giriş'); o.bekle(2);
  assert.equal(o.açılan, 'sığmayacak kadar u');
});

test('dolap dolunca yeni dosya saklanmaz ama eskilere bir şey olmaz', () => {
  const o = new Okur({ saklanan: dolap({ p: 'Ad = yer(24)\ndöngü i = 0 .. 300\n    tampona(Ad); yaz "d{i}",; tampondan()\n    eğer değil dosya_yaz(Ad, "x", 1): yaz "{i} dosya sığdı"; çık\n' }) });
  const boş = 256 - o.değer('Dosya_sayısı');
  o.aç('p');
  o.bas('çalıştır');
  assert.ok(o.ekrandaMı(`${boş} dosya sığdı`));
  o.bas('giriş');
  o.yaz('#'); o.çık();                                   // yer yoksa eskisi de yitmez
  assert.equal(Object.keys(o.dolap).length, boş + 1);
  assert.ok(o.dolap.p.startsWith('Ad = yer'));
  o.satırıDeğ('d0', 346); o.değ(346, o.son_y);
  o.aç('p'); o.yaz('#'); o.çık();
  assert.ok(o.dolap.p.startsWith('#Ad = yer'));
});

// ---------------------------------------------------------------- yazmak ve çalıştırmak

const İLK = `# İlk program
iş selamla(ad, kaç)
    döngü i = 0 .. kaç
        yaz "{i + 1}. Merhaba {ad:metin}!"

selamla("dünya", 3)
`;

test('sıfırdan bir program yazılır, çalıştırılır, saklanır', () => {
  const o = new Okur();
  o.yeni('ilk');
  // Girintiyi düzenleyici koyar; okur yalnız bloktan çıkarken geri siler.
  o.yaz('# İlk program\niş selamla(ad, kaç)\ndöngü i = 0 .. kaç\nyaz "{i + 1}. Merhaba {ad:metin}!"\n');
  o.bas('sil', 'sil');
  o.yaz('\nselamla("dünya", 3)');
  assert.equal(o.metin, İLK.slice(0, -1));
  o.bas('çalıştır');
  for (const s of ['1. Merhaba dünya!', '3. Merhaba dünya!']) assert.ok(o.ekrandaMı(s), s);
  assert.deepEqual(o.dolap, { ilk: İLK });               // son satır sonunu Kâtip ekler
  o.değ(180, 495);                                       // "Bitti — sayfaya dön"
  assert.equal(o.metin, İLK.slice(0, -1));
  o.çık();
  o.aç('ilk');
  assert.equal(o.metin, İLK);
  const yeniden = new Okur({ saklanan: o.saklanan });    // bilgisayar kapanıp açılsa da
  yeniden.aç('ilk');
  assert.equal(yeniden.metin, İLK);
});

test('yanlış, dipnotla gösterilir; imleç yanlışın üstündedir; düzeltilince çalışır', () => {
  const o = new Okur({ saklanan: dolap({ p: 'x = 5\nyaz x\ntopla(x)\nyaz "son"\n' }) });
  o.aç('p');
  o.bas('çalıştır');
  assert.equal(o.dipnot, '¹ 3. satır: “topla” burada bilinmiyor.');
  assert.deepEqual(o.imleç, [3, 0]);
  assert.ok(o.ekrandaMı('¹ 3. satır: “topla” burada bilinmiyor.'));
  for (let i = 0; i < 5; i++) o.bas('ileri-sil');
  assert.equal(o.dipnot, '');
  o.yaz('yaz');
  o.bas('çalıştır');
  assert.ok(o.ekrandaMı('son'));
  o.bas('giriş');
  assert.equal(o.metin, 'x = 5\nyaz x\nyaz(x)\nyaz "son"\n');
});

test('çeşitli yanlışların yeri doğrudur', () => {
  for (const [metin, dipnot, yer] of [
    ['yaz 1 +\nyaz 2\n', '¹ 1. satır: burada bir değer bekleniyordu.', [1, 7]],
    ['a = 1\neğer a\nyaz a\n', '¹ 3. satır: burada daha içeriden başlayan bir satır bekleniyordu.', [3, 0]],
    ['yaz "açık\n', '¹ 1. satır: metnin kapanan tırnağı yok.', [1, 4]],
    ['iş f(a): dön a\n\nyaz f(1, 2)\n', '¹ 3. satır: “f” başka sayıda değer ister.', [3, 4]],
    ['Ölçü = 1\nyaz Ölçü + Öl\n', '¹ 2. satır: “Öl” hiç değer almamış.', [2, 11]],
    ['yaz "{çok_uzun_bir_ad_ki_bir_satıra_sığması_olacak_iş_değil}"', '¹ 1. satır: “çok_uzun_bir_ad_ki_bir_satıra_” burada bilinmiyor.', [1, 6]],
  ]) {
    const o = new Okur({ saklanan: dolap({ p: metin }) });
    o.aç('p');
    o.bas('çalıştır');
    assert.equal(o.dipnot, dipnot);
    assert.deepEqual(o.imleç, yer, metin);
  }
});

test('sonsuz döngü DUR ile, sonsuz çağrı kendiliğinden durur; okur metnine döner', () => {
  const o = new Okur({ saklanan: dolap({ p: 'Sağ = 100; Kip = TERS; Hedef = 0; Taban = 5\ndöngü: Zaman = 7\n', q: 'iş f(n): dön f(n + 1) + 1\nyaz f(0)\n' }) });
  const önce = ['Sağ', 'Kip', 'Hedef', 'Taban', 'Boş', 'Simge_sonu', 'Kod', 'Veri', 'Genel'].map((a) => [a, o.değer(a)]);
  o.aç('p');
  o.tuş('çalıştır');
  o.bekle();
  assert.ok(!o.ekrandaMı('1. satır'));                   // önce programın boş sayfası görünür
  assert.throws(() => o.kareYürüt(2e7), /sonsuz/);
  o.dur();
  assert.equal(o.dipnot, 'Durduruldu.');
  assert.equal(o.açılan, 'p');
  o.yaz('#');
  assert.ok(o.metin.startsWith('#Sağ = 100'));
  o.çık();
  o.bekle(2);
  o.bas('giriş');                                        // dizin o dosyayı gösteriyor
  assert.equal(o.açılan, 'p');
  o.çık();
  for (const [a, d] of önce) assert.equal(o.değer(a), d, a);
  o.aç('q');
  o.bas('çalıştır');
  assert.equal(o.dipnot, 'Bellek doldu. Bir iş durmadan kendini mi çağırıyor?');
  assert.equal(o.metin, 'iş f(n): dön f(n + 1) + 1\nyaz f(0)\n');
});

test('bütün belleği isteyen program da okuru metnine döndürür', () => {
  for (const p of ['döngü: a = yer(10000)\n', 'a = yer(9000000)\n', 'Boş = Taban\ndöngü kare(): a = yer(60000)\n']) {
    const o = new Okur({ saklanan: dolap({ p }) });
    o.aç('p');
    o.yaz('#\n');
    o.bas('çalıştır'); o.bekle(60);
    assert.match(o.dipnot, /^Bellek doldu/);
    assert.equal(o.metin, `#\n${p}`);
    o.denetim('z');
    assert.equal(o.metin, p);
  }
});

test('uygulama gibi belleği baştan kullanan program, saklanan sistemi ezmez', () => {
  const p = 'Boş = Taban\na = yer(400000)\ndoldur(a, 255, 400000)\ndöngü: geç\n';
  const o = new Okur({ saklanan: dolap({ p }) });
  o.aç('p');
  o.tuş('çalıştır');
  assert.throws(() => { for (;;) o.kareYürüt(2e7); }, /sonsuz/);
  o.dur();
  assert.deepEqual([o.dipnot, o.açılan, o.metin], ['Durduruldu.', 'p', p]);
});

test('yazarken DUR tuşuna basmak yazılanı yitirmez', () => {
  const o = new Okur({ saklanan: dolap({ p: 'bir\n' }) });
  o.aç('p');
  o.yaz('iki ');
  o.dur();
  assert.equal(o.metin, 'iki bir\n');
  o.çık();
  assert.deepEqual(o.dolap, { p: 'iki bir\n' });
});

test('program sistemin işlerini gölgeleyebilir, sistem bundan etkilenmez', () => {
  const p = 'iş kutu(a): dön a * 2\niş kâtip(): dön 7\niş harf_bas(h, x, y): yaz "gölge"\nyaz kutu(21) + kâtip()\nHurufat = 0; Defter = 1\nşimdi = yer(100000)\n';
  const o = new Okur({ saklanan: dolap({ p }) });
  o.aç('p');
  for (let i = 0; i < 40; i++) {                         // belleği de geri verir
    o.bas('çalıştır');
    if (!i) assert.ok(o.ekrandaMı('49'));
    o.bas('giriş');
    assert.equal(o.açılan, 'p', `${i}. çalıştırma`);
  }
  assert.equal(o.metin, p);
  o.çık();
  assert.ok(o.ekrandaMı('Senin yazdıkların', { kalın: 1 }));
});

test('kendi döngüsünü kuran programdan başlığa dokunarak ya da çıkış tuşuyla çıkılır', () => {
  const o = new Okur({ saklanan: dolap({ p: 'Sayaç = 0\ndöngü kare(): Sayaç += 1; konum(50, 100); yaz "içeride"\n' }) });
  o.aç('p');
  o.çubuk(ÇALIŞTIR);
  o.bekle(3);
  assert.ok(o.ekrandaMı('içeride'));
  o.değ(40, 10);
  assert.equal(o.açılan, 'p');
  assert.ok(o.ekrandaMı('Sayaç', { hurufat: 'Daktilo' }));
  o.bas('çalıştır'); o.bekle(3); o.bas('çık'); o.bekle(2);
  assert.ok(o.ekrandaMı('Sayaç', { hurufat: 'Daktilo' }));
});

test('biten programın son hâli, yeni bir dokunuşa ya da tuşa kadar ekranda kalır', () => {
  const o = new Okur({ saklanan: dolap({ p: 'döngü kare() ve değil Dokundu: geç\nyaz "tamam"\n\n\n\n' }) });
  o.aç('p');
  o.bas('çalıştır');
  o.dokun(3, 100, 200); o.bekle(5);                      // programı bitiren parmak hâlâ sayfada
  o.dokun(5, 100, 200); o.bekle(5);
  o.bas('aşağı', 'sol');                                 // oyuncunun elinin altındaki oklar
  assert.ok(o.ekrandaMı('tamam'));
  o.değ(100, 60);
  assert.ok(!o.ekrandaMı('tamam'));
  assert.deepEqual(o.imleç, [1, 0]);                     // o dokunuş metne geçmez
  o.bas('çalıştır'); o.değ(100, 200); o.bas('a');
  assert.ok(o.ekrandaMı('Dokundu', { hurufat: 'Daktilo' }));
  assert.ok(o.metin.startsWith('döngü'));                // o tuş da
});

test('programın yazdığı son satır, bitiş şeridinin üstünde kalır', () => {
  for (const kaç of [5, 28, 29, 30, 31, 200]) {
    const o = new Okur({ saklanan: dolap({ p: `döngü i = 1 .. ${kaç + 1}: yaz "satır {i}"\n` }) });
    o.aç('p');
    o.bas('çalıştır');
    const [, y] = o.ara(`satır ${kaç}`, { x: 12 });
    assert.ok(y + 16 <= 484, `${kaç} satırın sonuncusu ${y}. noktada`);
    if (kaç < 29) assert.ok(o.ekrandaMı('satır 1'));     // sığıyorsa kaymaz
    assert.ok(o.boşMu(22, 30));                          // başlığın altında kesik satır kalmaz
  }
});

test('başka bir uygulamadan çalıştırılan program da her şeyi olduğu gibi bırakır', () => {
  const d = sistemiDerle({ sessiz: true, uygulama: 'deneyen', ek: kâtibinYolu, ekMetin: `
iş deneyen()
    Kaçıncı += 1
    eğer Kaçıncı == 1: Birinci = çalıştır("Kaçıncı = 50\\nyaz 42\\n", 20)
    yoksa eğer Kaçıncı == 2: İkinci = çalıştır("yaz 1 +\\n", 8)
    yoksa eğer Kaçıncı == 3: çalıştır("döngü: Kaçıncı += 1\\n", 20)
    yoksa: döngü kare(): geç` });
  const o = new Başsız(d), değer = (ad) => o.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
  const bekle = (n) => { for (let i = 0; i < n; i++) o.kareYürüt(2e7); };
  bekle(3);
  assert.equal(değer('Kaçıncı'), 1);
  o.tuş('giriş');                                        // "Bitti — sayfaya dön"
  assert.throws(() => bekle(3), /sonsuz/);
  assert.deepEqual([değer('Birinci'), değer('İkinci')], [-1, 7]);
  o.makine.kes(); bekle(3);
  assert.equal(değer('Kaçıncı'), 4);
});

// ---------------------------------------------------------------- düzenlemek

test('giriş, geri silme ve sekme girintiyi bilir', () => {
  const o = new Okur();
  o.yeni('g');
  o.yaz('eğer a: dön\n');
  assert.equal(o.metin, 'eğer a: dön\n');
  o.yaz('eğer a            # neden: çünkü\n');
  assert.equal(o.metin.split('\n').at(-1), '    ');
  o.bas('sekme');
  assert.equal(o.metin.split('\n').at(-1), '        ');
  o.yaz('  '); o.bas('sil');
  assert.equal(o.metin.split('\n').at(-1), '        ');
  o.bas('sil');
  assert.equal(o.metin.split('\n').at(-1), '    ');
  o.yaz('x'); o.bas('sil');
  assert.equal(o.metin.split('\n').at(-1), '    ');
  o.yaz('yoksa\n');
  assert.equal(o.metin.split('\n').at(-1), '        ');
  o.yaz('işte = 1\n');
  assert.equal(o.metin.split('\n').at(-1), '        ');
});

test('Türkçe harfler olduğu gibi yazılır ve saklanır', () => {
  const o = new Okur(), m = 'Pijamalı hasta yağız şoföre çabucak güvendi. ĞÜŞİÖÇ âîû “tırnak” — …';
  o.yeni('ğüşıöç');
  o.yaz(m);
  assert.equal(o.metin, m);
  o.denetim('a');
  assert.ok(o.ekrandaMı('yağız şoföre çabucak', { hurufat: 'Daktilo' }));
  o.çık();
  assert.deepEqual(o.dolap, { ğüşıöç: m + '\n' });
});

test('sığmayan satırın sonundaki açıklama bölünmez, alt satıra geçer', () => {
  const kod = 'Üst = 34; Alt = 52      ', o = new Okur({ saklanan: dolap({ p: `${kod}# iki kenarın arası, notaların durduğu yer\n` }) });
  o.aç('p');
  o.denetim('e');
  assert.deepEqual(o.yeri(1, kod.length), [6 + 4 * 6, METİN_ÜSTÜ + 12 + 6]);
  o.bas('yukarı');
  assert.ok(o.imleç[1] < kod.length);
});

test('düz yazı program gibi biçimlenmez, kesme işareti metin başlatmaz', () => {
  const o = new Okur({ saklanan: dolap({ mektup: "Sevgili Ali, iki ve üç\n# Ali'nin evi\nyaz 'a' + 1 ve 'b'\nAd = 1 ve 2\n" }) });
  o.aç('mektup');
  o.bas('aşağı', 'aşağı', 'aşağı', 'aşağı');             // imleç yazıların üstünde durmasın
  const düz = (m) => o.ekrandaMı(m, { hurufat: 'Daktilo' });
  assert.ok(düz('Sevgili Ali, iki ve üç'));              // "ve" kalın değil
  assert.ok(!düz('1 ve') && !düz('Ad = 1 ve'));          // programda kalın
  assert.ok(!düz("'a'"));                                // altı noktalı
  o.yaz("Ali'nin 'evi ve");
  o.bas('yukarı', 'yukarı');
  assert.ok(düz("Ali'nin 'evi ve"));
});

test('metnin altına dokunmak imleci sona, ilk satırda yukarı ok başa götürür', () => {
  const o = new Okur({ saklanan: dolap({ p: 'bir\niki üç\ndört' }) });
  o.aç('p');
  o.değ(200, 300);
  assert.deepEqual(o.imleç, [3, 4]);
  o.bas('yukarı', 'yukarı', 'yukarı');
  assert.deepEqual(o.imleç, [1, 0]);
});

test('oklar uzun satırın kıvrımlarından geçer, sütununu unutmaz', () => {
  const uzun = 'yaz "' + 'on harfli '.repeat(12) + '"';
  const o = new Okur({ saklanan: dolap({ p: `${uzun}\nkısa\n${uzun}\n` }) });
  o.aç('p');
  o.denetim('e');
  assert.deepEqual(o.imleç, [1, uzun.length]);
  o.denetim('a');
  for (let i = 0; i < 40; i++) o.bas('sağ');
  assert.deepEqual(o.imleç, [1, 40]);
  o.bas('aşağı');
  assert.ok(o.imleç[0] === 1 && o.imleç[1] > 80, 'devam satırına inmeli');
  o.bas('aşağı', 'aşağı');
  assert.deepEqual(o.imleç, [2, 4]);
  o.bas('aşağı');
  assert.deepEqual(o.imleç, [3, 40]);
  o.bas('sol');
  assert.deepEqual(o.imleç, [3, 39]);
});

test('geri al ve yinele, sözcük sözcük', () => {
  const o = new Okur();
  o.yeni('p');
  o.yaz('bir iki üç');
  o.denetim('z');
  assert.equal(o.metin, 'bir iki ');
  o.çubuk(GERİ_AL);
  assert.equal(o.metin, 'bir ');
  o.çubuk(YİNELE);
  assert.equal(o.metin, 'bir iki ');
  o.yaz('dört');
  o.denetim('y');
  assert.equal(o.metin, 'bir iki dört');
  for (let i = 0; i < 9; i++) o.denetim('z');
  assert.equal(o.metin, '');
});

test('rastgele bin düzeltmenin hepsi geri alınır, hepsi yinelenir', () => {
  let t = 1206;
  const r = (n) => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return (t >>> 1) % n; };
  const ilk = kaynak('sayilar'), o = new Okur({ saklanan: dolap({ p: ilk }) });
  o.aç('p');
  const geçmiş = [ilk];
  for (let i = 0; i < 1000; i++) {
    const n = r(20);
    if (n < 8) o.yaz('aşk = 12\n("#'[r(11)]);
    else if (n < 11) o.bas('sil');
    else if (n < 12) o.bas('ileri-sil');
    else if (n < 13) o.bas('sekme');
    else if (n < 17) o.bas(['sol', 'sağ', 'yukarı', 'aşağı'][r(4)]);
    else if (n < 18) { o.denetim('b'); for (let k = r(9); k > 0; k--) o.bas(['sağ', 'aşağı', 'sol'][r(3)]); o.denetim('xcb'[r(3)]); }
    else if (n < 19) o.denetim('v');
    else o.denetim('zy'[r(2)]);
    if (o.metin !== geçmiş.at(-1)) geçmiş.push(o.metin);
  }
  const son = o.metin;
  let kaç = 0;
  while (o.değer('Geri') > o.değer('Geçmiş')) { o.denetim('z'); assert.ok(geçmiş.includes(o.metin)); kaç++; }
  assert.equal(o.metin, ilk);
  assert.ok(kaç > 200, `${kaç} adım geri alındı`);
  while (o.değer('Geri') < o.değer('İleri')) o.denetim('y');
  assert.equal(o.metin, son);
  // Satır tablosu metinle hâlâ uyuşuyor mu?
  const S = o.değer('Satırlar') >> 2, w = o.makine.sözcük;
  const baş = Array.from({ length: o.değer('Satır_sayısı') }, (_, i) => i).filter((i) => !w[S + i * 2 + 1]);
  assert.deepEqual(baş.map((i) => w[S + i * 2] - o.değer('Metin')), son.split('\n').map((_, i, a) => a.slice(0, i).join('\n').length + (i > 0)));
});

test('geçmiş dolunca yalnız en eski değişiklikler unutulur', () => {
  const parça = 'on harfli '.repeat(3000), o = new Okur({ saklanan: dolap({ p: '', pano: parça }) });
  o.aç('p');
  const hâller = [];
  for (let i = 0; i < 6; i++) {
    o.yaz(`${i}`); o.denetim('v'); hâller.push(o.metin);
    o.denetim('a'); o.denetim('b'); o.denetim('e'); o.denetim('x'); hâller.push(o.metin);
    if (i > 1) assert.ok(o.değer('Geri') - o.değer('Geçmiş') > 90000, 'yakın geçmiş de unutulmuş');
  }
  let geri = 0;
  while (o.değer('Geri') > o.değer('Geçmiş')) { o.denetim('z'); if (hâller.includes(o.metin)) geri++; }
  assert.ok(geri >= 3, `${geri} adım geri alınabildi`);
  while (o.değer('Geri') < o.değer('İleri')) o.denetim('y');
  assert.equal(o.metin, hâller.at(-1));
});

test('parmakla: uzun basış seçer, damla uzatır, çubuk keser, kopyalar, yapıştırır', () => {
  const o = new Okur({ saklanan: dolap({ p: 'bir iki üç\ndört beş\n' }) });
  o.aç('p');
  const [x, y] = o.yeri(1, 5);
  o.dokun(3, x, y); o.bekle(30); o.dokun(5, x, y); o.bekle(2);
  assert.equal(o.seçili, 'iki');
  const [a, b] = o.yeri(1, 7), [c, d] = o.yeri(2, 4);
  o.sürü(a, b + 14, c, d + 14);
  assert.equal(o.seçili, 'iki üç\ndört');
  o.çubuk(KOPYALA);
  assert.equal(o.metin, 'bir iki üç\ndört beş\n');
  o.değ(...o.yeri(2, 8));
  assert.equal(o.seçili, '');
  o.çubuk(YAPIŞTIR);
  assert.equal(o.metin, 'bir iki üç\ndört beşiki üç\ndört\n');
  o.denetim('z');
  o.değ(...o.yeri(1, 4));
  o.çubuk(SEÇ);
  o.değ(...o.yeri(2, 5));
  assert.equal(o.seçili, 'iki üç\ndört ');
  o.çubuk(KES);
  assert.equal(o.metin, 'bir beş\n');
  o.çubuk(YAPIŞTIR);
  assert.equal(o.metin, 'bir iki üç\ndört beş\n');
  o.çubuk(KOPYALA);
  assert.equal(o.dipnot, 'Seçmek için bir sözcüğe uzunca bas.');
  const [e, f] = o.yeri(2, 8);                           // sözcük olmayan yerde bütün satır seçilir
  o.dokun(3, e + 60, f); o.bekle(30); o.dokun(5, e + 60, f); o.bekle(2);
  assert.ok(['beş', 'dört beş\n'].includes(o.seçili), o.seçili);
});

test('kopyalanan parça başka yazıya da yapıştırılır', () => {
  const o = new Okur({ saklanan: dolap({ bir: 'elma armut\n', iki: '' }) });
  o.aç('bir');
  o.denetim('b'); o.denetim('e'); o.denetim('c');
  o.çık();
  const yeniden = new Okur({ saklanan: o.saklanan });
  yeniden.aç('iki');
  yeniden.çubuk(YAPIŞTIR);
  assert.equal(yeniden.metin, 'elma armut');
});

test('seçiliyken yazılan, seçilenin yerine geçer', () => {
  const o = new Okur({ saklanan: dolap({ p: 'bir iki üç\n' }) });
  o.aç('p');
  o.denetim('b');
  o.bas('sağ', 'sağ', 'sağ');
  o.yaz('dört');
  assert.equal(o.metin, 'dört iki üç\n');
  o.denetim('b'); o.denetim('e'); o.bas('sil');
  assert.equal(o.metin, 'dört\n');
  o.denetim('z');
  assert.equal(o.metin, 'dört iki üç\n');
});

test('bul: sıradaki, baştan, bulunamayan', () => {
  const o = new Okur({ saklanan: dolap({ p: 'elma armut\nayva elma\nelma\n' }) });
  o.aç('p');
  o.denetim('f'); o.yaz('elma'); o.bas('giriş'); o.bekle(2);
  assert.deepEqual([o.seçili, o.imleç], ['elma', [1, 4]]);
  o.çubuk(BUL);
  assert.deepEqual(o.imleç, [2, 9]);
  o.çubuk(BUL); o.çubuk(BUL);
  assert.deepEqual(o.imleç, [1, 4]);
  o.bas('sağ');
  o.denetim('f'); o.yaz('kiraz'); o.bas('giriş'); o.bekle(2);
  assert.equal(o.dipnot, 'Bulunamadı.');
  o.denetim('f'); o.yaz('elma'); o.bas('çık'); o.bekle(2);   // vazgeçmek düzenleyiciden çıkarmaz
  assert.equal(o.açılan, 'p');
  assert.equal(o.metin, 'elma armut\nayva elma\nelma\n');
});

test('dışarıdan yapıştırılan metnin girintisi bozulmaz', () => {
  const o = new Okur(), m = kaynak('sayilar').slice(0, 1500);
  o.yeni('p');
  [...m].forEach((h, i) => { o.tuş(h === '\n' ? 10 : h); o.tuş(h === '\n' ? 10 : h, 2); if (i % 60 === 59) o.bekle(2); });
  o.bekle(3);
  assert.equal(o.metin, m);
});

test('dışarıdan yapıştırılan uzun metin ağır aygıtta da yetişir, tek adımda geri alınır', () => {
  const o = new Okur(), m = kaynak('derleyici');
  o.yeni('p');
  o.yaz('#'); o.bas('sol');
  o.bekle(20);
  o.komutlar = [];
  [...m].forEach((h, i) => { o.tuş(h === '\n' ? 10 : h); if (i % 240 === 239) o.bekle(); });      // 60'lık dört sürü bir karede
  o.bekle(2);
  assert.equal(o.metin, m + '#');
  o.denetim('z');
  assert.equal(o.metin, '#');
  o.denetim('y');
  assert.equal(o.metin, m + '#');
  const en = Math.max(...o.komutlar);
  assert.ok(en < 1.2e6, `bir kare ${en} komut`);
});

test('not ile yanlışın imi birlikte gelir, birlikte gider', () => {
  const o = new Okur({ saklanan: dolap({ p: 'yaz 1 +\nyaz 2\n' }) });
  const iz = () => [!!o.dipnot, !!o.değer('Yanlış')];
  o.aç('p');
  o.bas('çalıştır');
  assert.deepEqual(iz(), [true, true]);
  o.dokun(3, KES * 40 + 20, 499); o.bekle(2);            // düğmeye basıp vazgeçmek
  assert.ok(o.ekrandaMı('Kes'));                         // basılı düğmenin adı
  o.dokun(4, 200, 300); o.bekle(); o.dokun(5, 200, 300); o.bekle(2);
  o.bas('aşağı', 'sol');                                 // gezinmek de notu silmez
  assert.deepEqual(iz(), [true, true]);
  o.çubuk(KOPYALA);                                      // başka bir not
  assert.deepEqual([o.dipnot, ...iz()], ['Seçmek için bir sözcüğe uzunca bas.', true, false]);
  o.bas('sağ');
  assert.deepEqual(iz(), [false, false]);
  o.bas('çalıştır'); o.yaz('1');                         // düzeltmek
  assert.deepEqual(iz(), [false, false]);
});

test('yeni dosya ne yapılacağını söyler', () => {
  const o = new Okur();
  o.yeni('ilk');
  assert.ok(o.dipnot.startsWith('Dene: yaz "merhaba", sonra '));
  o.yaz('yaz "merhaba"');
  assert.equal(o.dipnot, '');
  o.çubuk(ÇALIŞTIR); o.bekle(2);
  assert.ok(o.ekrandaMı('merhaba'));
});

test('sayfa kendiliğinden kayınca bütün satırlarda durur', () => {
  for (const klavyeBoyu of [512, 346, 287, 263]) {
    const o = new Okur({ klavyeBoyu, saklanan: dolap({ p: kaynak('sayilar') }) });
    o.aç('p');
    o.değ(...o.yeri(9, 2));
    for (let i = 0; i < 40; i++) {
      o.bas('aşağı');
      assert.equal(o.değer('Kaydı') % 12, 0);
      const y = o.yeri(...o.imleç)[1] - 6;
      assert.ok(y >= METİN_ÜSTÜ && y + 26 < o.değer('Görünen') - 28, `imleç ${y}. noktada`);      // damlasıyla birlikte
    }
    assert.ok(o.değer('Kaydı') > 0);
    // Başlığın çizgisiyle ilk satır arasında artık harf parçası yok
    assert.ok(o.boşMu(22, METİN_ÜSTÜ));
  }
});

test('ekran klavyesi açıkken imleç hep görünür, çubuk klavyenin üstündedir', () => {
  const o = new Okur({ klavyeBoyu: 300, saklanan: dolap({ p: kaynak('sayilar') }) });
  o.aç('p');
  assert.equal(o.değer('Görünen'), 512);
  o.değ(...o.yeri(30, 2));                               // dokununca klavye açılır
  assert.equal(o.değer('Görünen'), 300);
  for (let i = 0; i < 40; i++) {
    const [, y] = o.yeri(...o.imleç);
    assert.ok(y > 24 && y < 300 - 26, `imleç ${y}. noktada`);
    o.bas(i % 7 ? 'aşağı' : 'giriş');
  }
  o.çubuk(KLAVYE);
  assert.equal(o.değer('Görünen'), 512);
  o.çubuk(KLAVYE);
  o.değ(180, 400);                                       // okur klavyeyi kendi indirmişse
  assert.equal(o.değer('Görünen'), 512);
});

test('yazmaya ara verilince metin saklanır', () => {
  const o = new Okur();
  o.yeni('p');
  o.yaz('bir');
  assert.deepEqual(o.dolap, {});
  o.bekle(120);
  assert.deepEqual(o.dolap, { p: 'bir\n' });
});

test('boş dosya açılır, çalışır; hiç yazılmamış dosya saklanmaz', () => {
  const o = new Okur({ saklanan: dolap({ boş: '' }) });
  o.aç('boş');
  o.bas('yukarı', 'aşağı', 'sol', 'sağ', 'sil', 'ileri-sil');
  o.denetim('z'); o.denetim('x'); o.denetim('v');
  assert.equal(o.metin, '');
  o.bas('çalıştır');
  o.bas('giriş');
  assert.equal(o.açılan, 'boş');
  o.çık();
  o.yeni('hiç');
  o.çık();
  assert.deepEqual(o.dolap, { boş: '' });
});

test('60 KB metin de akıcıdır', () => {
  const m = (kaynak('derleyici') + kaynak('derleyici')).slice(0, 61000);
  const o = new Okur({ saklanan: dolap({ p: m }) });
  o.aç('p');
  o.komutlar = [];
  for (let i = 0; i < 30; i++) o.bas('aşağı');
  o.yaz('yeni satır\n');
  o.senaryo('bas 200 400; sürükle 200 200 5; kaldır; bekle 60');
  const en = Math.max(...o.komutlar);
  assert.ok(en < 1.2e6, `bir kare ${en} komut`);
  o.bekle(200);
  o.komutlar = [];
  o.bekle(100);
  assert.ok(Math.max(...o.komutlar) < 20000, 'durağan kare pahalı');
  assert.equal(o.metin.length, bayta(m).length + 11);
});

test('en uzun ek yaprak kadar uzun dosya da eksilmeden açılır, düzeltilir, çalışır', () => {
  const m = '# aynı satır, binlerce kez, biraz da uzun olsun ki sayfaya sığmasın, alt satıra geçsin\n'.repeat(2900) + 'yaz "sondayım"\n';
  const o = new Okur({ saklanan: dolap({ p: m }) });
  o.aç('p');
  o.bas('sil', 'ileri-sil');
  o.yaz('#');
  o.bas('çalıştır');
  assert.ok(o.ekrandaMı('sondayım'));
  assert.ok(bayta(m).length > 250000 && o.dolap.p === m);
});

test('hurufat gibi upuzun satırlı dosyada gezilir', () => {
  const o = new Okur();
  o.aç('hurufat');
  for (let i = 0; i < 100; i++) o.bas('aşağı');
  o.denetim('e');
  assert.ok(Math.max(...o.komutlar.slice(-8)) < 1.5e6);
});

// ---------------------------------------------------------------- sistemin kendisi

test('sistem dosyası bozulunca yanlış, bulunduğu dosyada gösterilir; aslı geri getirilir', () => {
  const o = new Okur(), asıl = kaynak('ses');
  o.aç('ses');
  assert.equal(o.metin, asıl);
  o.denetim('f'); o.yaz('sabit'); o.bas('giriş'); o.bekle(2);
  o.denetim('a');
  o.yaz('sabit ÖRNEK = yok_ki\n');
  const satır = o.imleç[0] - 1;
  o.çık();
  o.aç('çizim');
  o.bas('çalıştır');
  assert.equal(o.açılan, 'ses');
  assert.equal(o.dipnot, `¹ ${satır}. satır: bu değer derlenirken belli olmalı.`);
  assert.equal(o.imleç[0], satır);
  assert.equal(o.metin, asıl.replace('sabit ÖRNEKLEME', 'sabit ÖRNEK = yok_ki\nsabit ÖRNEKLEME'));
  o.çık();
  assert.ok(o.ekrandaMı('Sistemin kaynağı', { kalın: 1 }));
  o.satırıDeğ('ses', 346);
  assert.ok(o.ekrandaMı('aslına dönsün mü?'));
  o.değ(346, o.son_y);
  assert.deepEqual(o.dolap, {});
  o.aç('ses');
  assert.equal(o.metin, asıl);
  o.bas('çalıştır');
  assert.match(o.dipnot, /^Yanlış yok/);
  o.bas('sağ');                                          // imleç oynayınca söz de geri alınır
  assert.deepEqual([o.dipnot, o.değer('Kurulacak')], ['', 0]);
  o.çık();
  for (const ad of ['açılış', 'tohum'].filter((ad) => o.dizin.includes(ad))) {
    o.aç(ad);                                            // bilgisayarı kuran programlar yerinde çalıştırılmaz
    o.bas('çalıştır');
    assert.match(o.dipnot, /^Yanlış yok/);
    o.çık();
  }
});

test('değiştirilen sistem yeniden kurulur ve yeni hâliyle çalışır', () => {
  const o = new Okur({ saklanan: dolap({ p: 'sayfa("deneme")\nyaz "{küçüğü(3, 4)}"\n' }) });
  o.aç('sayfa');
  o.denetim('f'); o.yaz('A İçin'); o.bas('giriş'); o.bekle(2);
  o.yaz('A Evvel');
  o.çubuk(ÇALIŞTIR);
  o.bekle(3);
  assert.match(o.dipnot, /^Yanlış yok/);
  assert.equal(o.açılan, 'sayfa');
  o.çubuk(ÇALIŞTIR);
  o.bekle(3);
  assert.equal(o.açılan, '');                            // bilgisayar yeniden açıldı
  assert.ok(o.dizin.includes('p'));
  o.aç('p');
  o.bas('çalıştır');
  assert.ok(o.ekrandaMı('3'));
  assert.ok(o.dolap.sayfa.includes('"\\A Evveldekiler"'));
  assert.ok(!o.ekrandaMı('Kâtip'));
  o.bas('giriş');
  o.çık();
  o.satırıDeğ('sayfa', 346); o.değ(346, o.son_y);
  assert.deepEqual(Object.keys(o.dolap), ['p']);
});

test('Kâtip bütün sistemle birlikte derlenir', () => {
  sistemiDerle({ sessiz: true, ek: sıra().sistem.some((d) => d.ad === 'kâtip') ? [] : [KÂTİP] });
});
