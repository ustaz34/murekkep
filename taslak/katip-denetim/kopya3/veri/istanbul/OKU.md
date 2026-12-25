# Hezarfen: kâğıttan bir İstanbul'un üstünde uçuş

![Kuleden atlayış, limanın üstünde dönüş, kulenin yanından geçiş](kareler/ucus.gif)

Evliya Çelebi, Hezarfen Ahmed Çelebi'nin Galata Kulesi'nin tepesinden kendini boşluğa bıraktığını,
lodosla Boğaz'ı geçip Üsküdar'da Doğancılar Meydanı'na indiğini yazar. Burada o şehir ve o uçuş
var. Ekran 360 × 512 noktadır ve gri bilmez; her kare o anda baştan çizilen bir gravürdür.

Hepsi kâğıda basılmak için yazıldı: haritası, camileri, gemileri, kanatları, uçuşun fiziği, rüzgârın
sesi 75 KB Kalem kaynağıdır, sıkışınca 23 KB kadar yer tutar. Şehrin verisi 4.091 harftir. Makine
yalnız 32 bitlik tam sayı bilir; ne kesirli sayısı vardır ne ekran kartı.

<p>
<img src="kareler/donus.png" width="32%" alt="Hezarfen'in gözünden: Galata Kulesi'nin çevresinde dönüş, arkada Süleymaniye ve Bozdoğan Kemeri">
<img src="kareler/suleymaniye.png" width="32%" alt="Haliç'ten Süleymaniye, güneş minarelerin arkasında">
<img src="kareler/kizkulesi.png" width="32%" alt="Kız Kulesi, arkada Üsküdar sırtları">
</p>

```bash
node veri/istanbul/sina.mjs            # iki yazımı karşılaştırır, oyunu tuşla, parmakla, eğerek dener
node veri/istanbul/sina.mjs --resim    # bu sayfadaki resimleri de yeniden çizer
node veri/istanbul/pilot.mjs           # benzetimli pilotlar: karşıya kim varır, kim varamaz?
```

## Nasıl uçulur

| | Parmakla | Tuşla | Aygıtı eğerek |
|---|---|---|---|
| Atla | kısa dokun | boşluk, giriş | |
| Yat ve dön | yana sürükle | sol, sağ | yana yatır |
| Burnu kaldır, yavaşla | aşağı çek | aşağı | kendine çek |
| Dal, hızlan | yukarı it | yukarı | öne eğ |
| Arkadan ya da kendi gözünden bak | kısa dokun | | |

Parmağın 64 nokta kayması ya da aygıtın 25 derece eğilmesi tam dümendir. Eğim, atlarkenki duruştan
ölçülür; ekrana dokununca bırakılır.

<p>
<img src="kareler/kule.png" width="32%" alt="Kulenin korkuluğunda, kanatları açık; karşıda Topkapı, Ayasofya, Sultanahmet">
<img src="kareler/sarayburnu.png" width="32%" alt="Suya yakın uçuş, karşıda Sarayburnu">
<img src="kareler/meydan.png" width="32%" alt="Doğancılar Meydanı'na iniş; sancaklar, el sallayan kalabalık">
</p>

**Dümdüz giden yetişemez.** Kanat 14'e 1 süzülür; en iyi hızında bile Üsküdar kıyısında, meydana
400 metre kala yere değer. Yükselmek gerekir. Martılar nerede dönüyorsa hava orada yükselir; hava
seni kaldırırken rüzgârın sesine bir ney karışır, yükseldikçe tizleşir. En yakın sıcak hava solda,
Tophane ocaklarının üstündedir: orada halka çiz, 300 arşını bulunca karşıya dön. Başlığın altındaki
üçgen Doğancılar'ı gösterir.

Aynı modeli uçuran `pilot.mjs` şu sonuçları aldı:

| Yol | Sonuç | Puan |
|---|---|---:|
| Dümdüz, en iyi süzülüş hızında (13 m/s) | Üsküdar'da karaya iner, meydana 437 m kalır | 291 |
| Dümdüz, hızlı (17 m/s) | denize düşer, 490 m kalır | 0 |
| Tophane'nin üstünden geçer ama dönmez | karaya iner, 308 m kalır | 323 |
| Tophane'de 235 metreyi bulunca döner | meydana iner, ortaya 67 m | 714 |
| Tophane'de 300 metreyi bulunca döner | meydana iner, ortaya 25 m | 886 |
| Tophane'de 280 metre, sonra Fındıklı'nın üstünden | meydana iner, ortaya 2 m | 978 |

