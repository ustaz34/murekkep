# testler/katip.test.mjs'in yeni hâlini ilk hâlinden kurar
s = open('katip.test.ilk.mjs', encoding='utf-8').read()
def değiş(a, b, kaç=1):
    global s
    assert s.count(a) == kaç, (s.count(a), a[:80])
    s = s.replace(a, b)

değiş("return [6 + (w[S + r * 2 + 1] + p - w[S + r * 2]) * 6, 24 + r * 12 - this.değer('Kaydı') + 6];",
      "return [6 + (w[S + r * 2 + 1] + p - w[S + r * 2]) * 6, METİN_ÜSTÜ + r * 12 - this.değer('Kaydı') + 6];")
değiş("const ÇALIŞTIR = 0,", "const METİN_ÜSTÜ = adresi('METİN_ÜSTÜ');\n\nconst ÇALIŞTIR = 0,")
değiş("assert.deepEqual(o.yeri(1, kod.length), [6 + 4 * 6, 24 + 12 + 6]);", "assert.deepEqual(o.yeri(1, kod.length), [6 + 4 * 6, METİN_ÜSTÜ + 12 + 6]);")
değiş("import { readFileSync } from 'node:fs';", "import { readFileSync } from 'node:fs';")

# --- dizin
değiş("""  ekrandaMı(yazı, seçenek) { return !!this.ara(yazı, seçenek); }
""", """  ekrandaMı(yazı, seçenek) { return !!this.ara(yazı, seçenek); }
  // Ekranın y0 ile y1 arasındaki noktaları bembeyaz mı?
  boşMu(y0, y1) { return this.makine.bayt.subarray(this.adres + y0 * 48, this.adres + y1 * 48).every((b) => !b); }
""")
değiş("""  o.değ(180, 300);
  assert.ok(o.ekrandaMı('Senin yazdıkların', { kalın: 1 }));
});
""", """  o.sürü(180, 300, 180, 200);                            // resmi kapatan parmak dizine dokunmuş sayılmaz
  assert.equal(o.açılan, '');
  assert.ok(o.ekrandaMı('Senin yazdıkların', { kalın: 1 }));
});

test('başlığa dokunan parmak, altından çıkan sayfayı oynatmaz', () => {
  const o = new Okur({ saklanan: dolap({ p: 'döngü kare(): geç\\n' + '# satır\\n'.repeat(99) }) });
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
""")

# --- yazmak ve çalıştırmak
değiş("""  o.tuş('çalıştır');
  assert.throws(() => o.kareYürüt(2e7), /sonsuz/);
  o.dur();
""", """  o.tuş('çalıştır');
  o.bekle();
  assert.ok(!o.ekrandaMı('1. satır'));                   // önce programın boş sayfası görünür
  assert.throws(() => o.kareYürüt(2e7), /sonsuz/);
  o.dur();
""")
değiş("""  assert.ok(o.metin.startsWith('#Sağ = 100'));
  o.çık();
  o.bekle(2);
""", """  assert.ok(o.metin.startsWith('#Sağ = 100'));
  o.çık();
  o.bekle(2);
  o.bas('giriş');                                        // dizin o dosyayı gösteriyor
  assert.equal(o.açılan, 'p');
  o.çık();
""")
değiş("""  assert.equal(o.dipnot, 'Bir iş kendini sonsuza dek çağırdı.');
  assert.equal(o.metin, 'iş f(n): dön f(n + 1) + 1\\nyaz f(0)\\n');
});
""", """  assert.equal(o.dipnot, 'Bellek doldu. Bir iş durmadan kendini mi çağırıyor?');
  assert.equal(o.metin, 'iş f(n): dön f(n + 1) + 1\\nyaz f(0)\\n');
});

test('bütün belleği isteyen program da okuru metnine döndürür', () => {
  for (const p of ['döngü: a = yer(10000)\\n', 'a = yer(9000000)\\n', 'Boş = Taban\\ndöngü kare(): a = yer(60000)\\n']) {
    const o = new Okur({ saklanan: dolap({ p }) });
    o.aç('p');
    o.yaz('#\\n');
    o.bas('çalıştır'); o.bekle(60);
    assert.match(o.dipnot, /^Bellek doldu/);
    assert.equal(o.metin, `#\\n${p}`);
    o.denetim('z');
    assert.equal(o.metin, p);
  }
});

test('uygulama gibi belleği baştan kullanan program, saklanan sistemi ezmez', () => {
  const p = 'Boş = Taban\\na = yer(400000)\\ndoldur(a, 255, 400000)\\ndöngü: geç\\n';
  const o = new Okur({ saklanan: dolap({ p }) });
  o.aç('p');
  o.tuş('çalıştır');
  assert.throws(() => { for (;;) o.kareYürüt(2e7); }, /sonsuz/);
  o.dur();
  assert.deepEqual([o.dipnot, o.açılan, o.metin], ['Durduruldu.', 'p', p]);
});
""")
değiş("""test('başka bir uygulamadan çalıştırılan program da her şeyi olduğu gibi bırakır', () => {""",
"""test('programın yazdığı son satır, bitiş şeridinin üstünde kalır', () => {
  for (const kaç of [5, 28, 29, 30, 31, 200]) {
    const o = new Okur({ saklanan: dolap({ p: `döngü i = 1 .. ${kaç + 1}: yaz "satır {i}"\\n` }) });
    o.aç('p');
    o.bas('çalıştır');
    const [, y] = o.ara(`satır ${kaç}`, { x: 12 });
    assert.ok(y + 16 <= 484, `${kaç} satırın sonuncusu ${y}. noktada`);
    if (kaç < 29) assert.ok(o.ekrandaMı('satır 1'));     // sığıyorsa kaymaz
    assert.ok(o.boşMu(22, 30));                          // başlığın altında kesik satır kalmaz
  }
});

test('başka bir uygulamadan çalıştırılan program da her şeyi olduğu gibi bırakır', () => {""")

