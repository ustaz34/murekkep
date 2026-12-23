# Fotoğraf benzeticisi

Mürekkep'in kâğıdını okuyacak yazılım gerçek dünyayla karşılaşacak: kötü bir yazıcı, kahve lekesi,
katlanmış kâğıt, titreyen el, sarı ampul. Bu dizin o dünyayı kurar. Bir baskı dosyasını alır, kâğıda
basar, kâğıdı büker, kirletir, masaya koyar, aydınlatır ve telefonla fotoğrafını çeker. Çıkan
fotoğrafın yanında gerçek yerler de yazılıdır; okuyucu yanıldığında nerede yanıldığı ölçülebilir.

Okuyucudan bağımsızdır: yalnızca [belgeler/yaprak.md](../../belgeler/yaprak.md)'deki biçimi bilir.

## Kurulum

Python 3.11 ve üstü:

    python3 -m venv ortam
    ortam/bin/pip install -r testler/foto/gerekler.txt

## Kullanım

    # bir fotoğraf
    benzet.py baski.json foto.jpg --on-ayar olagan --tohum 7 --hasar kahve,yirtik

    # yüz fotoğraf + gerçek yerler (fotolar/dokum.json)
    benzet.py baski.json fotolar/ --toplu 100 --on-ayar olagan,zor,ekran --tohum 1 --is 2

    # aynısı, bütün fotoğraflar tek resimde yan yana
    benzet.py baski.json fotolar/ --toplu 24 --on-ayar zor --levha zor.jpg

    # ekrandan çekim, telefonla video karesi, tek bir ayarı değiştirme
    benzet.py baski.json e.jpg --on-ayar ekran --ayar ekran=monitor_1440 --ayar olcek=3
    benzet.py baski.json v.png --telefon 1080p
    benzet.py baski.json s.jpg --ayar isik.yukseklik=18 --ayar kagit=krem --ayar zemin=keten

    benzet.py --liste                         # bütün ön ayarlar, hasarlar, telefonlar ve ayarlar
    node testler/foto/bas.mjs yapim/baski     # asıl kâğıdı makineye bastırır: on.json, arka.json
    ornek_sayfa.py ornek.json --tohum 1       # deneme için, asıl kâğıtla aynı ölçüde geçerli bir A4 sayfa
    ornek_sayfa.py tek.json --tek --m 6 --n 8 --onarim 48     # ekranda gösterilen boyda tek yaprak
    sinama.py                                 # sınamalar
    dogrula.py                                # benzeticinin kendisini ölçer

Aynı girdi, tohum ve ayarlar aynı fotoğrafı verir. Çıktının uzantısı `.jpg`, `.png`, `.ppm` ya da
`.pgm` olabilir; hepsi JPEG sıkıştırmasından geçmiş görüntüdür. Bağımlılıksız bir okuyucu için
`.pgm` en kolayıdır.

### Girdi

    {"en": 21000, "boy": 29700, "damlalar": [[x, y, çap], ...]}

Ölçüler 1/100 mm; `(x, y)` damlanın ortası, sıfır noktası sol üst köşe, y aşağı. Eksi çap kâğıt
rengindedir ve kendinden öncekileri örter. Yapraklar gözlerinden bulunur. İkili biçim (`.baski`),
küçük uçlu: `"MBSK"`, `u32` en, boy, damla sayısı, sonra damla başına üç `i16`.

### Ön ayarlar

| ad | ne beklenir |
|---|---|
| `kolay` | düz kâğıt, dik bakış, iyi ışık |
| `olagan` | özenen birinin masada çektiği fotoğraf: hafif kıvrım, gölge, 4–18° eğim |
| `zor` | 14–30° eğim, sert ışık, kıvrılmış kâğıt, bir hasar |
| `acimasiz` | 22–38° eğim, karanlık, titrek, buruşuk, birkaç hasar; çoğu yaprak kuramsal olarak da okunmaz |
| `ekran` | bir monitörde ya da telefonda gösterilen tek yaprak (ekrana sığdığı kadar, 2–8 kat) |

