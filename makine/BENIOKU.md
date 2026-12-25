# Aynı makine, on sekiz dilde

Bir bilgisayarı yıllar sonra yeniden kurabilmek için ne kadar bilgi gerekir? Mürekkep'in
yanıtı bir sayfadır: [belgeler/makine.md](../belgeler/makine.md). Bu dizin o yanıtın
sağlamasıdır. Aynı sayfaya bakılarak on sekiz dilde on sekiz makine yazıldı; hiçbiri dışarıdan
kitaplık istemez, çoğu tek dosyadır. Hepsi aynı 296 sınamadan bit bit aynı sonuçla çıkar, aynı
sistemi açar, ekrana aynı sayfayı çizer.

<table><tr>
<td><img src="resim/pencere.png" width="300" alt="İçindekiler sayfası: Kâtip, Hattat, Sazende, Hezarfen, Mangala, Meddah, Matbaa, Örnekler, Kılavuz, Önsöz"></td>
<td><img src="resim/ucbirim.png" width="560" alt="Aynı sayfanın uçbirimde Braille harfleriyle çizilmiş üst yarısı"></td>
</tr><tr>
<td align="center">C ile, kendi penceresinde</td>
<td align="center">AWK ile, uçbirimde</td>
</tr></table>

| dil | makinenin kendisi | bütünü | milyon komut/sn | sistemin açılışı |
|:--|--:|--:|--:|--:|
| [C](c/cekirdek.h) | 100 satır | 375 satır | 100 | 0,28 sn |
| [x86-64](x86-64/makine.asm) | 217 satır | 1112 satır | 468 | 0,21 sn |
| [Rust](rust/makine.rs) | 107 satır | 368 satır | 143 | 0,41 sn |
| [Zig](zig/makine.zig) | 111 satır | 392 satır | 143 | 0,42 sn |
| [Go](go/makine.go) | 142 satır | 443 satır | 113 | 0,44 sn |
| [Swift](swift/makine.swift) | 78 satır | 305 satır | 130 | 0,66 sn |
| [C#](csharp/Makine.cs) | 89 satır | 323 satır | 123 | 0,48 sn |
| [Java](java/Makine.java) | 85 satır | 318 satır | 52 | 1,47 sn |
| [Dart](dart/makine.dart) | 77 satır | 256 satır | 38 | 1,03 sn |
| [JavaScript](../js/makine.js) | 177 satır | 312 satır | 148 | 0,84 sn |
| [Python](python/makine.py) | 92 satır | 249 satır | 2,3 | 55 sn |
| [Ruby](ruby/makine.rb) | 94 satır | 254 satır | 4,2 | 24 sn |
| [PHP](php/makine.php) | 116 satır | 298 satır | 10 | 9,79 sn |
| [Perl](perl/makine.pl) | 86 satır | 253 satır | 1,7 | 50 sn |
| [Lua](lua/makine.lua) | 92 satır | 286 satır | 7,7 | 13 sn |
| [AWK](awk/makine.awk) | 108 satır | 322 satır | 1,5 | 69 sn |
| [Bash](bash/makine.sh) | 91 satır | 279 satır | 0,08 | 1416 sn |
| [Kalem](kalem/makine.kalem) | 167 satır | 208 satır | 2,7 | 35 sn |

*Makinenin kendisi* bellek, yazmaçlar ve otuz iki komuttur; *bütünü*ne aygıtlar, uçbirim ve
komut satırı da girer. Boş satırlarla açıklamalar sayılmadı; C'nin penceresi ayrı bir dosyadır,
170 satır da o tutar. *Sistemin açılışı*nda makine yüz milyon kadar komut yürütür: kâğıttaki bütün
kaynağı derler, ilk sayfayı çizer. Süreler işlemci süresidir, başka işlerin de çalıştığı dört
çekirdekli bir Linux makinesinde ölçüldü; `node makine/olc.mjs` sizin bilgisayarınızda yeniden ölçer.

## Yan yana

Bir komutun on sekiz dildeki hâli, her birinin kendi dosyasından. `KESİR`, 16 biti virgülden
sonraya ayrılmış iki sayıyı çarpar: sonuç 64 bite taşar, kesri aşağı yuvarlanır, düşük 32 biti
kalır. Her dil burada kendi huyunu belli eder.

```
C           *a = (int32_t)((int64_t)x * y >> 16);
x86-64      imul ecx
            shrd eax, edx, 16
Rust        r[a] = (x as i64 * y as i64 >> 16) as i32,
Zig         a.* = @truncate(@as(i64, x) * y >> 16)
Go          r[a] = int32(int64(x) * int64(y) >> 16)
Swift       R[a] = Int32(truncatingIfNeeded: (Int64(x) * Int64(y)) >> 16)
C#          a = (int)((long)x * y >> 16);
Java        R[a] = (int) ((long) x * y >> 16);
Dart        r[a] = x * y >> 16;
JavaScript  R[a] = Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536);
Python      R[a] = kırp(x * y >> 16)
Ruby        r[a] = kırp(x * y >> 16)
PHP         $R[$a] = $x * $y >> 16 << 32 >> 32;
Perl        $R[$a] = kırp($x * $y >> 16)
Lua         R[a] = sar(x * y >> 16)
AWK         t = mod(y, 65536); R[a] = s32(x * ((y - t) / 65536) + taban(x * t / 65536))
Bash        ((R[a] = x * y >> 16 << 32 >> 32))
Kalem       a[0] = x *. y
```

Kalem'in satırı en kısası, çünkü makine onun için tasarlandı.

## Çalıştırmak

Önce açılacak görüntü hazırlanır, sonra makinelerden biri seçilir:

```sh
node araclar/yap.mjs --ham                    # yapim/ham.img

cc -O2 -o makine makine/c/makine.c && ./makine yapim/ham.img
python3 makine/python/makine.py yapim/ham.img
awk -f makine/awk/makine.awk -- yapim/ham.img
```

Öteki dillerin derleme satırı kendi dosyasının başındadır. Her makine şunları bilir:

| | |
|:--|:--|
| `makine ham.img` | bilgisayarı uçbirimde açar |
| `makine ham.img --kare 60 --cikti ekran.pbm` | ekransız 60 kare yürütür, son ekranı resim olarak yazar |
| `makine --uyum sinama.img 4000` | uyum sınamasının bir satırlık yanıtını verir |
| `makine ham.img --pencere` | yalnızca C: X11'de kendi penceresini açar |

Uçbirimde her Braille harfi ekranın 2 × 4 noktasını gösterir; 180 sütuna 128 satırlık bir
uçbirimde sayfa noktası noktasına görünür, daha küçüğünde küçültülür. Klavye ile fare
bildiğiniz gibi çalışır. Şunlar makinenindir:

| tuş | |
|:--|:--|
| Ctrl-Q | makineyi kapatır |
| Ctrl-D | çalışan işi keser |
| PgDn, PgUp | sayfaya yaklaşıp aşağı iner, geri çıkar |

Dolaba kaldırılanlar görüntünün yanındaki `ham.img.dolap` dosyasında durur. Matbaanın bastığı
yapraklar da oraya SVG olarak düşer; gerçek yazıcıdan gerçek boyutta alınabilir.
GÜNLÜK aygıtına yazılan her şey olduğu gibi hata çıktısına gider: tanımadığınız birinin görüntüsünü
uçbirimde açarken `2> gunluk.txt` ekleyin.
(x86-64 makinesi bu ikincisini yapmaz, saati de Greenwich'e göredir.)

## Mürekkep'in içinde Mürekkep

[`kalem/makine.kalem`](kalem/makine.kalem), Mürekkep makinesinin Mürekkep'in kendi diliyle
yazılmışıdır. Kendisi de bir Mürekkep makinesinde çalışır ve içinde bütün bilgisayarı açar:

```sh
node makine/kalem/makine.mjs yapim/ham.img                        # iki kat, JavaScript içinde
node makine/kalem/makine.mjs --dis ./makine yapim/ham.img         # dıştaki, az önce derlediğimiz C
node makine/kalem/makine.mjs yapim/ham.img --goruntu ic.img       # iç içe görüntü; her makine açar
```

İçteki makinenin 8 MiB'lık belleği, belleği zaten o kadar olan dıştakine sığmaz. Bu yüzden
sayfalara bölünür, hiç yazılmamış sayfaların hepsi tek bir boş sayfayı paylaşır. İçteki bir
komut dıştaki aşağı yukarı elli komuta mal olur. `ic.img` de bir görüntü olduğuna göre onun da
içine girilebilir: üç kat derinde, içindekiler sayfası aynı noktalarla çizilir.

## Kendi makineniz

En iyisi bu dizindeki dosyalara hiç bakmadan, yalnızca
[makine.md](../belgeler/makine.md)'yi okuyarak başlamaktır. Bir akşamlık iştir. `--uyum`u
yazdıktan sonra makinenizi sınamalara verin:

```sh
node testler/uyum/kostur.mjs -- ./makinem
```

Bir yanlışınız varsa sınama yalnızca "olmadı" demez, makinenizi ikiye bölerek arar ve doğru
yoldan ayrıldığı ilk komutu gösterir. Örneğin `KESİR`i sıfıra doğru yuvarlayan biri şunu görür:

```
✗  ./makinem: 249/296  (10.4 sn)
   kesir: 545. komut, 32 adresinde: KESİR r5 r3 r4     (r[a] = 32767, x = 1, y = -1, f = 0)
      doğrusu  r[f + 5]: 32767 → -1
```

Sınamaların ne istediği [testler/uyum/OKU.md](../testler/uyum/OKU.md)'dedir. Makineniz
hepsinden geçince [`makineler.mjs`](makineler.mjs)'ye bir satır ekleyin; o da bu tabloya girsin.
