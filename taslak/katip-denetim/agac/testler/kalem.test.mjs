// Kalem dilinin sınaması: belgeler/kalem.md'deki her kural, her hata iletisi, her sınır.
//
// Her küçük program üç yoldan koşar ve üçü de aynı yanıtı vermelidir (bkz. derleyici-bulanik.mjs):
// belgeye göre yazılmış yorumlayıcı, js/derleyici.js ile derlenip makinede, bir de makinenin
// içindeki kaynak/derleyici.kalem. İki derleyicinin ürettiği baytlar ve hatalar da aynı olmalıdır.
//
//   node --test testler/kalem.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK } from '../araclar/ortak.mjs';
import { yorumla, derleyicileriKarşılaştır, programıSına, yürüt, İçDerleyici, Üretici, KÜTÜK, boz } from './derleyici-bulanik.mjs';

const iç = new İçDerleyici();
const görülenHatalar = new Set();

// Programın çıktısını ya da "satır: ileti" biçiminde hatasını döndürür.
function koş(kaynak) {
  const metin = `${KÜTÜK}#: sınama\n${kaynak}`, sonuç = {};
  assert.equal(derleyicileriKarşılaştır(metin, iç, sonuç), null, kaynak);
  const { hata } = sonuç.ilk;
  if (hata) {
    if (!/çok (büyük|fazla)/.test(hata.ileti)) assert.ok(yorumla(metin, 0).hata, `yorumlayıcı bunu geçerli sayıyor: ${kaynak}`);
    görülenHatalar.add(hata.ileti.replace(/^"[^"]*" (?!ve)/, ''));
    return `${hata.dosya === 'sınama' ? '' : hata.dosya + ':'}${hata.satır}: ${hata.ileti}`;
  }
  const m = yürüt(sonuç.ilk), yorum = yorumla(metin);
  assert.ok(m.bitti, `program bitmedi: ${kaynak}`);
  if (!yorum.sınır) assert.equal(yorum.çıktı ?? yorum.hata, m.çıktı, `yorumlayıcı ile makine ayrı düştü:\n${kaynak}`);
  return m.çıktı;
}

// Her satırı [program, beklenen çıktı] olan bir küme
function küme(ad, denemeler) {
  test(ad, () => { for (const [kaynak, beklenen] of denemeler) assert.equal(koş(kaynak), beklenen, `\n${kaynak}\n`); });
}

// ------------------------------------------------------------------ değerler

küme('sayılar', [
  ['yaz 42, " ", 0x2A, " ", 0x2a, " ", 007, " ", 0', '42 42 42 7 0\n'],
  ['yaz 2147483647, " ", 2147483648, " ", 4294967295, " ", 4294967297', '2147483647 -2147483648 -1 1\n'],
  ['yaz 0x7fffffff, " ", 0x80000000, " ", 0xFFFFFFFF, " ", 0x1FFFFFFFF, " ", 0x', '2147483647 -2147483648 -1 -1 0\n'],
  ['x = 2147483647\nx += 1\nyaz x, " ", x - 1, " ", 65536 * 65536, " ", 65537 * 65537', '-2147483648 2147483647 0 131073\n'],
  ['yaz 32767, " ", 32768, " ", -32768, " ", -32769, " ", 65535, " ", -65536', '32767 32768 -32768 -32769 65535 -65536\n'],
  ['x = 1\nyaz x + 127, " ", x + 128, " ", x - 128, " ", x + -128, " ", x + -129, " ", x * 255', '128 129 -127 -127 -128 255\n'],
]);

küme('kesirli sayılar en yakına yuvarlanır', [
  ['yaz 1.0, " ", 0.5, " ", 1.5, " ", -2.25, " ", 3.14', '65536 32768 98304 -147456 205783\n'],   // 3,14 · 65536 = 205783,04
  ['yaz 0.1, " ", 0.2, " ", 0.3, " ", 0.9, " ", 0.01', '6554 13107 19661 58982 655\n'],
  ['yaz 0.99999, " ", 0.999999, " ", 9.9999999', '65535 65536 655360\n'],
  ['yaz 0.0000076, " ", 0.0000077, " ", 0.00000762939453125', '0 1 0\n'],                             // noktadan sonraki ilk 8 basamağa bakılır
  ['yaz 0.00001525878906250000000000000000000001, " ", 0.12345678901234567890', '1 8091\n'],
  ['yaz 32767.99999, " ", 100 *. 0.5, " ", 1.5 *. 2.25 >> 8', '2147483647 50 864\n'],
  ['iş kesirli(a, b): dön a /. b\nyaz kesirli(3, 5) == 3 /. 5', '1\n'],                               // "/.", kesir_böl işini çağırır
]);

küme('harfler ve kaçışlar', [
  ["yaz 'A', \" \", 'a', \" \", ' ', \" \", '#', \" \", '\"', \" \", '{'", '65 97 32 35 34 123\n'],
  ["yaz '\\n', \" \", '\\s', \" \", '\\'', \" \", '\\\\', \" \", '\\\"', \" \", '\\{', \" \", '\\}'", '10 9 39 92 34 123 125\n'],
  ["yaz '\\A', \" \", '\\B', \" \", '\\E', \" \", '\\Z', \" \", '\\[', \" \", '\\|', \" \", '\\]', \" \", '\\^', \" \", '\\_', \" \", '\\@'", '1 2 5 26 27 28 29 30 31 0\n'],
  ["yaz 'ğ', \" \", 'ı', \" \", 'ş', \" \", 'İ', \" \", 'Ğ', \" \", 'Ş', \" \", 'ç', \" \", 'ö', \" \", 'ü', \" \", 'â'", '240 253 254 221 208 222 231 246 252 226\n'],
  ['m = "a\\nb\\"c\\\\d\\{e\\}"\nyaz m{1}, " ", m{3}, " ", m{5}, " ", m{7}, " ", m{9}, " ", m{10}', '10 34 92 123 125 0\n'],
]);

küme('metinler ve diziler bellekteki yerlerinin adresidir', [
  ['m = "abc"\nm{1} = \'X\'\nyaz "{m:metin} {m{2}:harf} {m{3}}"', 'aXc c 0\n'],
  ['a = "bir"; b = "iki"\nyaz b - a, " ", b{-1}', '4 0\n'],
  ['yaz (""){0}, " ", ("kalem"){1}, " ", [5, 6, 7][2]', '0 97 7\n'],
  ['t = [3, 1, 4, 1, 5]\nt[1] = 9\nt[2] += 10\ns = 0\ndöngü i = 0 .. 5: s += t[i]\nyaz "{s} {t[1]} {t[2]}"', '32 9 14\n'],
  ['d = ["bir", "iki", "üç"]\ndöngü i = 0 .. 3: yaz "{d[i]:metin} ",\nyaz ""', 'bir iki üç \n'],
  ['m = "a"; t = [7]; n = "bc"; u = [8, 9]\nyaz t & 3, " ", u & 3, " ", t[0], " ", u[1]', '0 0 7 9\n'],          // sözcükler hizalıdır
  ['a = [[1, 2], [3, [4, 5]], []]\nyaz a[0][1], " ", a[1][0], " ", a[1][1][1], " ", a[2] - a[1]', '2 3 5 8\n'],
  ['sabit K = 3\nt = [K * 2, K == 3, -K, ~K, değil K, K << 4, \'a\', 1.5]\nyaz t[0], " ", t[1], " ", t[2], " ", t[3], " ", t[4], " ", t[5], " ", t[6], " ", t[7]', '6 1 -3 -4 0 48 97 98304\n'],
  ['t = [1, 2, 3,]\nu = [\n  4,   # dört\n  5\n]\nyaz t[2] + u[1]', '8\n'],
  ['t = [0x01020304]\nyaz t{0}, " ", t{1}, " ", t{2}, " ", t{3}', '4 3 2 1\n'],                                          // en düşük bayt önce
  ['t = [0, 0]\nt{1} = 0x1FF\nyaz t[0], " ", t{1}', '65280 255\n'],
  ['t = [1, 2, 3, 4]\np = t + 8\nyaz p[-1], " ", p[1], " ", p{-4}', '2 4 2\n'],
]);

// ------------------------------------------------------------------ adlar

küme('adlar', [
  ['Puan = 3\niş artır(): Puan += 4\nartır(); artır()\nyaz Puan', '11\n'],
  ['iş göster(): yaz Şey\ngöster()\nŞey = 5\ngöster()', '0\n5\n'],                                                          // genel baştan 0'dır
  ['İ = 1; Ş = 2; Ğ = 3; Ü = 4; Ö = 5; Ç = 6; Â = 7\nyaz İ + Ş + Ğ + Ü + Ö + Ç + Â', '28\n'],
  ['ığdır = 1; şu_an = 2; _x = 3; a1b2 = 4; çöğüş = 5\nyaz ığdır + şu_an + _x + a1b2 + çöğüş', '15\n'],
  ['x = 1\neğer 1\n    x = 2\n    y = 3\n    eğer 1: z = y; x += z\neğer 1: y = 10; x += y\nyaz x', '15\n'],                       // yerel, bloğuyla yaşar
  ['x = 1\niş f(): x = 5; dön x\nyaz f(), " ", x', '5 1\n'],                                                                  // işler en dıştaki yerelleri görmez
  ['kare = 7\niş kare(x): dön x * x\nyaz kare, " ", kare + 1', '7 8\n'],                                                       // yerel, işin adını örter
  ['iş f(f): dön f + 1\nyaz f(4)', '5\n'],
  ['doldur = 5; aygıt = 6\nyaz doldur * aygıt', '30\n'],
  ['sabit EN = 360, BOY = 512\nsabit ALAN = EN * BOY, YARI = ALAN / 2\nyaz ALAN, " ", YARI', '184320 92160\n'],
  ['iş f(x): dön SON + x\nsabit SON = 5\nyaz 1', '2: "SON" zaten var'],                                                         // sabit, kullanılmadan önce tanımlanır
  ['x = 5\nx = x\nyaz x', '5\n'],
  ['iş f(n): n += 1; dön n\nn = 3\nyaz f(n), " ", n', '4 3\n'],
  ['yazı = 3; döngüsel = 4; veyahut = 5; işte = 6\nyaz yazı + döngüsel + veyahut + işte', '18\n'],                              // anahtar sözcükle başlayan adlar
]);

küme('işler', [
  ['iş f(): dön 7\nyaz f()', '7\n'],
  ['iş f(): Bir = 1\niş g()\n    dön\niş h(x): eğer x: dön 5\nBir = 0\nyaz f(), g(), h(0), h(1)', '0005\n'],                    // "dön"süz ya da değersiz: 0
  ['iş f(n)\n    eğer n < 2: dön n\n    dön f(n - 1) + f(n - 2)\nyaz f(20)', '6765\n'],
  ['iş tek(n): eğer n == 0: dön 0 yoksa: dön çift(n - 1)\niş çift(n): eğer n == 0: dön 1 yoksa: dön tek(n - 1)\nyaz tek(7), çift(7), tek(10)', '100\n'],
  ['yaz topla(1, 2)\niş topla(a, b): dön a + b', '3\n'],                                                                        // tanımından önce
  ['iş f(a, b, c): dön a * 100 + b * 10 + c\nyaz f(1, f(0, 0, 2), 3)', '123\n'],
  ['iş f(a, b, c, ç, d, e, g, ğ, h, ı, i, j): dön a + b * c - ç + d * e - g + ğ * h - ı + i * j\nyaz f(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12)', '220\n'],
  ['iş f(a, b,): dön a - b\nyaz f(5, 3,)', '2\n'],
  ['iş uygula(f, x): dön f(x)\niş kare(x): dön x * x\nyaz uygula(kare, 12)', '144\n'],
  ['yaz uygula(kare, 12)\niş uygula(f, x): dön f(x)\niş kare(x): dön x * x', '144\n'],
  ['f = kare\niş kare(x): dön x * x\nyaz f(9), " ", f == kare', '81 1\n'],
  ['iş bir(): dön 1\niş iki(): dön 2\nTablo = [0, 0]\nTablo[0] = bir; Tablo[1] = iki\nyaz Tablo[0]() + Tablo[1]() * 10', '21\n'],
  ['iş ver(): dön topla\niş topla(a, b): dön a + b\nyaz ver()(3, 4), " ", (topla)(5, 6)', '7 11\n'],
  ['iş f(x)\n    x += 1\n    dön x\nx = 10\nf(x); f(x)\n(f)(x)\nyaz x', '10\n'],
]);

// ------------------------------------------------------------------ deyimler ve bloklar

küme('eğer', [
  ['x = 7\neğer x == 1: yaz "bir"\nyoksa eğer x == 7: yaz "yedi"\nyoksa: yaz "başka"', 'yedi\n'],
  ['x = 3\neğer x > 5: yaz "b" yoksa: yaz "k"', 'k\n'],
  ['iş f(x)\n    eğer x > 5\n        dön 1\n    yoksa eğer x == 5\n        dön 2\n    yoksa\n        dön 3\nyaz f(9), f(5), f(1)', '123\n'],
  ['iş f(x)\n    eğer x > 5: dön 1\n    yoksa eğer x == 5\n        dön 2\n    yoksa: dön 3\nyaz f(9), f(5), f(1)', '123\n'],
  ['iş f(x): eğer x == 1: dön 10 yoksa eğer x == 2: dön 20 yoksa eğer x == 3: dön 30 yoksa: dön 40\nyaz f(1), f(2), f(3), f(4)', '10203040\n'],
  ['iş f(x, y): eğer x: eğer y: dön 1 yoksa: dön 2\nyaz f(1, 1), f(1, 0), f(0, 0)', '120\n'],                              // "yoksa" en yakın "eğer"indir
  ['iş f(x, y)\n    eğer x: eğer y: dön 1\n    yoksa: dön 2\n    dön 3\nyaz f(1, 1), f(1, 0), f(0, 0)', '132\n'],
  ['eğer 0: yaz "a"\nyaz "b"; eğer 1: yaz "c"; yaz "ç"', 'b\nc\nç\n'],                                                        // ";" bloğun içindedir
  ['eğer 0: yaz "a"; yaz "b"\nyaz "c"', 'c\n'],
  ['eğer "": yaz "adres 0 değildir"', 'adres 0 değildir\n'],
  ['eğer 1: yaz "a";\neğer 0: yaz "b"; yoksa_ = 1;\nyaz "c";', 'a\nc\n'],
  ['x = 0\neğer x\n    yaz 1\nyoksa eğer değil x\n    yaz 2\nyaz 3', '2\n3\n'],
]);

küme('döngü', [
  ['döngü i = 0 .. 5: yaz i,\nyaz ""', '01234\n'],
  ['döngü i = 5 .. 0 adım -1: yaz i,\nyaz ""', '54321\n'],
  ['döngü i = 9 .. -1 adım -1: yaz i,\nyaz ""', '9876543210\n'],
  ['döngü i = 0 .. 300 adım 100: yaz i', '0\n100\n200\n'],
  ['döngü i = 300 .. 0 adım -150: yaz i', '300\n150\n'],
  ['döngü i = 3 .. 200: eğer i > 198: yaz i', '199\n'],
  ['döngü i = 5 .. 5: yaz i\ndöngü i = 5 .. 3: yaz i\ndöngü i = 3 .. 5 adım -1: yaz i\nyaz "yok"', 'yok\n'],
  ['döngü i = 2147483640 .. 2147483646 adım 3: yaz i', '2147483640\n2147483643\n'],
  ['n = 3\ndöngü i = 0 .. n: n = 100; yaz i,\nyaz " ", n', '012 100\n'],                                                      // son, bir kez hesaplanır
  ['döngü i = 0 .. 10\n    i += 2\n    yaz i,\nyaz ""', '25811\n'],                                                       // sayaç gövdede değişebilir
  ['i = 7\ndöngü i = 0 .. 2: yaz i,\nyaz " ", i', '01 7\n'],                                                                  // sayaç hep yeni bir yereldir
  ['iş f(x): yaz "f",; dön x\ndöngü i = f(1) .. f(3): yaz i,\nyaz ""', 'ff12\n'],
  ['döngü\n    çık\nyaz "tamam"', 'tamam\n'],
  ['n = 0\ndöngü: n += 1; eğer n == 5: çık\nyaz n', '5\n'],
  ['n = 0\ndöngü\n    n += 1\n    eğer n % 2: geç\n    eğer n > 8: çık\n    yaz "{n} ",\nyaz "."', '2 4 6 8 .\n'],
  ['i = 0\ndöngü i < 10\n    i += 1\n    eğer i % 2: geç\n    eğer i > 8: çık\n    yaz "{i} ",\nyaz "."', '2 4 6 8 .\n'],
  ['döngü i = 0 .. 10\n    eğer i % 2: geç\n    eğer i > 6: çık\n    yaz "{i} ",\nyaz "."', '0 2 4 6 .\n'],
  ['döngü i = 0 .. 3\n    döngü j = 0 .. 3\n        eğer j == 1: geç\n        eğer i == 1: çık\n        yaz "{i}{j} ",\nyaz "bitti"', '00 02 20 22 bitti\n'],
  ['n = 0\ndöngü değil (n >= 3)\n    n += 1\nyaz n', '3\n'],
  ['n = 5\ndöngü n: n -= 1; yaz n,\nyaz ""', '43210\n'],
  ['n = 0\ndöngü 0: n = 1\nyaz n\ndöngü 1: n += 1; eğer n > 4: çık\nyaz n', '0\n5\n'],
  ['iş f(m): döngü i = 0 .. 100: eğer m{i} == 0: dön i\nyaz f("dört"), f("")', '40\n'],
  ['iş f()\n    döngü\n        döngü i = 0 .. 5: eğer i == 3: dön i\nyaz f()', '3\n'],
  ['a = 3; b = 0\ndöngü a ve b < 10: a -= 1; b += 4\nyaz a, " ", b\ndöngü a > 0 veya b > 8: a -= 1; b -= 1\nyaz a, " ", b', '0 12\n-4 8\n'],
  ['k = 0\ndöngü i = 0 .. 2: k = k * 10 + i; döngü j = 5 .. 7: k = k * 10 + j\nyaz k', '56156\n'],
]);

küme('satırlar, ayraçlar, açıklamalar', [
  ['x = (1 +\n     2 +\n     3)\nyaz x', '6\n'],
  ['iş f(a, b): dön a * b\nyaz f(\n3,\n        4\n), [1,\n2][\n1\n], ("ab"){\n1}', '12298\n'],
  ['x = (1 # bir\n  # yalnız açıklama\n\n + 2) # iki\nyaz x', '3\n'],
  ['# baştaki açıklama\n\n   \nyaz 1 # sondaki "açıklama\n      # ortadaki, girintisi yanlış\nyaz 2\n# son', '1\n2\n'],
  ['eğer 1\n # az içeriden\n        yaz 1\n   # çok dışarıdan\n        yaz 2\n# en dıştan\n        yaz 3', '1\n2\n3\n'],
  ['eğer 1\n eğer 1\n    eğer 1\n              yaz 1\nyaz 2', '1\n2\n'],                                                          // girinti kaç boşluksa o
  ['eğer 1\n    eğer 1\n        eğer 1\n            yaz "iç"\n    yaz "dış"', 'iç\ndış\n'],
  ['x=5;y=x*2;yaz x+y;yaz x-y', '15\n-5\n'],
  ['yaz 1; ; ', '1: bu satır anlaşılmadı'],
  ['yaz "#", \'#\' # gerçek açıklama', '#35\n'],
  ['eğer 1\n    yaz 1\n    ', '1\n'],
  ['', ''],
  ['\n\n   \n# yalnız açıklama', ''],
]);

küme('yer değiştiren atamalar', [
  ['x = 100\nx += 7; yaz x,; x -= 50; yaz " ", x,; x *= 3; yaz " ", x,; x /= 2; yaz " ", x,; x %= 50; yaz " ", x', '107 57 171 85 35\n'],
  ['x = 0x5A\nx &= 0x3C; yaz x,; x |= 3; yaz " ", x,; x ^= 0xFF; yaz " ", x,; x <<= 2; yaz " ", x,; x >>= 1; yaz " ", x', '24 27 228 912 456\n'],
  ['x = -16\nx >>= 2; yaz x,; x >>>= 28; yaz " ", x,; x = 3.0; x *.= 2.5; yaz " ", x == 7.5', '-4 15 1\n'],
  ['G = 5\nG += 1; G *= G; G -= 6; G /= 4; G <<= 3; G %= 25; G |= 64; G ^= 1; G &= 0x7E; G >>= 1; G >>>= 1\nyaz G', '17\n'],
  ['t = [10, 20]\nt[0] += 5; t[1] -= t[0]; t[0] *= 2; t[1] <<= 3\nyaz t[0], " ", t[1]', '30 40\n'],
  ['m = "abc"\nm{0} += 1; m{1} -= 32; m{2} ^= 32\nyaz "{m:metin}"', 'bBC\n'],
  ['m = "\\@"\nm{0} -= 1\nyaz m{0}', '255\n'],
  ['t = [1, 2]\n(t)[0] = 5; (t + 4)[0] = 6; [9][0] = 1\nyaz t[0], t[1]', '2: bu satır anlaşılmadı'],                 // satır "[" ile başlayamaz
  ['t = [1, 2]\n(t)[0] = 5; (t + 4)[0] = 6\nyaz t[0], t[1]', '56\n'],
  ['iş t(): dön [1, 2, 3]\nt()[1] = 7; t()[1] += 1\nyaz t()[1]', '8\n'],
  ['x = 5\nx == 5: y', '2: bu satır hiçbir şey yapmıyor'],
]);

// ------------------------------------------------------------------ yaz

küme('yaz', [
  ['yaz "Merhaba dünya"', 'Merhaba dünya\n'],
  ['x = 5\nyaz "x = {x}, x² = {x * x}"', 'x = 5, x² = 25\n'],
  ['yaz "a\\nb\\{c\\}\\"d\\""', 'a\nb{c}"d"\n'],
  ['yaz ""; yaz "", 1; yaz 1, ""', '\n1\n1\n'],
  ['yaz 3 + 4, " ", -5, " ", 0', '7 -5 0\n'],
  ['yaz "a",; yaz "b",\nyaz "c"', 'abc\n'],
  ['x = 1\neğer x: yaz "a", yoksa: yaz "b",\nyaz "."', 'a.\n'],
  ['yaz "{"0" + 1}"', '1: burada bir değer bekleniyordu'],                                                                      // metnin içindeki ifadede metin olmaz
  ['ad = "Ali"\nyaz "{255:onaltılık} {65:harf}{66:harf} {ad:metin} {ad + 1:metin}"', 'ff AB Ali li\n'],
  ['iş yaz_yıldız(n): döngü i = 0 .. n: yaz_harf(\'*\')\nyaz "[{3:yıldız}] [{1 + 1 : yıldız }]"', '[***] [**]\n'],                 // kendi biçimin
  ['t = [1, 2]\nm = "xyz"\nyaz "{t[1]} {m{2}:harf} {(t[0] + 1) * 3} { t [ 0 ] }"', '2 z 6 1\n'],
  ['yaz "{1}{2}{3}", "{4}", "x{5}y"', '1234x5y\n'],
  ['yaz "%d & $x; # açıklama değil"', '%d & $x; # açıklama değil\n'],
  ['x = 5\nyaz "{x == 5} {x > 9 veya x} {değil x} {-x} {~x} {\'A\'}"', '1 5 0 -5 -6 65\n'],
  ['iş satır(): yaz_harf(33)\nyaz 1', '1: "satır" zaten var'],
]);

// ------------------------------------------------------------------ işlemler

const DEĞERLER = [0, 1, 2, 3, 7, 31, 32, 127, 128, 255, 65535, 65536, 0x7fffffff, -1, -2, -7, -128, -129, -32768, -65536, -0x80000000];
const HESAP = { // belgedeki tarifle, 64 bitlik tam sayılarla
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => b === 0n ? 0n : a / b, '%': (a, b) => b === 0n ? 0n : a % b,
  '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '*.': (a, b) => a * b >> 16n,
  '<<': (a, b) => a << (b & 31n), '>>': (a, b) => a >> (b & 31n), '>>>': (a, b) => BigInt.asUintN(32, a) >> (b & 31n),
  '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
  ve: (a, b) => a === 0n ? 0n : b, veya: (a, b) => a === 0n ? b : a,
};

for (const [işlem, f] of Object.entries(HESAP)) {
  test(`${işlem}: derlenirken, yazmaçta ve sayıyla karışık hep aynı`, () => {
    const s = ['x = 0; y = 0; t = 0'], beklenen = [];
    for (const a of DEĞERLER) {
      s.push(`x = ${a}`);
      for (const b of DEĞERLER) {
        const v = String(BigInt.asIntN(32, BigInt(f(BigInt(a), BigInt(b)))));
        s.push(`y = ${b}; t = ${/v|[!=]|^[<>]$/.test(işlem) ? `x ${işlem} y` : `x; t ${işlem}= y`}`,
          `yaz (${a}) ${işlem} (${b}), " ", x ${işlem} y, " ", x ${işlem} (${b}), " ", (${a}) ${işlem} y, " ", t`);
        beklenen.push(`${v} ${v} ${v} ${v} ${v}`);
      }
    }
    assert.deepEqual(koş(s.join('\n')).trimEnd().split('\n'), beklenen);
  });
}

küme('tek işlenenli işlemler', [
  ['a = 5; b = 0; c = -0x80000000\nyaz -a, " ", ~a, " ", değil a, " ", değil b, " ", -c, " ", ~c, " ", -b, " ", ~b', '-5 -6 0 1 -2147483648 2147483647 0 -1\n'],
  ['yaz -5, " ", ~5, " ", değil 5, " ", değil 0, " ", --5, " ", ~~5, " ", -~5, " ", ~-5', '-5 -6 0 1 5 5 6 4\n'],
  ['a = 5; b = 0\nyaz değil değil a, " ", değil değil b, " ", değil değil 5, " ", değil değil değil a, " ", -değil b, " ", ~değil a', '1 0 1 0 -1 -1\n'],
  ['a = 5\nyaz değil (a == 5), " ", değil (a != 5), " ", değil değil (a > 4), " ", değil (a > 4 ve a < 6)', '0 1 1 0\n'],
]);

// Belgedeki tablo, gevşekten sıkıya. "|", "^" ve "&" ayrı basamaklardır.
const BASAMAKLAR = [['veya'], ['ve'], ['==', '!=', '<', '>', '<=', '>='], ['|'], ['^'], ['&'], ['<<', '>>', '>>>'], ['+', '-'], ['*', '/', '%', '*.']];
const sıkılık = new Map(BASAMAKLAR.flatMap((b, i) => b.map((x) => [x, i])));

test('öncelik: ayraçsız yazılan, tabloya göre ayraçlanana eşittir', () => {
  const değerler = [[7, 2, 3], [1, 0, 5], [0, 4, -3], [-9, 6, 1]];
  const işlemler = [...sıkılık.keys()];
  for (const p of işlemler) {
    const s = ['a = 0; b = 0; c = 0'], beklenen = [];
    for (const [a, b, c] of değerler) {
      s.push(`a = ${a}; b = ${b}; c = ${c}`);
      for (const q of işlemler) {
        const ayraçlı = sıkılık.get(q) > sıkılık.get(p) ? `a ${p} (b ${q} c)` : `(a ${p} b) ${q} c`;     // eşitse soldan sağa
        const [x, y, z] = [a, b, c].map(BigInt), h = (i, u, v) => BigInt.asIntN(32, BigInt(HESAP[i](u, v)));
        const v = sıkılık.get(q) > sıkılık.get(p) ? h(p, x, h(q, y, z)) : h(q, h(p, x, y), z);
        s.push(`yaz a ${p} b ${q} c, " ", ${ayraçlı}, " ", (${a}) ${p} (${b}) ${q} (${c}), " ${p} ${q}"`);
        beklenen.push(`${v} ${v} ${v} ${p} ${q}`);
      }
    }
    assert.deepEqual(koş(s.join('\n')).trimEnd().split('\n'), beklenen);
  }
});

küme('öncelik: tek işlenenliler', [
  ['a = 2; b = 3\nyaz -a * b, " ", -a - b, " ", a * -b, " ", a - -b, " ", ~a & b, " ", ~a + 1', '-6 -5 -6 5 1 -2\n'],
  ['a = 0; b = 3\nyaz değil a == b, " ", (değil a) == b, " ", değil a + b, " ", değil a ve b, " ", değil b veya b', '1 0 0 3 3\n'],   // "değil", karşılaştırmadan gevşektir
  ['a = 0; b = 3\nyaz 1 + değil a == b, " ", 5 * değil b', '2 0\n'],
  ['t = [4, 5]\nm = "az"\nyaz -t[1], " ", ~m{0}, " ", değil t[0], " ", -t[0] + 1', '-5 -98 0 -3\n'],
  ['iş f(x): dön x + 1\nyaz -f(1), " ", f(1) * 2, " ", değil f(-1), " ", -f(2)[0] == 0', '-2 4 1 1\n'],
]);

küme('ve, veya: değer ve kısa kesme', [
  ['a = 3; b = 0\nyaz a ve 7, " ", b ve 7, " ", a veya 7, " ", b veya 7, " ", b veya b, " ", a ve b ve 9', '7 0 3 7 0 0\n'],
  ['iş iz(x): yaz_harf(\'a\' + x); dön x\nyaz iz(0) ve iz(1), iz(2) ve iz(3), iz(4) veya iz(5), iz(0) veya iz(6)', 'a0cd3e4ag6\n'],
  ['iş iz(x): yaz_harf(\'a\' + x); dön x\neğer iz(0) ve iz(1) veya iz(2) ve iz(3): yaz "."\neğer iz(0) veya iz(0) ve iz(1): yaz "olmaz" yoksa: yaz "!"', 'acd.\naa!\n'],
  ['iş iz(x): yaz_harf(\'a\' + x); dön x\neğer iz(1) veya iz(2): yaz "."\neğer değil iz(0) ve değil iz(1) veya iz(3): yaz "."', 'b.\nabd.\n'],
  ['iş iz(x): yaz_harf(\'a\' + x); dön x\nn = 2\ndöngü iz(n) ve n veya iz(0): n -= 1\nyaz n', 'cbaa0\n'],
  ['iş f(x): dön x > 3 ve x < 7 veya x == 10\ndöngü i = 0 .. 12: yaz f(i),\nyaz ""', '000011100010\n'],
  ['iş f(x, y): dön değil (x veya y) veya x ve değil y\nyaz f(0, 0), f(0, 1), f(1, 0), f(1, 1)', '1010\n'],
  ['x = 1\neğer 1 ve x: yaz "a",\neğer 0 veya x: yaz "b",\neğer 0 ve x: yaz "c",\neğer 1 veya x: yaz "ç",\neğer x ve 0: yaz "d",\neğer x ve 1 veya 0: yaz "e",\nyaz ""', 'abçe\n'],
  ['x = 5\nyaz (x > 3) + (x > 4) + (x > 5), " ", (x ve 2) * 3', '2 6\n'],
]);

küme('soldan sağa hesaplanır', [
  ['iş iz(x): yaz x,; dön x\ny = iz(1) + iz(2) * iz(3) - iz(4)\nyaz " ", y', '1234 3\n'],
  ['iş iz(x): yaz x,; dön x\ny = (iz(1) < iz(2)) + (iz(3) > iz(4)) + (iz(5) <= iz(6)) + (iz(7) >= iz(8)) + (iz(9) == iz(0)) + (iz(1) != iz(2))\nyaz " ", y', '123456789012 3\n'],
  ['iş iz(x): yaz x,; dön x\niş f(a, b, c): yaz " f",; dön a - b - c\ny = f(iz(9), iz(2), iz(3))\nyaz " ", y', '923 f 4\n'],
  ['iş iz(x): yaz x,; dön x\nT = [5, 6, 7]\nT[iz(1)] = iz(8)\nT[iz(2)] += iz(3)\nyaz " ", T[1], " ", T[2]', '1823 8 10\n'],
  ['iş iz(x): yaz x,; dön x\niş dizi(): yaz "d",; dön T\nT = [5, 6]\ndizi()[iz(0)] = dizi()[iz(1)]\nyaz " ", T[0]', 'd0d1 6\n'],
  ['G = 1\niş g(): G = 10; dön 5\nG += g()\nyaz G', '6\n'],                                                                     // eski değer önce okunur
  ['G = 1\niş g(): G = 10; dön 5\nyaz G + g(), " ", g() + G', '6 15\n'],
  ['T = [1]\niş g(): T[0] = 10; dön 5\nT[0] += g()\nyaz T[0]', '6\n'],
  ['iş iz(x): yaz x,; dön x\ny = iz(1) /. iz(2) *. iz(3)\nyaz "."', '123.\n'],
  ['iş iz(x): yaz x,; dön x\nyaz [10, 20, 30][iz(1)] + iz(2)', '1222\n'],
]);

// ------------------------------------------------------------------ doğrudan makineye

küme('aygıt, kopyala, doldur', [
  ["aygıt(10, 'a'); aygıt(10, 'b', 5, 6); aygıt(5 * 2, 10)\nx = aygıt(99, 1)\nyaz x", 'ab\n0\n'],
  ['a = "abcdef"; b = "123456"\nkopyala(a + 1, b, 3)\nyaz "{a:metin}"', 'a123ef\n'],
  ['a = "abcdef"\nkopyala(a + 1, a, 4)\nyaz "{a:metin}"\nkopyala(a, a + 1, 4)\nyaz "{a:metin}"', 'aabcdf\nabcddf\n'],                // üst üste binse de doğru
  ['a = "abcdef"\ndoldur(a + 2, \'x\', 3)\nyaz "{a:metin}"\ndoldur(a, \'y\', 0); doldur(a, \'z\', -1); kopyala(a, "q", -5)\nyaz "{a:metin}"', 'abxxxf\nabxxxf\n'],
  ['a = "abc"\nyaz kopyala(a, "x", 1) == a, doldur(a, 0, 1) == a', '11\n'],
]);

// ------------------------------------------------------------------ hatalar

küme('hatalar satırıyla ve adıyla söylenir', [
  // adlar
  ['yaz bilinmeyen(3)', '1: "bilinmeyen" burada bilinmiyor'],
  ['yaz 1\nyaz Yokki', '2: "Yokki" hiç değer almamış'],
  ['eğer 1: x = 5\nyaz x', '2: "x" burada bilinmiyor'],
  ['x = 1\n\n# açıklama\neğer 1\n    y = x\n    z = ikinci(birinci)\nyaz üçüncü', '6: "ikinci" burada bilinmiyor'],                     // kaynakta en önce geçen
  ['x += 1', '1: "x" henüz değer almamış'],
  ['x = 1\nyaz "{x:yokböyle}"', '2: "yaz_yokböyle" burada bilinmiyor'],
  ['iş f(): dön 1\niş f(): dön 2', '2: "f" zaten var'],
  ['sabit A = 1\nsabit A = 2', '2: "A" zaten var'],
  ['A = 1\nsabit A = 2', '2: "A" zaten var'],
  ['sabit A = 1\nA = 2', '2: "A" değiştirilemez'],
  ['sabit A = 1\nA += 2', '2: "A" değiştirilemez'],
  ['sabit küçük = 1', '1: sabitlerin adı büyük harfle başlar'],
  ['sabit 5 = 1', '1: sabitlerin adı büyük harfle başlar'],
  ['iş Büyük(): dön 1', '1: işlerin adı küçük harfle başlar'],
  ['iş f(Büyük): dön 1', '1: yerel adlar küçük harfle başlar'],
  ['döngü I = 0 .. 5: yaz 1', '1: yerel adlar küçük harfle başlar'],
  ['iş (): dön 1', '1: burada işin adı bekleniyordu'],
  ['iş dön(): dön 1', '1: burada işin adı bekleniyordu'],
  ['iş kopyala(a, b, c): dön 1', '1: "kopyala" zaten var'],
  // değer sayısı
  ['iş f(a): dön a\nyaz f(1, 2)', '2: "f" başka sayıda değer ister'],
  ['iş f(a): dön a\nyaz f()', '2: "f" başka sayıda değer ister'],
  ['yaz f(1)\nyaz f(1, 2)', '2: "f" başka sayıda değer ister'],
  ['yaz f(1)\niş f(a, b): dön a', '2: "f" daha önce başka sayıda değerle çağrılmış'],
  ['kopyala(1, 2)', '1: "kopyala" 3 değer ister'],
  ['doldur()', '1: "doldur" 3 değer ister'],
  // satırlar ve bloklar
  ['x == 5', '1: bu satır hiçbir şey yapmıyor'],
  ['x = 5\nx + 1', '2: bu satır hiçbir şey yapmıyor'],
  ['x = 5\nx', '2: bu satır hiçbir şey yapmıyor'],
  ['x = [5]\nx[0]', '2: bu satır hiçbir şey yapmıyor'],
  ['(5)', '1: bu satır hiçbir şey yapmıyor'],
  ['5', '1: bu satır anlaşılmadı'],
  ['"a"', '1: bu satır anlaşılmadı'],
  [')', '1: bu satır anlaşılmadı'],
  ['yoksa: yaz 1', '1: bu satır anlaşılmadı'],
  ['x = 5 6', '1: burada satır sonu bekleniyordu'],
  ['x = 5)', '1: burada satır sonu bekleniyordu'],
  ['x = 5 yaz 1', '1: burada satır sonu bekleniyordu'],
  ['yaz 1\neğer 1\nyaz 2', '3: burada daha içeriden başlayan bir satır bekleniyordu'],
  ['eğer 1 yaz 2', '1: burada ":" ya da satır sonu bekleniyordu'],
  ['eğer 1: eğer 2\n    yaz 1', '1: burada ":" bekleniyordu'],                                                                  // satır içi bloğun altına blok açılmaz
  ['eğer 1\n    yaz 1\n  yaz 2', '3: girinti hiçbir üst satırla aynı hizada değil'],
  ['eğer 1\n        yaz 1\n        eğer 1\n                yaz 1\n    yaz 2', '5: girinti hiçbir üst satırla aynı hizada değil'],
  ['  x = 1', '1: bu satır anlaşılmadı'],
  ['x = 1\n  y = 1', '2: bu satır anlaşılmadı'],
  ['çık', '1: "çık" ve "geç" yalnızca döngü içinde olur'],
  ['döngü: çık\ngeç', '2: "çık" ve "geç" yalnızca döngü içinde olur'],
  ['döngü\n    x = 1\n    iş f(): çık', '3: işler yalnızca en dış girintide tanımlanır'],
  ['eğer 1: iş f(): dön 1', '1: işler yalnızca en dış girintide tanımlanır'],
  ['iş f()\n    iş g(): dön 1\n    dön g()', '2: işler yalnızca en dış girintide tanımlanır'],
  // ifadeler
  ['x = ', '1: burada bir değer bekleniyordu'],
  ['x = 1 +\ny = 2', '1: burada bir değer bekleniyordu'],
  ['x = (1 + 2', '1: burada ")" bekleniyordu'],
  ['x = (1 + 2\ny = 3', '2: burada ")" bekleniyordu'],
  ['x = yer(1 2)', '1: burada ")" bekleniyordu'],
  ['x = yer(1,', '1: burada bir değer bekleniyordu'],
  ['x = [1, 2', '1: burada "]" bekleniyordu'],
  ['x = [1 2]', '1: burada "]" bekleniyordu'],
  ['x = "abc"{1]', '1: burada "}" bekleniyordu'],
  ['x = "abc"[1}', '1: burada "]" bekleniyordu'],
  ['x = 5\ny = [x]', '2: dizinin içindekiler sabit olmalı'],
  ['x = 5\nsabit A = x', '2: sabitin değeri derlenirken belli olmalı'],
  ['sabit A', '1: burada "=" bekleniyordu'],
  ['iş f: dön 1', '1: burada "(" bekleniyordu'],
  ['iş f(a b): dön 1', '1: burada ")" bekleniyordu'],
  ['iş f(5): dön 1', '1: burada ")" bekleniyordu'],
  ['x = aygıt', '1: burada "(" bekleniyordu'],
  ['n = 10\naygıt(n, 65)', '2: aygıt numarası bir sabit olmalı'],
  ['aygıt(10 65)', '1: burada ")" bekleniyordu'],
  ['döngü i = 0: yaz i', '1: burada ".." bekleniyordu'],
  ['döngü i = 0 .. 5 adım 0: yaz i', '1: adım, sıfırdan başka bir sabit olmalı'],
  ['n = 1\ndöngü i = 0 .. 5 adım n: yaz i', '2: adım, sıfırdan başka bir sabit olmalı'],
  // sözcükler
  ['x = 12ab', '1: sayıya bitişik harf'],
  ['x = 0x1G', '1: sayıya bitişik harf'],
  ['x = 1.5a', '1: sayıya bitişik harf'],
  ['yaz "abc', '1: metnin kapanan tırnağı yok'],
  ['yaz "abc\nyaz 1"', '1: metnin kapanan tırnağı yok'],
  ['yaz "abc\\', '1: metnin kapanan tırnağı yok'],
  ["x = 'ab'", '1: tek tırnak içinde bir harf olmalı'],
  ["x = ''", '1: tek tırnak içinde bir harf olmalı'],
  ["x = '\n'", '1: tek tırnak içinde bir harf olmalı'],
  ["x = '", '1: tek tırnak içinde bir harf olmalı'],
  ["x = 'a", '1: tek tırnak içinde bir harf olmalı'],
  ['x = 1\t+ 2', '1: bu işaret anlaşılmadı'],
  ['x = 1 € 1', '1: bu işaret anlaşılmadı'],                                                                                    // 128: "==" sanılmasın
  ['x = \x01', '1: bu işaret anlaşılmadı'],
  ['x = 3 × 4', '1: bu işaret anlaşılmadı'],
  ['x = 5 $ 3', '1: burada satır sonu bekleniyordu'],
  ['x = @', '1: burada bir değer bekleniyordu'],
  // metnin içindeki ifadeler
  ['yaz "{1 + }"', '1: burada bir değer bekleniyordu'],
  ['yaz "{}"', '1: burada bir değer bekleniyordu'],
  ['yaz "{1"', '1: metnin içinde "}" bekleniyordu'],
  ['yaz "{1:}"', '1: burada bir biçim adı bekleniyordu'],
  ['yaz "{1:5}"', '1: burada bir biçim adı bekleniyordu'],
  ['yaz "{1:harf", ")}"', '1: metnin içinde "}" bekleniyordu'],
  ['yaz "{f(", ")}"', '1: burada bir değer bekleniyordu'],                                                                      // ifade metnin dışına taşamaz
]);

küme('hatanın satırı kendi dosyasına göredir', [
  ['#: ilk\nyaz 1\n#: ikinci dosya\n\nyaz 2\nyaz yok()', 'ikinci dosya:3: "yok" burada bilinmiyor'],
  ['yaz yok()\n#: ikinci\nyaz 2', '1: "yok" burada bilinmiyor'],
  ['yaz 1 #: dosya değil\n    #: bu da değil\nx = ', '3: burada bir değer bekleniyordu'],
  ['#: a\n#: b\nx = ', 'b:1: burada bir değer bekleniyordu'],
  ['#: a\n#:\n#:b\nx = ', 'a:3: burada bir değer bekleniyordu'],
  ['x = (1 +\n#: ortada\n 2 +)', 'ortada:1: burada bir değer bekleniyordu'],
]);

// ------------------------------------------------------------------ sınırlar

const tekrar = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

küme('iç içe geçmenin sınırı', [
  [`yaz ${'('.repeat(98)}7${')'.repeat(98)}`, '7\n'],
  [`yaz ${'('.repeat(99)}7${')'.repeat(99)}`, '1: burası çok fazla iç içe'],
  [`x = 7\nyaz ${'- '.repeat(98)}x, " ", ${'değil '.repeat(98)}x`, '7 1\n'],
  [`x = ${'-'.repeat(100000)}1`, '1: burası çok fazla iç içe'],
  [`x = ${'['.repeat(100000)}`, '1: burası çok fazla iç içe'],
  [tekrar(98, (i) => ' '.repeat(i) + 'eğer 1\n') + ' '.repeat(98) + 'yaz 5', '5\n'],
  [tekrar(99, (i) => ' '.repeat(i) + 'eğer 1\n') + ' '.repeat(99) + 'yaz 5', '100: burası çok fazla iç içe'],
  ['eğer 1: '.repeat(98) + 'yaz 5', '5\n'],
  ['döngü: '.repeat(99) + 'yaz 5', '1: burası çok fazla iç içe'],
  ['x = 5\neğer x == 0: yaz 0\n' + tekrar(3000, (i) => `yoksa eğer x == ${i + 7}: x = ${i}\n`) + 'yoksa: yaz 9', '9\n'],                  // yan yana olanın sınırı yok
  [tekrar(400, (i) => `eğer ${i}: Bir = ${i}\n`) + 'yaz Bir', '399\n'],
]);

küme('yazmaçlar biterse', [
  [tekrar(200, (i) => `x${i} = ${i}\n`) + 'yaz x7 + x199', '206\n'],
  [tekrar(201, (i) => `x${i} = ${i}\n`), '201: bu iş çok fazla değişken kullanıyor'],
  [`iş f(${tekrar(200, (i) => `a${i}, `)}): dön a0 + a199\nyaz f(${tekrar(200, (i) => `${i + 1}, `)})`, '201\n'],
  [`iş f(${tekrar(201, (i) => `a${i}, `)}): dön a0`, '1: bu iş çok fazla değişken kullanıyor'],
  [`x = [${tekrar(300, (i) => `${i}, `)}]\nyaz x[299]`, '299\n'],
  [tekrar(200, (i) => `x${i} = 1\n`) + `yaz ${'x0 + '.repeat(49)}x1 + (${'x2 * (x3 + '.repeat(40)}1${')'.repeat(40)})`, '91\n'],
  [tekrar(200, (i) => `x${i} = 1\n`) + `yaz x0 ve ${'(x1 ve '.repeat(60)}x2${')'.repeat(60)}`, '201: bu iş çok fazla değişken kullanıyor'],
  [tekrar(195, (i) => `x${i} = 1\n`) + `iş f(a): dön a\nyaz ${tekrar(60, () => '1 + f(x0 + ')}1${')'.repeat(60)}`, '197: bu iş çok fazla değişken kullanıyor'],
]);

test('yer biterse: "program çok büyük"', () => {
  const büyük = (kaynak, satır) => assert.equal(koş(kaynak), `${satır}: program çok büyük`);
  // metinler ve diziler: 224 KB
  assert.equal(koş(`m = "${'k'.repeat(229000)}"\nyaz m{228999}`), '107\n');
  büyük(`m = "${'k'.repeat(230000)}"`, 1);
  assert.equal(koş(`m = [${tekrar(16000, (i) => i + ',')}]\nyaz m[15999]`), '15999\n');
  büyük(`yaz 1\nm = [${tekrar(16001, (i) => i + ',')}]`, 2);
  büyük(tekrar(4, (j) => `M${j} = [${tekrar(15000, () => '7,')}]\n`), 4);
  // genel değişkenler: 3568; ilk 16 sözcük makinenindir
  assert.equal(koş(tekrar(3567, (i) => `G${i} = ${i}\n`) + 'yaz G3566'), '3566\n');
  büyük(tekrar(3568, (i) => `G${i} = ${i}\n`), 3568);
  // simgeler: 256 KB
  assert.equal(koş(`${'k'.repeat(250000)} = 7\nyaz ${'k'.repeat(250000)}`), '7\n');
  büyük(`x = 1; ${'k'.repeat(262000)} = 7`, 1);
  assert.match(koş(tekrar(12000, (i) => `sabit SABİT_ADI_${i} = ${i}\n`)), /^\d+: program çok büyük$/);
  // atlamalar: iki yana 32767 sözcük
  assert.equal(koş(`x = 1\neğer x\n${'    x += 5; Bir = x\n'.repeat(16300)}yoksa: x = 3\nyaz x`), '81501\n');
  büyük(`x = 1\neğer x\n${'    x += 5; Bir = x\n'.repeat(16400)}yoksa: x = 3\nyaz x`, 16403);
  assert.equal(koş(`x = 1\ndöngü x\n${'    x += 5; Bir = x\n'.repeat(16300)}    çık\nyaz x`), '81501\n');
  büyük(`x = 1\ndöngü x\n${'    x += 5; Bir = x\n'.repeat(16400)}    çık\nyaz x`, 16404);
  // kod: 52 bin sözcük
  assert.match(koş('x = 1\n' + 'x += 5; Bir = x\n'.repeat(27000)), /^26\d{3}: program çok büyük$/);
});

test('uzaktaki işler', () => { // 32767. sözcükten sonraki adresler AL ile işaretli yüklenir
  const uzak = tekrar(8500, (i) => `Bir = ${i}; İki = Bir\n`);
  assert.equal(koş(`iş önce(): dön sonra\n${uzak}iş arada(x): dön x * 2\niş orada(): dön arada\niş sonra(x): dön x + 1
f = arada
g = orada()
T = [0]
T[0] = sonra
yaz f == g, " ", f(21), " ", g(4), " ", arada(5), " ", T[0](9), " ", önce()(1), " ", önce() == sonra, " ", T[0] == sonra`), '1 42 8 10 10 2 1 1\n');
});

test('uzun adlar ve uzun biçimler', () => {
  for (const n of [100, 120]) assert.equal(koş(`iş yaz_${'k'.repeat(n)}(x): yaz_sayı(x + 1)\nx = 7\nyaz "{x:${'k'.repeat(n)}}"`), '8\n');
  const [a, b] = ['a'.repeat(3000) + 'b', 'a'.repeat(3000) + 'c'];
  assert.equal(koş(`${a} = 1; ${b} = 2; yaz ${a} * 10 + ${b}`), '12\n');
});

// ------------------------------------------------------------------ katmanlar

// Okurun programı, çalışan sistemin üstüne derlenir. Sistemin işlerini çağırabilir; aynı adla kendi
// işini tanımlarsa, tanımından önce de sonra da kendi işi geçerlidir. Sabitleri de kendine göre
// tanımlayabilir. Sistem kendininkileri kullanır.
const SİSTEM = `${KÜTÜK}iş kare(a, b): yaz "sistemin karesi {a} {b}"; dön 1
iş hazır(): dön 9
iş dıştan(): dön hazır()
sabit EKRANI = 7
iş ekranı(): dön EKRANI
Boşu = 3
`;

function üstte(kaynak) {
  const sonuç = {};
  assert.equal(derleyicileriKarşılaştır(kaynak, iç, sonuç, SİSTEM), null, kaynak);
  const { hata } = sonuç.ilk;
  return hata ? `${hata.satır}: ${hata.ileti}` : yürüt(sonuç.ilk).çıktı;
}

test('okurun programı sistemin üstünde', () => {
  for (const [kaynak, beklenen] of [
    ['kare(1, 2)', 'sistemin karesi 1 2\n'],
    ['yaz EKRANI, " ", hazır(); Boşu += 2; yaz Boşu', '7 9\n2\n'],                                 // sistemin ilk satırları koşmadı
    ['iş kare(x): yaz "benim karem {x}"\nkare(5)', 'benim karem 5\n'],
    ['kare(5)\niş kare(x): yaz "benim karem {x}"', 'benim karem 5\n'],
    ['iş ana(): kare(5); yaz hazır()\niş kare(x): yaz "benim karem {x}"\nana()', 'benim karem 5\n9\n'],
    ['yaz dıştan(), " ", hazır()\niş hazır(): dön 4\nyaz dıştan(), " ", hazır()', '9 4\n9 4\n'],
    ['iş yaz_sayı(n): yaz_harf(\'<\'); yaz_harf(n); yaz_harf(\'>\')\nyaz 65', '<A>\n'],
    ['kare = 5\nyaz kare', '5\n'],                                                                // yerel değişken de olabilir
    ['kare(1, 2)\nkare = hazır\nyaz kare()', 'sistemin karesi 1 2\n9\n'],
    ['T = [kare, hazır]\nT[0](3, 4); yaz T[1]()', 'sistemin karesi 3 4\n9\n'],
    ['kare(1, 2)\nf = kare\nf(5, 6)', 'sistemin karesi 1 2\nsistemin karesi 5 6\n'],
    ['yaz 1\nkare(1)', '2: "kare" başka sayıda değer ister'],
    ['yaz 1\nkare(1)\nkare(1, 2)', '2: "kare" başka sayıda değer ister'],
    ['kare(1, 2)\nkare(1)', '2: "kare" başka sayıda değer ister'],
    ['kare(5)\niş kare(x): dön 1\nkare(1, 2)', '3: "kare" başka sayıda değer ister'],
    ['yok(1)\nkare(1)', '1: "yok" burada bilinmiyor'],
    ['kare(1)\niş kare(x, y): dön 1', '2: "kare" daha önce başka sayıda değerle çağrılmış'],
    ['iş kare(x): dön 1\niş kare(x): dön 2', '2: "kare" zaten var'],
    ['f = kare\niş kare(x): dön 1', '2: "kare" zaten var'],                                       // f sistemin işi oldu bile
    ['iş kare(x): dön x + 1\nf = kare\nyaz f(4), " ", kare(5)', '5 6\n'],
    ['iş kare(x): dön x + 1\nf = kare\nkare(1, 2)', '3: "kare" başka sayıda değer ister'],
    ['EKRANI = 5', '1: "EKRANI" değiştirilemez'],
    ['sabit EKRANI = 5\nyaz EKRANI, " ", ekranı()', '5 7\n'],
    ['sabit KARE = 2, EKRANI = KARE + 1\niş f(): dön EKRANI\nyaz f()', '3\n'],
    ['yaz EKRANI\nsabit EKRANI = 5', '2: "EKRANI" zaten var'],                                       // sistemin sabiti kullanıldı bile
    ['sabit EKRANI = 5\nsabit EKRANI = 6', '2: "EKRANI" zaten var'],
    ['sabit EKRANI = 5\nEKRANI = 6', '2: "EKRANI" değiştirilemez'],
    ['sabit Boşu = 5', '1: "Boşu" zaten var'],
  ]) assert.equal(üstte(kaynak), beklenen, `\n${kaynak}\n`);
});

// ------------------------------------------------------------------ belge, iletiler

test('kaynaktaki her hata iletisi en az bir kez görüldü', () => {
  const kaynak = readFileSync(join(KÖK, 'kaynak/derleyici.kalem'), 'utf8').replace(/#.*/g, '');
  const iletiler = [...kaynak.matchAll(/(?:hata(?:sı)?|bekle)\([^"\n]*"((?:[^"\\]|\\.)*)"/g)].map(([, m]) => m.replace(/\\(.)/g, '$1'));
  assert.ok(iletiler.length > 25);
  assert.deepEqual(iletiler.filter((m) => !görülenHatalar.has(m)), []);
});

test('belgedeki örnekler', () => {
  const belge = readFileSync(join(KÖK, 'belgeler/kalem.md'), 'utf8');
  const [ilk] = belge.match(/(?<=```\n)# İlk program[^`]*/);
  assert.equal(koş(ilk), '1. Merhaba dünya!\n2. Merhaba dünya!\n3. Merhaba dünya!\n');
});

// ------------------------------------------------------------------ rastgele programlar

test('rastgele programlar: yorumlayıcı = ilk derleyici = iç derleyici', () => {
  for (let tohum = 1; tohum <= 80; tohum++) {
    const fark = programıSına(new Üretici(tohum).program(), iç);
    assert.equal(fark, null, `tohum ${tohum}: ${fark}\n(node testler/derleyici-bulanik.mjs 1 ${tohum})`);
  }
});

test('bozuk programlar: iki derleyici aynı hatayı verir, yerinin dışına yazmaz', () => {
  for (let tohum = 1; tohum <= 200; tohum++) {
    const ü = new Üretici(tohum), fark = derleyicileriKarşılaştır(boz(ü.program(), ü), iç);
    assert.equal(fark, null, `tohum ${tohum}: ${fark}\n(node testler/derleyici-bulanik.mjs --boz 1 ${tohum})`);
  }
});
