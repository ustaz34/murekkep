# Kalem

Kalem, Mürekkep makinesinin dilidir: küçük, Türkçe, girintili. Derleyicisi de Kalem ile
yazılmıştır (`kaynak/derleyici.kalem`) ve tek geçişte doğrudan makine komutu üretir.

```
# İlk program
iş selamla(ad, kaç)
    döngü i = 0 .. kaç
        yaz "{i + 1}. Merhaba {ad:metin}!"

selamla("dünya", 3)
```

## Değerler

Tek tür vardır: **32 bitlik işaretli tam sayı.** Metin, dizi, iş, doğru/yanlış… hepsi sayıdır;
metin ve dizi, bellekte durdukları yerin adresidir. Taşan bitler atılır.

| yazılış | anlamı |
|---|---|
| `42`, `0x2A` | tam sayı |
| `'A'`, `'\n'` | harfin kodu (Windows-1254) |
| `3.14` | 16.16 kesirli sayı: 3,14 × 65536, en yakına yuvarlanmış (noktadan sonraki ilk 8 basamak sayılır) |
| `"metin"` | sonunda 0 baytı olan harfler; değeri ilk harfin adresi |
| `[1, 2, 3]` | derlenirken yerleştirilen dört baytlık sözcükler; değeri ilkinin adresi |

Metin içinde `\n` satır sonu, `\"` tırnak, `\\` ters bölü, `\{` küme ayracıdır. `\A`, `\B`, … `\_`
yazı tiplerindeki 1–31 numaralı simgelerdir (`\A` sol ok, `\B` sağ ok, `\E` çalıştır…; 28 için `\|`).

## Adlar

**Özel adlar büyük harfle başlar.** Türkçede özel adı herkes tanır; Kalem'de de büyük harfle
başlayan ad **genel** bir değişkendir (ya da sabittir), her yerden görülür. Küçük harfle
başlayan ad **yereldir**: yalnızca değer aldığı bloğun içinde yaşar. İşlerin adı küçük harfle
başlar ve her yerden çağrılır.

Bir değişken ilk değerini aldığı yerde doğar; ayrıca bildirmek gerekmez. Genel değişkenler
programın başında 0'dır. Bir iş, tanımından önce de çağrılabilir.

```
Puan = 0                 # genel
sabit EN = 360, BOY = 512
iş artır(kaç): Puan += kaç
```

## Deyimler

Blok, iki noktayla aynı satırda (`;` ile ayrılmış deyimler) ya da alt satırda daha içeriden
yazılır. `#` satır sonuna kadar açıklamadır. Ayraç içindeyken satır bitse de deyim sürer.

```
x = 5                          x += 2      (+ - * / % & | ^ << >> >>> *. /. ile)
dizi[i] = 7                    dört baytlık sözcük:  dizi + 4·i adresi
metin{i} = 'a'                 bayt:                 metin + i adresi

eğer x > 5: yaz "büyük"
yoksa eğer x == 5: yaz "beş"
yoksa
    yaz "küçük"

döngü                          sonsuza kadar
döngü x > 0                    koşul doğru oldukça
döngü i = 0 .. 10              i = 0, 1, … 9   (son sayı döngüye girmez)
döngü i = 9 .. -1 adım -1      i = 9, 8, … 0   (adım bir sabittir)
çık                            döngüden çık
geç                            sonraki tura geç

iş topla(a, b)                 işin tanımı (yalnızca en dış girintide)
    dön a + b                  "dön" yoksa ya da değersizse iş 0 döndürür
```

`eğer koşul: … yoksa: …` tek satırda da yazılabilir; tek satırlık bir blok, girintili bir blok açamaz.

Döngünün sayacı hep yeni bir yerel değişkendir. Başı ve sonu döngüye girilirken bir kez hesaplanır:
içeride değişen bir uzunluk döngüyü uzatmaz, kısaltmaz. Sabitin değeri derlenirken belli olmalıdır
ve sabit, kullanılmadan önce tanımlanır; `ve`, `veya`, `/.` ile çağrılar sabit hesabına girmez.

## yaz