Hasarlar: `kahve`, `kalem`, `fosfor`, `kat`, `yirtik` (köşe), `ceyrek`, `toz`, `burusuk`, `parmak`.
Güç iki noktayla verilir: `kahve:1.8`.

### Vitrin

Tanıtım için kurulmuş dört sahne. Baskı, kâğıt, mercek ve algılayıcı modelleri aynıdır; masaya eşya,
pencereden giren güneş ve bir dalın gölgesi eklenir. Çıkan görüntü fotoğraf değildir, benzetim olduğu
belirtilerek kullanılmalıdır.

Depodaki ilk sayfanın resmi (`belgeler/resim/kagit.jpg`), kâğıt değiştikçe şöyle yenilenir:

    npm run yap
    node testler/foto/bas.mjs yapim/baski
    ortam/bin/python testler/foto/benzet.py yapim/baski/on.json belgeler/resim/kagit.jpg --vitrin kahve

| ad | sahne |
|---|---|
| `kahve` | ceviz masa, kupa, kâğıtta kupanın halkası, dolma kalem |
| `masa` | aynısı; sağ altta, kâğıttan açılmış bilgisayarı çalıştıran telefon |
| `yirtik` | meşe masa, sağ üst çeyreği yırtılmış kâğıt, kopan parça yanında |
| `telefon` | keten örtü, kâğıdın yanında ondan açılmış bilgisayarı gösteren telefon |

Aynı tohum aynı sahneyi verir (`--tohum 1` olağandır; masanın damarı, leke ve gölgeler tohumdan
çıkar). `--vitrin-en` genişliği (2016; oran 4:3), `--kalite` JPEG kalitesini (90) verir. Görüntü iki
kat büyük çekilip küçültülür; boş bir makinede bir iki dakika sürer. Genişlik 650'nin altındaysa kaba
ama hızlı bir taslak çizilir (masanın damarı asıl görüntüdekinden başka çıkar).

`masa` ve `telefon` sahnelerinde telefonun ekranı `--telefon-ekrani ekran.png` ile verilir;
verilmezse boş bir kâğıt gibi görünür. Resim makinenin kendi ekranı olabilir:

    node araclar/dene.mjs "bekle 150; çek yapim/baski/ekran.png 3"
    ... benzet.py yapim/baski/on.json masa.jpg --vitrin masa --telefon-ekrani yapim/baski/ekran.png

Bu durumda okuyucu sayfasındaki gibi kâğıt renginde gösterilir. Boyu eninin 1,7 katından uzun bir
resim ise telefonda çekilmiş bütün ekran sayılır ve boydan boya konur; 390 × 780 noktalık bir
pencerede üç kat yoğunlukla çekilen okuyucu sayfası tam oturur.

### Döküm

`--toplu` bir `dokum.json`, `--bilgi dosya.json` tek bir kayıt yazar. Yerler fotoğrafın piksel
eksenlerindedir: sol üst pikselin sol üst köşesi (0, 0), ortası (0,5; 0,5).

    {"dosya": "zor_0007.jpg", "on_ayar": "zor", "tohum": 7, "en": 3024, "boy": 4032,
     "kagit_koseleri": [[x, y], ...],
     "yapraklar": [{"no": 0, "m": 15, "n": 21,
                    "koseler": [[x, y] × 4],        sol üst, sağ üst, sağ alt, sol alt
                    "gozler": [[x, y] × 4], "goz_gorunur": [true, ...],
                    "pullar": (n+1) × (m+1) × [x, y],   köşelerde [null, null]
                    "pul_gorunur": 348, "gorunen": 1.0, "goze_px": [2.4, 2.7]}, ...],
     "kahin": [{"no": 0, "ham": {...}, "denk": {...},
                "tam": {"bit_hatasi": 0.0004, "en_kotu_obek": 3, "kunye_hatasi": 0, "okunur": true}}, ...],
     "ayar": {...}}