Meydanda 1000 puandan, ortaya uzaklığın her metresi için 4, sert iniş için en çok 80 düşülür.
Başka yerde karaya inen en çok 400 alır, suya düşen hiç alamaz ama bir kayıkçı onu çıkarır. Uçuş üç
dakika kadar sürer; deniz geniş olduğundan oyunda zaman bir buçuk kat hızlı akar.

## Gerçekten uçtu mu?

Bilmiyoruz. Olayı yazan yalnız Evliya Çelebi'dir; yılını vermez, 1632 gelenektir. Ortaylı ile İnalcık
uçuşa efsane der. Gerçek ölçülerle karşıya geçmek için 41'e 1 süzülmek gerekirdi; bugünün delta
kanadı 15'e 1 süzülür. Kaynaklar [kaynakça](../../belgeler/kaynakca.md#hezarfen-ahmed-çelebi)
sayfasındadır. Oyunun ilk sayfası da bunu saklamaz: *Bunu ondan başka yazan yoktur. Olur mu, olmaz
mı, kendin dene.*

Oyun kolaylık gösterir. Düşeyi büyüttüğünden (aşağıda) atlama yeri denizden 212 metredir; gerçekte
90 metreye varmazdı. Kanat da o çağın bezinden, tüyünden beklenmeyecek kadar iyidir.

## 1632'nin şehri

Her şey metredir ve gerçek yerindedir. Sıfır noktası Galata Kulesi'nin dibi (41,02565 K, 28,97417 D),
x doğu, y kuzey, z denizden yukarıdır. Doğancılar Meydanı (3234, −749) noktasına düşer: kuleden
kuş uçuşu 3.320 m.

**O yıl ayakta olanlar** kondu:

- Büyük camiler: Ayasofya (537; dört minaresi 1576'da tamam), Fatih (1470; 1766 depreminden önceki
  hâli), Beyazıt (1506), Yavuz Selim (1522), Şehzade (1548), Üsküdar'da Mihrimah Sultan (1548),
  Süleymaniye (1557), Atik Valide (1583), Sultanahmet (1616).
- Tek kubbeliler ve küçükler: Rum Mehmed Paşa (1471), Atik Ali Paşa (1497), Beşiktaş'ta Sinan Paşa
  (1555), Cihangir (1559), Rüstem Paşa (1563), Edirnekapı Mihrimah (1565), Kadırga Sokollu (1571),
  Azapkapı Sokollu (1577), Kılıç Ali Paşa (1580), Şemsi Paşa (1581), Molla Çelebi (1584), Küçük
  Ayasofya, Zeyrek, Arap Camii, Gülfem Hatun; beş de adsız mahalle mescidi.