`yaz` sayfaya yazar. Metnin içindeki `{ifade}` sayı olarak, `{ifade:biçim}` ise `yaz_biçim`
işiyle yazılır; hazır biçimler `metin`, `harf`, `kesir`, `onaltılık`, `roma`. Kendi biçimini
eklemek için `yaz_ad(değer)` işini tanımlamak yeter. Virgülle birden çok şey yazılabilir; sonda virgül
kalırsa alt satıra geçilmez. Ayraçların içindeki ifadede tırnaklı metin olamaz.

```
yaz "{ad:metin}: {puan} puan, {hız:kesir} m/s"
yaz 3 + 4
yaz "Adın ne? ",
```

## İşlemler (gevşekten sıkıya)

| | |
|---|---|
| `veya` | soldaki 0 değilse o, yoksa sağdaki |
| `ve` | soldaki 0 ise 0, yoksa sağdaki |
| `değil` | 0 ise 1, değilse 0 |
| `== != < > <= >=` | 1 ya da 0 |
| `\|` · `^` · `&` | bit bit veya · ayrı · ve |
| `<< >> >>>` | kaydırma; `>>` işareti korur, `>>>` soldan 0 getirir |
| `+ -` | |
| `* / %` · `*. /.` | bölme sıfıra doğru keser, 0'a bölüm 0'dır · kesirli çarpma `(a·b) >> 16` ve bölme |
| `-x ~x` | |
| `a[i] a{i} f(x)` | sözcük, bayt, çağrı |

Aynı sıkılıktaki işlemler soldan sağa birleşir; değerler de soldan sağa hesaplanır. `a[i] += f()`
önce eski değeri okur, sonra `f`yi çağırır.

`x *. y` kesirli iki sayıyı çarpar; biri düz tam sayıysa sonuç da düz tam sayıdır:
`100 *. 0.5 = 50`.

Bir işin adı ayraçsız yazılırsa değeri o işin adresidir; değişkendeki iş `f(x)` diye çağrılır.

## Doğrudan makineye

- `aygıt(no, s0, s1, s2)` — makinenin aygıtına sorar (`belgeler/makine.md`); `no` sabittir.
- `kopyala(hedef, kaynak, boy)`, `doldur(hedef, bayt, boy)` — tek komutta bellek işleri.

## Sistemin üstünde

Defter'de yazılan program, çalışan sistemin üstüne derlenir: sistemin bütün işlerini çağırabilir,
genel değişkenlerini okuyup değiştirebilir. Program bir işe ya da sabite sistemdekiyle aynı adı
verirse her yerde kendininki geçerlidir; sistem kendininkini kullanmayı sürdürür. Genel değişkenler
ise ortaktır: `Tuş` ya da `Boş` sistemin değişkenidir. Program bitince sistem eski hâline döner.

## Sınırlar

İç içe en çok 99 blok ya da ayraç, bir işte 200 yerel değişken, 3568 genel değişken, bir dizide
16.000 öğe, 53.248 sözcük kod, 224 KB metin ve dizi. Aşan program derlenmez, neyin aştığı söylenir.

## Dilbilgisi

```
program  = { satır }
satır    = deyim { ";" deyim } SATIRSONU
deyim    = "iş" ad "(" [ ad { "," ad } ] ")" blok
         | "sabit" Ad "=" ifade { "," Ad "=" ifade }
         | "eğer" ifade blok { "yoksa" "eğer" ifade blok } [ "yoksa" blok ]
         | "döngü" [ ifade | ad "=" ifade ".." ifade [ "adım" ifade ] ] blok
         | "dön" [ ifade ] | "çık" | "geç"
         | "yaz" öğe { "," öğe } [ "," ]
         | yer ( "=" | işlem "=" ) ifade
         | çağrı
blok     = ":" deyim { ";" deyim } | SATIRSONU GİRİNTİ { satır } ÇIKINTI
yer      = ad | birincil "[" ifade "]" | birincil "{" ifade "}"
birincil = SAYI | METİN | ad | "(" ifade ")" | "[" [ ifade { "," ifade } ] "]"
         | birincil ( "[" ifade "]" | "{" ifade "}" | "(" [ ifade { "," ifade } ] ")" )
```

`#: ad` biçimindeki açıklama satırı yeni bir dosyanın başladığını söyler; hata iletilerindeki
satır numarası o dosyaya göredir.