# --- düzenlemek
değiş("""test('oklar uzun satırın kıvrımlarından geçer, sütununu unutmaz', () => {""",
"""test('düz yazı program gibi biçimlenmez, kesme işareti metin başlatmaz', () => {
  const o = new Okur({ saklanan: dolap({ mektup: "Sevgili Ali, iki ve üç\\n# Ali'nin evi\\nyaz 'a' + 1 ve 'b'\\nAd = 1 ve 2\\n" }) });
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
  const o = new Okur({ saklanan: dolap({ p: 'bir\\niki üç\\ndört' }) });
  o.aç('p');
  o.değ(200, 300);
  assert.deepEqual(o.imleç, [3, 4]);
  o.bas('yukarı', 'yukarı', 'yukarı');
  assert.deepEqual(o.imleç, [1, 0]);
});

test('oklar uzun satırın kıvrımlarından geçer, sütununu unutmaz', () => {""")
değiş("""test('parmakla: uzun basış seçer, damla uzatır, çubuk keser, kopyalar, yapıştırır', () => {""",
"""test('geçmiş dolunca yalnız en eski değişiklikler unutulur', () => {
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

test('parmakla: uzun basış seçer, damla uzatır, çubuk keser, kopyalar, yapıştırır', () => {""")
değiş("""  o.bekle(3);
  assert.equal(o.metin, m);
});

test('ekran klavyesi açıkken imleç hep görünür, çubuk klavyenin üstündedir', () => {""",
"""  o.bekle(3);
  assert.equal(o.metin, m);
});

test('dışarıdan yapıştırılan uzun metin ağır aygıtta da yetişir, tek adımda geri alınır', () => {
  const o = new Okur(), m = kaynak('derleyici');
  o.yeni('p');
  o.yaz('#'); o.bas('sol');
  o.bekle(20);
  o.komutlar = [];
  [...m].forEach((h, i) => { o.tuş(h === '\\n' ? 10 : h); if (i % 240 === 239) o.bekle(); });      // 60'lık dört sürü bir karede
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
  const o = new Okur({ saklanan: dolap({ p: 'yaz 1 +\\nyaz 2\\n' }) });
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

test('ekran klavyesi açıkken imleç hep görünür, çubuk klavyenin üstündedir', () => {""")

# --- sistemin kendisi
değiş("""  o.çık();
  o.aç('açılış');                                        // bilgisayarı kuran program: o da denenir
  o.bas('çalıştır');
  assert.match(o.dipnot, /^Yanlış yok/);
});
""", """  o.bas('sağ');                                          // imleç oynayınca söz de geri alınır
  assert.deepEqual([o.dipnot, o.değer('Kurulacak')], ['', 0]);
  o.çık();
  for (const ad of ['açılış', 'tohum'].filter((ad) => o.dizin.includes(ad))) {
    o.aç(ad);                                            // bilgisayarı kuran programlar yerinde çalıştırılmaz
    o.bas('çalıştır');
    assert.match(o.dipnot, /^Yanlış yok/);
    o.çık();
  }
});
""")
open('yeni.test.mjs', 'w', encoding='utf-8').write(s)
# özel denemede: yollar
t = s.replace("'../araclar/ortak.mjs'", "(process.env.KOK ?? '/home/user/murekkep') + '/araclar/ortak.mjs'")
