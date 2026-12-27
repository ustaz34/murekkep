<p align="right"><a href="README.en.md">English</a></p>

# Mürekkep

**Bu kâğıt bir bilgisayardır.** Fotoğrafını çek, açılsın.

<img src="belgeler/resim/kagit.jpg" alt="Masada duran bir A4 kâğıt. Üstünde 'Bu kâğıt bir bilgisayardır.' yazıyor; altında yüz binlerce noktadan oluşan bir mürekkep balığı gravürü var. Yanındaki telefonda aynı gravür açılmış. Resim benzetimdir.">

Resimdeki tek A4 kâğıtta bir bilgisayarın tamamı duruyor: makinesi, programlama dili, derleyicisi,
işletim sistemi, yazı tipleri, sazı, uçuş oyunu, düşünen meddahı, kılavuzu ve hepsinin kaynak kodu. Telefonla
fotoğrafını çekince noktalar belleğe dönüşüyor, bellek uyanıyor, kendi kaynağını derliyor ve
karşına bir defter açılıyor.

Kâğıtta bir internet adresi değil, bilgisayarın kendisi var. Köşedeki karekod yalnızca fotoğraf
çekecek sayfayı açmak için; o sayfa bir kez açıldıktan sonra internet de gerekmiyor.

- **Kendini basar.** İçindeki matbaa, bilgisayarı kendi kaynağından baştan derleyip yeniden kâğıda
  döker. Çıkan kâğıt elindekinin nokta nokta aynısıdır. Bir şey değiştirdiysen çıkan, senin
  sürümündür.
- **Yırtılsa da açılır.** Dört parçadan biri, hangisi olursa olsun, kaybolabilir.
- **Arka yüzü yeter.** Elinde yalnız bu kâğıt kalsa, arkasındaki tarifle bu bilgisayarı sıfırdan
  kurarsın. Bütün makine 32 komuttur.

