# Hurufat

Mürekkep'in ekranında iki yazı vardır:

- **Defter**, kitap yazısı: orantılı, serifli, gözesi 16 nokta yüksekliğinde.
- **Daktilo**, kod yazısı: eş aralıklı, gözesi 6 × 12 nokta; ekranın bir satırına 60 harf sığar.

Ekran 360 × 512 noktadır ve tek renktir: gri yoktur, kenar yumuşatma yoktur, her nokta ya
kâğıttır ya mürekkep. İki yazı da bu ekran için sıfırdan, nokta nokta çizildi; hiçbir harf başka
bir yazı tipinden alınmadı ya da dönüştürülmedi.

| | |
|---|---|
| <img src="ornek/defter-3x.png" width="360" alt="Defter yazısının bütün harfleri, rakamları ve simgeleri"> | <img src="ornek/metin-3x.png" width="360" alt="Defter yazısıyla dizilmiş bir öykü sayfası"> |
| <img src="ornek/daktilo-3x.png" width="360" alt="Daktilo yazısıyla kısa bir Kalem programı ve harf çizelgesi"> | <img src="ornek/boylar-3x.png" width="360" alt="Başlık boyları, kalın ve eğik yazı, ters renkli şerit"> |

| Dosya | İçinde ne var |
|---|---|
| `defter.txt`, `daktilo.txt` | harflerin çizimi; asıl kaynak bunlardır |
| `onizle.mjs` | çizimleri okur, denetler, örnek sayfaları PNG olarak basar |
| `ornek/` | o sayfalar: `-1x` ekrandaki boyu, `-3x` üç kat büyütülmüşü |

`araclar/hurufat.mjs` bu iki metin dosyasını sistemin kaynağına giren `kaynak/hurufat.kalem`'e
çevirir.

## Biçim

Yazılar düz metindir (UTF-8); istediğin düzenleyiciyle açıp noktaların yerini değiştirebilirsin.
Önce ölçüler, sonra harfler gelir:

```
; noktalı virgülle başlayan satırlar açıklamadır, boş satırlar atlanır
ad Defter
yükseklik 16
taban 12
büyük 9
küçük 6

harf 231 ç 6
.....
.....
.....
.....
.....
.....
.###.
#..##
#....
#....
##..#
.###.
..#..
...#.
.##..
.....
```

| Ölçü | Anlamı |
|---|---|
| `ad` | yazının adı |
| `yükseklik` | gözenin yüksekliği; bir satırdan ötekine de bu kadar inilir |
| `taban` | taban çizgisinin üstünde kalan satır sayısı |
| `büyük`, `küçük` | büyük harflerin ve kuyruksuz küçük harflerin (x, a, o) boyu |
| `sabit` | bütün harflerin ortak eni; yalnız Daktilo'da vardır |

Her harf `harf <kod> <ad> <ilerleme> [sol]` satırıyla başlar:

- **kod**: harfin Windows-1254'teki kodu. 1–31 arasındaki kodlar simgelerdir.
- **ad**: okuyana kolaylık olsun diye harfin kendisi ya da boşluksuz bir ad. Araçlar buna bakmaz.
- **ilerleme**: harf basılınca kalemin kaç nokta sağa gideceği. Sıradaki harfle aradaki boşluk da
  bunun içindedir.
- **sol**: resmin kaç nokta sağdan başlayacağı. Yazılmazsa 0'dır; şu anda hiçbir harfin buna
  ihtiyacı yok.

Altındaki satırlarda `.` kâğıt, `#` mürekkeptir. Sağdaki boş sütunlar yazılmayabilir.

`onizle.mjs` şunları denetler: gereken bütün kodlar çizilmiş mi, her harf tam `yükseklik` kadar
satır mı, mürekkep 0 ile `ilerleme` arasında kalıyor mu, harflerin sağında en az bir boş sütun var
mı (yoksa komşularına yapışırlar), rakamlar aynı ende mi, Daktilo'nun bütün harfleri 6 nokta mı.

## Ölçüler

Satırlar yukarıdan aşağıya, 0'dan başlayarak sayılır.

| | Defter | Daktilo |
|---|---|---|
| büyük harflerin üstündeki işaretler | 0–1 | 0–1 |
| b d f h k l | 2–11 | 1–8 |
| büyük harfler | 3–11 | 2–8 |
| küçük harflerin üstündeki işaretler | 3–4 | 1–2 |
| küçük harfler | 6–11 | 4–8 |
| kuyruklar ve çengeller | 12–14 | 9–11 |
| ilerleme | 3–17 | 6 |
| boşluk | 4 | 6 |
| rakamlar | eski usul, hepsi 7 nokta eninde | büyük harf boyunda |

Daktilo'da yer dar olduğu için Ğ, Â, Î ve Û'nun gövdesi ötekilerden bir satır kısadır.

Defter'le dizilen Türkçe düzyazıda 312 noktalık bir satıra ortalama 50 harf sığar.

## Kodlar

32–126 arası ASCII ile aynıdır. Üstünde şunlar çizilidir:

```
133 …   145 ‘   146 ’   147 “   148 ”   149 •   150 –   151 —
167 §   171 «   176 °   183 ·   187 »   189 ½   215 ×   247 ÷
194 Â   199 Ç   206 Î   208 Ğ   214 Ö   219 Û   220 Ü   221 İ   222 Ş
226 â   231 ç   238 î   240 ğ   246 ö   251 û   252 ü   253 ı   254 ş
```