- Galata Kulesi ve surları (surlar 1864'te yıkıldı), Haliç ve Marmara surları, Bozdoğan Kemeri,
  Çemberlitaş, Dikilitaş, Kız Kulesi.
- Topkapı Sarayı: Adalet Kulesi, Bâbüsselam'ın iki burcu, mutfakların sıra sıra bacası, kıyıda
  Sinan Paşa (İncili) Köşkü ile Yalı Köşkü. Evliya'ya göre Sultan Murad uçuşu Sinan Paşa Köşkü'nden
  seyretti.

**O yıl olmayanlar** konmadı: Yeni Cami (1597'de başlandı, yarımdı), Bağdat (1639) ve Revan (1636)
köşkleri, Çinili (1640), Sepetçiler Kasrı'nın bugünkü hâli (1643), Yeni Valide (1710), Nuruosmaniye,
Laleli, Ayazma, Selimiye, Nusretiye, Beyazıt Kulesi, Ortaköy, Dolmabahçe Sarayı.

**Kuleler temsilîdir.** Galata Kulesi'nin tepesi yangınlardan sonra birkaç kez değişti, bugünkü külahı
1960'ların işidir. Kız Kulesi 1721'de yandı, taştan olanı 1763'ündür. Adalet Kulesi'nin bugünkü ince
uzun üst katı da 19. yüzyıldandır; burada alçaktır. O yılki biçimlerini kesin bilmiyoruz.

**Kıyı 1632'nin kıyısıdır.** Bugünkü çizgi, uydu verisinde deniz diye düzleştirilmiş yerlerden
okundu; sonra 20. yüzyılın dolguları elle geri alındı, 193 köşeli bir çizgi çıktı. Dayanaklar
[uret/kiyi.py](uret/kiyi.py) dosyasında tek tek yazılıdır. Kısacası: Marmara ve Haliç surlarının dibi
denizdi, çizgi sur kulelerinin 25-40 metre önünden geçirildi; Kılıç Ali Paşa denize doldurulan yere
yapılmıştı; Molla Çelebi, Şemsi Paşa ve Üsküdar Mihrimah kıyıdaydı; Harem, Haydarpaşa ve Kadıköy'ün
rıhtımları, dalgakıranları sonradandır. Dolmabahçe koyu 1614'te doldurulmuştu, kara sayıldı.

**Tepeler** gerçeğe yakındır (metre, oyunda büyütülmeden önce):

| Yer | Haritada | Bilinen | Yer | Haritada | Bilinen |
|---|---:|---:|---|---:|---:|
| Galata Kulesi'nin dibi | 39 | 35 | Fatih | 60 | 62 |
| Süleymaniye | 51 | 50 | Edirnekapı | 68 | 76 |
| Ayasofya | 37 | 37 | Taksim | 75 | 80 |
| Sultanahmet | 30 | 33 | Büyük Çamlıca | 242 | 268 |
| Topkapı | 42 | 43 | Küçük Çamlıca | 196 | 229 |

Evlerin, ağaçların, kayıkların tek tek yeri uydurmadır. Semtlerin sıklığı göz kararı verildi (Galata
sıkışık, Topkapı'nın bahçesi ve Karacaahmet servilik); gerisi bir karma işlevinden çıkar ve hep aynıdır.
Sıcak hava kaynakları da oyun içindir, ama ateşi ve taşı çok olan yerlere kondu: Tophane dökümhanesi,
saray mutfakları, Tahtakale, Fındıklı, Üsküdar çarşısı.

**Büyütülür:** anıtlar 3,2, evler 1,7, tepelerin yüksekliği 1,8 kat. Eski şehir gravürlerinde de minareler
çoğu zaman olduğundan uzundur. Büyütülmeseydi Süleymaniye'nin kubbesi Galata'dan 16 nokta görünürdü.

## Gravür gibi

<p>
<img src="kareler/halic.png" width="32%" alt="Haliç'te bir kalyon, arkada Beyazıt ve Süleymaniye">
<img src="kareler/uskudar.png" width="32%" alt="Üsküdar evlerinin üstünden Mihrimah Sultan Camii">
<img src="kareler/kemer.png" width="32%" alt="Süleymaniye'nin minareleri, güneş, Bozdoğan Kemeri">
</p>

- **Ton yok, çizgi var.** Koyuluk, koşut çizgilerin sıklığıdır: 16 yön, 8 ton. Tarama yüzeye göre
  döner; damın eğimi, kubbenin yuvarlağı, duvarın gölgesi çizgilerin yönünden okunur.
- **Güneş güneybatıdadır**, 235 derecede; gölgeli yanlar ona göre taranır, önündeki sular ışıldar.
- **Uzak, silik çizilir.** Önce taraması, sonra çizgisi eksilir; dağlardan noktalı bir çizgi kalır.
  Yakındakinin çevresinde bir nokta kâğıt bırakılır, arkadakinden ayrılsın diye.
- **Gök** ufka koşut çizgilerdir, tepeye doğru sıklaşır. **Deniz** on iki kat halinde kayan kısa
  çizgilerdir; ufka yaklaştıkça birbirine girip koyulaşır.
- **Ufukta** Uludağ, Yalova sırtları ve Adalar gerçek yönlerindedir.

## Motor

Kare arkadan öne çizilir; derinlik belleği yoktur. Harita 46 × 39 düğümlü, ortası sık bir ağdır
(düğümlerin arası Galata çevresinde 250 m, kenarda 4,5 km). Ağın hücreleri uzaktan yakına gezilir; her
birinin önce toprağı, sonra üstündeki yapılar ile evler çizilir. Birkaç hücreye yayılan yapı, bakana en
yakın hücresiyle birlikte çizilir.

1. `gök`: çizgiler, güneş, ufkun ardındaki dağlar, kayan bulutlar.
2. `su`: dalgacık çizgileri. Kıyı, düğümler arasındaki kesişimden bulunup üstüne çizilir.
3. `toprak`, `yapı`, `küçük`: tepelerin taraması, camiler, surlar, evler, serviler, gemiler, duman.
4. `martılar`, `uçanı_çiz`: tüy tüy kanat, gövde, sarık.

Uzaktaki evler, serviler ve bulutlar açılışta bir kez çizilip 32 × 32 noktalık 878 *mühre* kazınır,
sonra basılır. Bütün çokgenler tek işten geçer (`oy`): iki kenarı satır satır izler, taramayı 32 noktayı
birden yazarak doldurur.

### Kaç komut?

Hedef kare başına 1,5 milyon komuttu. **Tutmadı:** yalnız açık denizin üstünde o kadardır. Gerçek
makinede sayılan, uçuş boyunca (Tophane yolu, 1.890 kare): ortanca 1,9, onda dokuzu 2,9'un altında,
en çok 4,4 milyon.

| Kare | Milyon komut | Kare | Milyon komut |
|---|---:|---|---:|
| Haliç, Topkapı önü | 1,72 | Denizden geriye, Galata | 2,60 |
| Kız Kulesi | 1,76 | Kuleden bakış | 2,60 |
| Süleymaniye | 2,10 | Bozdoğan Kemeri | 2,75 |
| Üsküdar'a varış | 2,53 | Kulenin yanında dönüş | 4,14 |

Okuyucunun WebAssembly makinesi bir sunucu çekirdeğinde saniyede 320 milyon komut yürüttü; kare 6-10
milisaniye tutar. Dünyanın kurulması 77 milyon komuttur, okur ilk sayfayı okurken biter. Oyun
açıkken 0,65 MB bellek kullanır, çıkınca geri verir. Telefonda denenmedi.

### İki kez yazıldı

Motor önce JavaScript'te denendi (`motor.mjs`, `ucus.mjs`), sonra kâğıda basılan Kalem kaynağı yazıldı.
İkisi de aynı tam sayılarla çalıştığından aynı resmi çizmek zorundadır. `sina.mjs` 18 karenin nokta
nokta, rastgele dümenle yapılan 6 uçuşun sayı sayı aynı olduğuna bakar. Birini değiştirirsen ötekini
de değiştir.

## Uçuşun kuralları

Uçuş, en çok 1/32 saniyelik adımlarla ilerler. Dümen yalnız burnun açısını ve yatışı buyurur; gerisi
kuvvetlerden çıkar:

- Hücum açısı, burun ile uçuş yolunun arasıdır. Taşıma onunla, kuvvetler hızın karesiyle büyür;
  13 m/s'de kanat kendi ağırlığını taşır.
- Sürükleme katsayısı 0,034 + 0,0375 T²'dir (T taşıma katsayısı); en iyi süzülüş 14'e 1.
- T 1,34'ü geçince hava kanattan kopar: taşıma azalır, burun düşer. Kurtulmak için hız kazanmalı.
- Yatınca taşımanın bir bölümü yana gider; dönmek bu yüzden yükseklik yer. En çok 44 derece yatılır.
- Lodos güneybatıdan 5,9 m/s eser. Yol doğuyadır: hızının ancak yarısı ileri iter, kalanı kuzeye sürükler.
- Lodosa bakan yamaçta hava yükselir, arkasında çöker; yerden 200 metre yukarıda etkisi kalmaz. Sıcak hava
  ortasında saniyede 2,5-3,75 metre kaldırır, 300 metreden sonra zayıflar. Denizin üstünde hava hafifçe çöker.

Kuleden düşerken hızlanmak, dalıştan çıkarken yükselmek, burnu fazla kaldırınca düşmek ayrıca
yazılmadı; hepsi bu denklemlerin sonucudur.

## Veri

Şehir `istanbul.kalem`'in başındaki metinlerde durur. Her harf 91 tabanında bir rakamdır: `#` 0, `$` 1,
… `~` 90; ters bölü atlanır. Yer iki rakamdır: `(d1 × 91 + d2 − 4140) × 2` metre.

| Ad | Harf | Her kaydı |
|---|---:|---|
| `Harita` | 1794 | kuzeyden güneye 39 satır, 46 sütun; `Alfabe`'deki yeri 0 açık deniz, 1-7 karaya uzaklık, 8 ve sonrası yükseklik (96 metreye kadar 4'er, sonra 16'şar metre) |
| `Sütunlar`, `Dizekler` | 83 | ağın aralıkları, 50 metre biriminde |
| `Yapı_verisi` | 378 | tür (C cami, K kule, G gemi ya da kemer, D meydan), biçim, x, y, yön |
| `Cami_verisi` | 132 | kubbe yarıçapı, yükseklik, yarı boylar, yarım kubbeler, avlu, minareler, şerefeler |
| `Kule_verisi` | 186 | döndürülecek çizgi: yarıçap, yükseklik, ton ve pencereler |
| `Sur_verisi` | 188 | surların köşeleri |
| `Semt_verisi` | 140 | yer, yarıçap, ev ve ağaç sıklığı |
| `Sıcak_verisi` | 30 | yer, yarıçap, güç (1/4 m/s) |
| `Ufuk_verisi` | 56 | yön, yükseklik (nokta) |
| `Şekiller` | 1060 | gemi, servi, insan, sancak, Hezarfen'in gövdesi… çokgenler ve kırık çizgiler |

Harita kaynakta kabartma gibi okunur: harfler açıktan koyuya dizilidir, gözünü kısınca Haliç'i, Boğaz'ı,
Çamlıca'yı görürsün.

Veriyi yeniden üretmek için SRTM'nin dört karosu, Python, numpy, scipy ve pillow gerekir:

```bash
cd veri/istanbul/uret && python3 uret.py <N40E028, N40E029, N41E028, N41E029 .hgt dizini>
```

Bu, `dunya.mjs`'i yazar. `istanbul.kalem`'deki metinler onun aynısıdır; elle taşınır.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `istanbul.kalem` | şehir ve çizim motoru; kâğıda basılan budur |
| `hezarfen.kalem` | kanatlar, uçuş, oyun; onun ardından derlenir |
| `motor.mjs`, `ucus.mjs`, `dunya.mjs` | aynılarının JavaScript'teki ön örneği |
| `sina.mjs` | karşılaştırma, oyunun sınaması, resimler |
| `pilot.mjs` | uçuşun dengesini tutan benzetimli pilotlar |
| `uret/` | haritayı ve şekilleri üreten Python betikleri |
| `kareler/` | bu sayfadaki resimler ve birkaç kare daha |

## Eksikler

- Kare başına komut hedefin üstündedir; yavaş bir telefonda kalabalık yerlerde takılabilir.
- Yapılara çarpılmaz: kulenin, kubbenin içinden geçersin. Yalnız yer ve su durdurur.
- Boyama arkadan öne olduğundan, iki büyük yapı iç içe görünürse yakındaki yanlış yerde kesilebilir.
- Haliç'in en ucu, haritanın seyrek yerinde, birkaç göle bölünür. Uçuş yolunda değildir.
- Cami ölçüleri yaklaşıktır, süsleri yoktur; iki yanlarındaki revaklar, medreseler, imaretler çizilmedi.
- Ses ölçülerek yapıldı, henüz kimse dinlemedi. Eğerek uçma benzetimle denendi, gerçek aygıtta değil.

## Kaynaklar ve haklar

Kod, şekiller ve kıyı çizgisi bu depo için yapıldı; hazır model, harita ya da resim kopyalanmadı.

- **Yükseklik:** NASA SRTMGL1, 1 yay saniyesi, kamu malı. Karolar
  [ESA STEP](https://step.esa.int/auxdata/dem/SRTMGL1/) sunucusundan alındı. Çatıları da gördüğünden
  kentte alçak değerler esas alındı, yumuşatıldı.
- **Yerler ve yapım yılları:** [Wikidata](https://www.wikidata.org/), CC0; Doğancılar Meydanı
  [Q135429692](https://www.wikidata.org/wiki/Q135429692). OpenStreetMap kullanılmadı.
- **Yapı ölçüleri, bilinen yükseklikler:** genel bilgi; tek tek belgeye dayanmaz.
- **Arşın** 75,8 cm alındı; bu 19. yüzyılın mimar arşınıdır, öncekiler birkaç santim oynar.
- **Karma işlevi:** [hash-prospector](https://github.com/skeeto/hash-prospector)'daki `prospector32`,
  kamu malı (Unlicense).