**[Hemen dene](https://ustaz34.github.io/murekkep/)** · **[Kâğıdı indir ve bas](baski/murekkep.pdf)**

> Bu kâğıt şimdiye dek yalnız benzetilmiş fotoğraflardan açıldı; yukarıdaki resim de öyle. İlk gerçek
> fotoğrafı çeken sen olabilirsin. [Ne sınandı, ne sınanmadı?](#ne-sınandı-ne-sınanmadı)

<img src="belgeler/resim/murekkep.gif" width="360" alt="Kâğıda bir mürekkep damlası düşer, gravür belirir, sayfa çevrilir, içindekiler açılır.">

## Dene

1. [`baski/murekkep.pdf`](baski/murekkep.pdf) dosyasını A4 kâğıda **gerçek boyutunda** bas (yazıcı
   penceresinde “%100”; “sayfaya sığdır” değil). Yapabiliyorsan arkalı önlü. Elinde yalnız US Letter
   kâğıt varsa o zaman “sayfaya sığdır” de.
2. Telefonunla karekodu okut, **Kâğıdı oku**'ya dokun, kâğıda tut. Dört parça dolunca açılır.
3. Yazıcın yoksa aynı PDF'i büyük bir ekranda aç, oradan oku. Ya da sayfadaki **Kâğıtsız dene**'ye
   dokun; aynı bilgisayar açılır.

## İçinde ne var

Ekran bir kâğıttır: pencere yok, simge yok. Bir kapağı, içindekiler sayfası, bölümleri, dipnotları
var; sayfadan sayfaya yaprak çevirerek geçilir. Renk yok; mürekkep ya var ya yok.

| | | |
|---|---|---|
| ![](belgeler/resim/katip.png) **Kâtip**<br>Düzenleyici. Kendi programını da yazarsın, çalışan sistemin kendisini de değiştirirsin. | ![](belgeler/resim/hattat.png) **Hattat**<br>Kamış kalem, fırça, simetri; yazdığını çizgi çizgi yazan bir el. | ![](belgeler/resim/sazende.png) **Sazende**<br>Makam bilen bir saz. Taksim eder, istersen sen çalarsın. |
| ![](belgeler/resim/hezarfen.png) **Hezarfen**<br>Evliya Çelebi'nin anlattığı uçuş: Galata Kulesi'nden Üsküdar'a, kanatla. | ![](belgeler/resim/mangala.png) **Mangala**<br>Kırk sekiz taş, üç rakip: çırak, kalfa, usta. | ![](belgeler/resim/meddah.png) **Meddah**<br>Aklı kâğıdın arkasında. Çevirip göster: söyleşir, nedenini söyler, masal kurar, şiir söyler. [Dil modeli yok, hazır cümle yok.](veri/meddah/BENIOKU.md) |
| ![](belgeler/resim/matbaa.png) **Matbaa**<br>Bu bilgisayarı ya da senin bir dosyanı kâğıda basar. | ![](belgeler/resim/ornekler.png) **Örnekler**<br>9 kısa program. | ![](belgeler/resim/kilavuz.png) **Kılavuz**<br>Kalem dilini baştan öğreten küçük kitap. |

## Bir kâğıda nasıl sığdı

Kâğıtta derlenmiş program neredeyse yoktur. 496 baytlık bir tohum, onun açtığı küçük bir model,
kendini derleyen bir derleyici ve gerisi, açıklamalarına kadar, **kaynak kod**. Bilgisayar her açılışta
6.588 satırın hepsini baştan derler.

| | bayt |
|---|---:|
| Sistemin bütün kaynağı, açıklamalarıyla | 293.829 |
| aynısı, bu iş için yazılmış sıkıştırıcıdan geçince | 64.827 |
| derleyicinin makine kodu ile sözcükleri, sıkışmış | 3.410 |
| kaynağı açan model, sıkışmış | 1.171 |
| hepsini başlatan tohum, olduğu gibi | 496 |
| **kâğıttaki toplam** | **69.904** |
| kâğıdın alabildiği | 70.446 |

Uyanış şöyle olur:

1. Okuyucu fotoğrafta köşe işaretlerini bulur, kâğıdın kıvrımını ölçer, her noktaya “mürekkep mi,
   kâğıt mı” diye sorar. Noktanın büyüklüğü veri taşımaz; gravür ondan doğar.
2. Reed–Solomon onarımı lekeleri siler, dördüncü yaprak yitik bir yaprağın yerini doldurur.
3. Baytlar makinenin belleğine konur. Önce tohum uyanır, modeli açar; ekranda kaynağın belleğe aktığını
   görürsün.
4. Derleyici bütün sistemi derler ve ona geçer. Kapağa bir damla düşer.

<a href="https://ustaz34.github.io/murekkep/rontgen.html"><img src="belgeler/resim/rontgen.png" alt="Röntgen sayfası: solda kâğıt ve üstünde bir büyüteç, iki yanında dosyaların adları; sağda büyütecin altındaki noktaların taşıdığı kaynak satırları."></a>

Merak ettiğin noktaya kendin bak: [Röntgen](https://ustaz34.github.io/murekkep/rontgen.html), kâğıdın dokunduğun noktasının hangi
satırın hangi harflerini taşıdığını gösterir. Yolun tamamı, resimleriyle:
[Kâğıttan ekrana](belgeler/uyanis.md).

Ayrıntılar: [makine](belgeler/makine.md) · [Kalem dili](belgeler/kalem.md) ·
[yaprak biçimi](belgeler/yaprak.md) · [Defter](belgeler/defter.md)

## Kendini basan bilgisayar

Matbaa'da “Bu bilgisayarı bas”a dokununca bilgisayar elindeki kâğıda bakmaz: derleyicisini kendine
derletir, kaynaklarını yeniden sıkıştırır, onarım baytlarını hesaplar, gravürü baştan çizer.
[Kuşak sınaması](testler/kusak.test.mjs) bunu her değişiklikte denetler: açılan makineye kâğıdını
bastırır, o kâğıdın fotoğrafını çeker, fotoğraftan yeni bir makine açar. İkinci kuşak birincinin bayt
bayt aynısı çıkmazsa sınama kırılır.

Bir de şunu dene: Kâtip'te `içindekiler` dosyasını aç, bir sözü değiştir, sistemi yeniden kur, sonra
bas. Çıkan kâğıttan açılan bilgisayar senin sözünü taşır.

## Duvardaki kâğıt eskimez

Basıp çerçevelediğin kâğıt değişmez; köşesinde hangi baskı olduğu yazar. Sonradan gelen yenilik eski
kitaplardaki gibi bir **zeyil**, yani ektir: yalnız değişen dosyaları taşıyan küçük bir yaprak. Önce kâğıdı
okutursun, sonra Matbaa'da “Bir yaprak oku” deyip zeyili gösterirsin. Bilgisayar değişen dosyaları alır, kendini
yeniden derler ve o telefonda hep yeni hâliyle açılır. Ne sunucu ister ne internet: kâğıdı kâğıt günceller.

- Zeyil kâğıdın üstüne yazmaz. Kâtip'te “zeyil” dosyasını silersen kâğıttaki ilk hâl geri gelir.
- Her zeyil tek bir baskınındır; başka kâğıda uymaz. Hep o baskıdan bu yana değişen her şeyi taşır,
  bu yüzden yalnız sonuncusu gerekir.
- Kendi değişikliklerini de Matbaa'dan zeyil olarak basıp aynı kâğıdı olan birine verebilirsin.
- Site eski bir baskı okuyunca sorar: kâğıttaki mi açılsın, yenisi mi?

[Zeyil sınaması](testler/zeyil.test.mjs) bunu baştan sona yapar: zeyili bir makineye bastırır, fotoğrafını kâğıttan
açılmış başka bir makineye okutur; onun bastığı kâğıt yeni sürümle bayt bayt aynı olmalıdır.

## Kalem

Dilin adı Kalem; anahtar sözcükleri Türkçedir. Derleyicisi yine Kalem'le yazılmıştır ve kâğıttadır.

```
# Çınar: her dal ikiye ayrılır.
iş dal(x, y, yön, boy)
    eğer boy < 4: dön
    u = x + boy *. sin(yön)
    v = y - boy *. kos(yön)
    çizgi(x, y, u, v)
    dal(u, v, yön - 300, boy * 3 / 4)
    dal(u, v, yön + 250, boy * 4 / 5)

dal(180, 480, 0, 90)
```

## Aynı makine, 18 dilde

Tarifin yettiğini göstermek için makine 18 dilde ayrı ayrı yazıldı; hepsi aynı
[uyum sınavından](testler/uyum) geçiyor. Biri de Kalem'le yazıldı: Mürekkep'in içinde Mürekkep.
Karşılaştırması [`makine/`](makine/BENIOKU.md) içinde.

## Ne sınandı, ne sınanmadı

`npm test` şunları koşar:

- Matbaa'nın bastığı kâğıdın bir çeyreği atılıyor, kalanının benzetilmiş fotoğrafından yeni bir bilgisayar
  açılıyor; içinde bir şey değiştirilince değişiklik torununa da geçiyor.
- İki derleyici (JavaScript'teki ile kâğıttaki) bütün sistemi bayt bayt aynı koda çeviriyor. Birkaç
  yüz rastgele ve bozuk programda da karşılaştırılıyorlar; yayından önce bir kez üç bininde denendiler,
  ayrıldıkları olmadı.
- Makinenin yazılışlarından dili kurulu olanlar 296 programı aynı sonuçla bitiriyor (GitHub'daki sınamada
  hepsi kurulu değildir). Çok yavaş olan
  Bash bunların bir seçkisiyle sınanıyor (hepsi için `HEPSI=1`).
- Okuyucu sayfası Chromium'da fotoğrafla, birkaç fotoğrafla ve sahte bir kamerayla açılıyor.

Bir de benzetilmiş fotoğraflar var: bir program kâğıdı masaya koyuyor, aydınlatıyor ve 12 megapiksellik
sıradan bir telefonla bütün sayfayı bir kez çekiyor. Son ölçümde, dikkatlice çekilmiş 15 fotoğrafın 14'ünden
bilgisayar açıldı; eğik, sert ışıklı, kıvrık ya da lekeli 15 fotoğrafın yalnız birinden. Kötü bir çekim boşa gitmez:
okuyucu fotoğrafları biriktirir, okunmayan yaprağı yakından yeniden ister. Aynı fotoğraflar
[`testler/foto/`](testler/foto/) ile yeniden üretilebilir.

Şunlar henüz yapılmadı:

- Bu kâğıt daha gerçek bir yazıcıdan çıkıp gerçek bir telefonla çekilmedi. Yukarıdaki resim de
  dayanıklılık sayıları da [fotoğraf benzetiminden](testler/foto/) geliyor. İlk deneyen sen olabilirsin:
  [kâğıdın açıldıysa](../../issues/new?template=acildi.yml) da
  [açılmadıysa](../../issues/new?template=acilmadi.yml) da yaz.
- Sazende'nin sesi ölçüldü ama kulakla ayarlanmadı.
- iPhone'da Safari'de denenmedi.

## Akrabaları

Parçaların hiçbiri yeni değil. Hepsini tek kâğıtta buluşturan başka bir çalışmaya rastlamadık (Aralık
2026); biliyorsan [yaz](../../issues), buraya ekleyelim.

- Bizden önceki en yakın fikir, Long Tien Nguyen ile Alan Kay'in
  [The Cuneiform Tablets of 2015](https://tinlizzie.org/VPRIPapers/tr2015004_cuneiform.pdf) yazısındadır:
  geleceğe, bir sayfada anlatılan basit bir makine ile onun programını bırakmak.
- [Uxn](https://wiki.xxiivv.com/site/uxn.html) da 32 komutlu küçük bir makinedir;
  [webuxn](https://github.com/aduros/webuxn) onun programlarını karekoda sığdırır.
- [Optar](http://ronja.twibright.com/optar/) ile [PaperBack](https://ollydbg.de/Paperbak/) yıllar önce
  kâğıda yüzlerce kilobayt bastı, tarayıcıyla okudu.
- [stage0](https://github.com/oriansj/stage0), [Collapse OS](http://collapseos.org/) ve
  [Dusk OS](http://duskos.org/) koca sistemleri küçücük tohumlardan büyütür.
- El-Cezerî, makinelerini anlattığı kitabı 1206'da bitirdi. 770 yıl sonra P. N. Haward o tarifi izleyip su
  saatini yeniden yaptı; saat çalıştı. Kâğıttaki maskenin tohumu bu yüzden 1206'dır.

Gerisi, kaynaklarıyla: [belgeler/kaynakca.md](belgeler/kaynakca.md). Kalem'in, aynı adı taşıyan başka
dillerle ilgisi yoktur.

## Depoda gezinti

| | |
|---|---|
| [`kaynak/`](kaynak) | kâğıda basılan her şey, Kalem'le |
| [`okuyucu/`](okuyucu) | fotoğraf çekip bilgisayarı açan sayfa |
| [`js/`](js) | ilk derleyici, JavaScript makinesi, yaprak yazan ve okuyan kod |
| [`makine/`](makine) | makinenin öteki dillerdeki yazılışları |
| [`belgeler/`](belgeler) | tarifler |
| [`veri/`](veri) | harflerin, hattın, gravürün, sazın, İstanbul'un çizim masaları, Meddah'ın aklı |
| [`testler/`](testler) | sınamalar, fotoğraf benzetimi |

Geliştirmek için Node 22 yeter, kurulacak paket yok: [KATKI.md](KATKI.md).

## Lisans

MIT. Kâğıt da buna dahil: bas, as, katla, dağıt.