**Kâhin**, bütün geometriyi bilen bir okuyucudur: her gözenin gerçek yerindeki parlaklığa bakar.
`ham` yalnızca yerel eşikle okur. `denk` 5 × 5 gözelik doğrusal bir denkleştirici kullanır. `tam`,
gözenin yarım göze aralıklı çevresini, bunların ikili çarpımlarını ve komşu gözelere verilen ilk
kararları birlikte değerlendirir; fotoğrafta kalan bilginin sınırına yakındır. Süzgeçlerin ağırlıkları
gerçek bitlerden bulunur, bu yüzden kâhin bir okuyucu değil ölçüttür. Her biri, öbeklerdeki bayt
hatasını onarım sınırıyla karşılaştırır (`okunur`). `tam`ın da okuyamadığı yaprağı okuyamamak ayıp
değildir; o okuyup okuyucu okuyamıyorsa kusur okuyucudadır.

## Nasıl çalışır

1. **Yazıcı** (`yazici.py`). Damlalar yazıcının 600 ya da 1200 dpi ızgarasına oturtulur. Lazer
   beneği (Gauss, σ ≈ 20 µm) ızgarayı bulanıklaştırır, sonuç kenara işaretli uzaklığa çevrilir,
   toner yayılması ve kenar pürüzü mikron olarak eklenir. Bant, boşalan kartuş, sıçrantı,
   püskürtmelide mürekkebin lif boyunca sızması ayrı ayrı ayarlanır. Işık kâğıda mürekkebin içinden
   girip saçılarak çıktığı için damlalar optik olarak da büyür (nokta kazancı).
2. **Kâğıt** (`kagit.py`, `hasar.py`). Bulutlanma, lif, arka yüzden sızan yazı; kahvede kenara
   taşınan boyar madde, yırtıkta soyulan yüz, katta dökülen toner.
3. **Yüzey** (`yuzey.py`). Kâğıt uzamaz: genel bir silindir (bükülme + dalga), köşe kıvrımları, katlar
   ve buruşma kırıkları, yay uzunluğu korunarak birleştirilir.
4. **Işık** (`isik.py`). Alan kaynaktan örneklenen ışık, dolgu, kâğıdın masaya ve kendi üstüne
   düşen gölgesi, telefonun ve elin gölgesi, GGX parlama (toner kâğıttan parlaktır).
5. **Kamera** (`kamera.py`). Gerçek odak uzaklığı, açıklık ve piksel boyuyla tam perspektif, mercek
   bozulması, sahnenin her noktasında uzaklığa göre netsizlik, köşe yumuşaması, el titremesi.
6. **Algılayıcı ve işlemci** (`algilayici.py`). RGGB mozaik, foton ve okuma gürültüsü, 12 bit,
   mozaik giderme, beyaz ayarı, renk matrisi, gürültü giderme, yerel ton, keskinleştirme, 4:2:0 JPEG.
7. **Ekran** (`ekran.py`). Alt pikseller (RGB şerit ya da OLED elmas düzeni) tek tek çizilir; moiré
   örneklemeden kendiliğinden çıkar.

Mürekkep her pikselde 2 × 2 örnekle, alanına göre önceden süzülerek okunur; yavaş değişen her şey
seyrek hesaplanıp ara değerle açılır.

## Ne kadar gerçek?

`dogrula.py`, bir ölçüm hedefini aynı zincirden geçirip çıkan JPEG'i ölçer.

**Keskinlik** (4:1 karşıtlıkta eğik kenar, kusursuz netlik):