Simgeler (Kalem'de metnin içine yanlarındaki kaçışla yazılırlar):

| | | | |
|---|---|---|---|
| 1 `\A` sol ok | 9 `\I` sarmaşık yaprağı | 18 `\R` mürekkep damlası | 25 `\Y` boş kutu |
| 2 `\B` sağ ok | 11 `\K` işaret eli | 19 `\S` mürekkep balığı | 26 `\Z` hilal |
| 3 `\C` yukarı ok | 12 `\L` kalem ucu | 20 `\T` dörtlük nota | 27 `\[` sekiz köşeli yıldız |
| 4 `\D` aşağı ok | 14 `\N` geri sil | 21 `\U` sekizlik nota | 28 <code>&#92;&#124;</code> süslü çizginin sol ucu |
| 5 `\E` oynat | 15 `\O` satır başı | 22 `\V` baklava | 29 `\]` süslü çizginin ortası |
| 6 `\F` dur | 16 `\P` üst karakter | 23 `\W` halka | 30 `\^` süslü çizginin sağ ucu |
| 7 `\G` onay | 17 `\Q` küçük yaprak | 24 `\X` dolu daire | 31 `\_` üç çizgi (menü) |
| 8 `\H` çarpı | | | |

10 satır sonu, 13 satır başı olduğu için boştur.

## Kalın, eğik, büyük

Yazıların ayrı bir kalını, eğiği ya da başlık boyu yoktur; üçü de bu çizimlerden hesaplanır ve
kâğıtta yer tutmaz. Harfler buna dayanacak biçimde çizildi. `w` harfin bir satırı (en düşük bit en
soldaki nokta), `i` o satırın sırası olsun:

- **Kalın:** harf bir nokta sağa kaydırılıp kendi üstüne bir daha basılır, ilerlemesi 1 artar.
  `w |= w << 1`
- **Eğik:** üstteki satırlar basamak basamak sağa kayar, sonra harfin tamamı bir nokta sola alınır.
  `w <<= (i < 5) + (i < 9) + (i < 12)`
  Basamakların yeri bilerek seçildi: sınırlar şapkaların, çengellerin ve virgül kuyruklarının
  ortasına düşmez, hiçbiri kopmaz. Aynı kural iki yazıda da işler.
- **Büyük:** noktalar kare kare büyütülmez; Scale2x (EPX) köşegenleri yumuşatır, düz serifler
  kitap harflerindeki gibi kavisli ayaklara dönüşür. Dört kat için aynı işlem iki kez yapılır.
  Başlıklar iki, paragraf başındaki büyük harf dört kattır.

## Dizerken

- Sözcükler satır sonunda hecelerinden bölünmelidir. Aşağıda adı geçen öykünün tamamı 312 nokta
  genişliğe bölmeden dizilince sözcük araları ortalama 9, en geniş yerde 23 nokta oluyor;
  bölününce ortalama 6'ya, en çok 10'a iniyor. Kural kısadır: Türkçede her hecede tek ünlü
  vardır ve hece, ünlüden hemen önceki ünsüzle başlar (`heceYerleri`).
- Baştan sona büyük harfle yazılan başlıklara harf başına 2–3 nokta aralık yakışır.
- Süslü çizgi istenen uzunlukta dizilir: bir 28, araya dilediğin kadar 29, sonra bir 30.

## Çizerken gözetilenler

- Defter'in dikmeleri bir, ayak serifleri üç noktadır. n, m, u gibi harflerin dikmeleri dörder
  nokta arayla durur; satırın her yerde aynı grilikte görünmesi bundandır.
- Yuvarlak harflerde fazladan mürekkep sağ üstte ve sol alttadır, eğik tutulan kalemin
  bıraktığı gibi. b, d, h, k ve l'nin tepesinde kama biçimli bir serif vardır.
- Türkçe harfler sonradan eklenmiş durmasın diye ötekilerle birlikte çizildi: ı ile i, noktasından
  başka hiçbir yerde ayrılmaz; ğ'nin yayı kavislidir, düzeltme işaretiyle karışmaz; f'nin çengeli
  “şoför” yazılırken ö'nün noktasına değmeyecek kadar kısadır.
- Daktilo'da karışması kolay harfler ayrı tutuldu: `0` noktalı, `O` boş; `1` tabanlı, `l` kuyruklu,
  `I` iki ucu serifli, `ı` kısa; `{ }`, `( )` ve `[ ]` birbirinden uzak biçimlerde.

## Denemek

```
node veri/hurufat/onizle.mjs                            # denetler, ornek/ dizinini yeniler
node veri/hurufat/onizle.mjs /tmp/sayfalar              # sayfaları başka yere basar
node veri/hurufat/onizle.mjs --yaz "Merhaba dünya" a.png
```

Son satır verdiğin metni düz, eğik, kalın ve Daktilo olarak dizer. Bir çizimi değiştirip sonucu
beğendiysen `node araclar/hurufat.mjs` onu sisteme işler.

`onizle.mjs` başka betiklerden de kullanılabilir:

```js
import { hurufatOku, Sayfa } from './onizle.mjs';

const defter = hurufatOku('defter.txt');
const sayfa = new Sayfa(200, 24);
sayfa.yaz(defter, 'Merhaba dünya', 4, 4, { eğik: true });
sayfa.png('merhaba.png', 3);
```

## Kaynak

Örnek sayfadaki öykü Ömer Seyfettin'in (1884–1920) “Kaşağı”sının başıdır. Metin
[Vikikaynak](https://tr.wikisource.org/wiki/Ka%C5%9Fa%C4%9F%C4%B1)'tan alındı; kesme işaretleri,
üç noktalar ve konuşma çizgileri matbaa biçimine çevrildi, kalın ve eğik vurgular örnek olsun diye
eklendi. Yazarın ölümünün üstünden yetmiş yıldan fazla geçtiği için eser kamu malıdır.