| telefon | orta, MTF50 | köşe, MTF50 | kenar taşması | %10–90 yükselme |
|---|---|---|---|---|
| `8mp` | 0,307 çevrim/piksel (1501 LW/PH) | 0,235 | %3,7 | 1,5 piksel |
| `12mp` | 0,307 (1859) | 0,247 | %3,9 | 1,5 |
| `12mp_buyuk` | 0,331 (2001) | 0,273 | %4,7 | 1,4 |
| `24mp` | 0,245 (2102) | 0,194 | %2,3 | 2,0 |
| *yayımlanmış* | *0,187–0,369 (944–1764)* | | *%3–15, kimi kamerada %23* | |

LW/PH olarak ortadaki değerler yayımlanmış aralığın üst ucunun biraz üstünde, köşedekiler içindedir.
Gerçek çekimde netsizlik ve titreme bunun üstüne biner.

**Gürültü** (tek kare, %18 gri; soldaki sayı ham işaretin gürültüye oranı, sağdaki JPEG'deki sapma):

| | ISO 50 | ISO 200 | ISO 800 | ISO 3200 |
|---|---|---|---|---|
| `12mp` | 30 dB, 1,4/255 | 24 dB, 2,8 | 18 dB, 7,0 | 11 dB, 19 |
| `12mp_buyuk` | 36 dB, 0,8 | 31 dB, 1,3 | 25 dB, 2,4 | 19 dB, 5,9 |

Ham değerler yayımlanmış kuyu ve okuma gürültüsünden hesaplanır; işlenmiş JPEG gürültüsü için
yayımlanmış bir ölçüm bulamadık, gürültü gidermenin gücü varsayımdır.

**Kendi tutarlılığı.** 2784 pulun fotoğraftaki ağırlık merkezi, dökümde yazan yerden ortalama
0,001 piksel, kök ortalama kareyle 0,06 piksel uzaktadır. Piksel başına 2 × 2 yerine 4 × 4 örnek
alınınca algılayıcıya düşen ışık kâğıt beyazının %0,13'ü kadar değişir.

Kaynaklar ve varsayımlar:

- Keskinlik: I. Jurič ve ark., "Influence of test chart contrast on quantification of photo
  sharpness", GRID 2022, doi:10.24867/GRID-2022-p29 (4:1 karşıtlıkta iPhone 11 Pro Max 1130–1764,
  ortalama 1500 LW/PH; öteki telefonlar 944–1451). Imatest, "Slanted-edge versus Siemens star,
  part 2" (Galaxy S4 JPEG: MTF50 0,264–0,369 çevrim/piksel; kenar taşması %3–15, öteki
  kameralarda %23'e kadar).
- Gürültü: 0,8 µm piksel için 5000 e⁻ doyma ve 1,2 e⁻ okuma gürültüsü (Hasegawa ve ark.,
  International Image Sensor Workshop 2019, R02). Birleştirilmiş 1,4–2,4 µm çıktı pikselleri için
  9000–28000 e⁻ ve 1,6–2,6 e⁻ aldık. Köşe kararması: O. Burggraaff ve ark., Optics Express 27(14),
  2019 (düz alan düzeltmesi iPhone SE'de 2,42, Galaxy S8'de 1,43 kata kadar).
- Kâğıtta ışığın yayılması: kâğıt türüne göre yayımlanmış genişlikler 100–250 µm; dar (σ 40 µm) ve
  geniş (σ 115 µm, ağırlığı 0,45) iki Gauss'un toplamını kullandık.
- Varsayım: el titremesinin boyu, telefonların gürültü giderme gücü ve ışık koşullarının dağılımı
  ölçülmüş bir dağılıma değil, deneyime dayanır.

Bilinen eksikler: telefonların bölgesel kare birleştirme hataları (hayalet, lekeli yama), öğrenilmiş
süzgeçlerin ayrıntı uydurması, yuvarlanan perde kayması, merceğin renk saçaklanması ve saçılmanın
parlak noktalardan yaptığı hale yoktur. Ekranda ters gama ve alt piksel komşuluk ışıması yaklaşıktır.
