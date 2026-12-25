# Kaynakça

Mürekkep için yazdıklarımızın dayanağı: akrabaları, adı, içinde anlatılan hikâyeler, kâğıt ile
telefonun ölçüleri. Her bilginin yanında kaynağı, sonunda da ona ne kadar güvenileceği yazar.
Sayfalara 23 Aralık 2026'da bakıldı.

- **A** — birincil kaynağın kendisi açılıp okundu (yazarın yazısı, resmî metin, programın kendi sayfası).
- **B** — ikincil bir kaynak açılıp okundu (ansiklopedi, haber, derleme).
- **C** — kaynak açılamadı, eksik ya da çelişkili; kesin bir dille yazılmaz.
- **H** — kendi hesabımız ya da sınamamız.

## 1. Ne diyebiliriz, ne dememeliyiz

Parçaların hiçbiri yeni değil; yeni olabilecek tek şey hepsinin tek kâğıtta buluşması. Bunun eşini
web'de on bir, GitHub'da on iki ayrı aramayla aradık, bulamadık. Bulamamak, yok demek değildir (C).
README'de kullanılabilecek tümceler:

| | Türkçe | İngilizce |
|---|---|---|
| Tanım | Tek bir A4 kâğıda basılmış, kendi kaynağını derleyen, kendini yeniden basabilen bir bilgisayar. Fotoğrafını çek, açılsın. | A self-hosting computer printed on a single sheet of A4. Photograph it with your phone and it boots; ask it and it prints itself again. |
| Yenilik | Parçaların hiçbiri yeni değil. Hepsini tek kâğıtta buluşturan başka bir çalışmaya rastlamadık (Aralık 2026); biliyorsan yaz, buraya ekleyelim. | None of the parts is new. We have not found another project that puts them all on one sheet (December 2026); if you know of one, tell us and we will link it. |
| Öncesi | Bizden önceki en yakın fikir, Long Tien Nguyen ile Alan Kay'in “The Cuneiform Tablets of 2015” yazısındadır: geleceğe, bir sayfada anlatılan basit bir makine ile onun programını bırakmak. | The closest earlier idea is “The Cuneiform Tablets of 2015” by Long Tien Nguyen and Alan Kay: leave the future a one-page description of a simple machine, and a program for it. |
| Okuyucu | Telefon, okuyucuyu bir web sayfasından alır. Arka yüzdeki tarif, o sayfa kaybolursa yenisini yazmak içindir. | The phone gets its reader from a web page. The recipe on the back is there so that someone can write another if that page disappears. |

**Koşul.** “Fotoğrafını çek, açılsın” tümcesinin yanında, kâğıdın şimdiye dek yalnız benzetilmiş
fotoğraflardan açıldığı da yazılır. Gerçek bir baskı gerçek bir telefonla açılınca bu not kalkar (H).

| Deme | Neden |
|---|---|
| “ilk kâğıt bilgisayar” | [CARDIAC](https://en.wikipedia.org/wiki/CARDboard_Illustrative_Aid_to_Computation) (1968) ile [WDR'nin kâğıt bilgisayarı](https://en.wikipedia.org/wiki/WDR_paper_computer) (1983) elle yürütülürdü (B) |
| “kendini basan ilk kod” | [qrquine](https://www.quaxio.com/qrquine/) (2013), kendi karekodunu yeniden üreten bir karekoddur (A) |
| “kâğıttan telefonla açılan ilk program” | [webuxn](https://github.com/aduros/webuxn), [qrapps](https://worldemar.github.io/qrapps/) ve [QRG](https://github.com/TylusKinas/QRG) bunu karekodla yapıyor (A) |
| “veriden oluşan ilk resim” | [DataGlyphs](https://microglyphs.com/english/html/dgtech.shtml) (A) ve [Halftone QR](https://history.siggraph.org/learning/halftone-qr-codes/) (2013, B) |
| “en yoğun kâğıt kodu” | [HiQ](https://arxiv.org/abs/1704.06447) telefonla okunuyor (A) ve 533 bayt/cm² ediyor; bizimki 190 dolayında (H) |
| “kendini derleyen ilk Türkçe dil” | u++ ile Zedin bunu daha önce söylüyor (bölüm 3) (A) |
| “yüzyıllarca dayanır” | Yaşlandırma deneyi yapmadık (bölüm 5) |
| “kâğıttan başka bir şey gerekmez” | Okuyucu sayfası internetten gelir; kâğıtta kendisi değil, tarifi var |
| “tek fotoğraf yeter” | Telefonun çözünürlüğüne ve ne kadar yakını netlediğine bağlı (bölüm 5) |

## 2. Akrabaları

### En yakını: 2015'in çivi yazısı tabletleri

Long Tien Nguyen ile Alan Kay, [The Cuneiform Tablets of 2015](https://tinlizzie.org/VPRIPapers/tr2015004_cuneiform.pdf)
(Onward! 2015, [DOI](https://doi.org/10.1145/2814228.2814250)) yazısında yazılımı geleceğe şöyle
bırakmayı önerir: “basit bir sanal makinenin bir sayfalık tarifi ve o makinede çalışacak bir
program”. Makineleri Chifir'in 15 komutu, 32 bitlik sözcükleri, 512 × 684 noktalık siyah beyaz
ekranı vardır; yazması bir öğleden sonra sürer, içinde Smalltalk-72 çalışır. (A) Başkaları da
tariften [yeniden yazmıştır](https://github.com/onefrankguy/chifir) (A); eleştirisi [David Rosenthal'dadır](https://blog.dshr.org/2016/03/long-tien-nguyen-alan-kays-cuneiform.html). (A)
**Ayrıldığımız yer:** onlar dayanıklı bir veri ortamının var olduğunu varsayar; kâğıda basmak,
telefonla okumak, kendini yeniden basmak o yazıda yoktur.

### Kâğıtta yazılım ve veri

| Çalışma | Ne, ne kadar | Farkımız | |
|---|---|---|---|
| [Paperbyte](https://ub.fnwi.uva.nl/computermuseum/barcode.html), 1977 | BYTE'ın dergi ve kitaplarında çubuk kodla program; kalem biçimli okuyucuyla okunurdu | Özel okuyucu istemeyiz | B |
| Dergi listeleri, 1980'ler | Okur programı elle yazardı; [MLX](https://www.atarimagazines.com/compute/issue43/190_1_MLX.php) (Aralık 1983) her satırı sağlama sayısıyla denetlerdi | Yazılmaz, fotoğraflanır | A |
| [Cauzin Softstrip](https://en.wikipedia.org/wiki/Cauzin_Softstrip), 1985 | Dergide basılı şerit; [şeritte en çok 5.500 bayt](https://pmc.ncbi.nlm.nih.gov/articles/PMC8591774/), okuyucusu 200 dolar dolayında | Özel okuyucu istemeyiz | B |
| [PGP'nin kaynağı](https://en.wikipedia.org/wiki/Pretty_Good_Privacy), 1995 | Kitap olarak basıldı; taranıp derlenebilirdi | Metin değil, nokta | B |
| [Nintendo e-Reader](https://en.wikipedia.org/wiki/Nintendo_e-Reader), 2001 | Kâğıt kartta nokta kod, uzun şeritte 2,2 KB; NES oyunları en çok 5 kartta | Oyunu değil, makineyi de taşırız | B |
| [PaperBack](https://ollydbg.de/Paperbak/), 2007 | Yazarına göre A4'e 500.000 bayt, en az 900 dpi tarayıcıyla; [bu sayıya başkası ulaşamamış](https://www.monperrus.net/martin/store-data-paper) | Telefon yeter | A |
| [Optar](http://ronja.twibright.com/optar/) | Tarayıcıyla A4'e 200 kB; yazarı “şu an” kamerayla okunamadığını yazar | Kamerayla okuruz | A |
| [paperkey](https://www.jabberwocky.com/software/paperkey/) | Gizli anahtarı kâğıtta saklar | Yalnız anahtar | A |
| [qr-backup](https://github.com/za3k/qr-backup) | Sayfa başına 3 KB (en çok 130 KB); web kamerasıyla geri yüklenir, yönergesi sayfada | Dosya yedekler, bilgisayar taşımaz | A |
| [Paper Disk](https://apps.apple.com/us/app/paper-disk/id6805853563), [BinaryPaper](https://play.google.com/store/apps/details?id=app.binarypaper), [PDS](https://github.com/AMANKUMAR7777/PDS-Paper-Drive-Storage-) | Dosyayı A4'e basıp kamerayla okuyan uygulamalar; sığaları yapımcılarının sözüdür | Dosya yedekler, bilgisayar taşımaz | A |
| [HiQ](https://arxiv.org/abs/1704.06447), [JAB Code](https://jabcode.org/) | Renkli, yoğun kodlar; JAB Code ISO/IEC 23634 ölçünüdür | Siyah beyaz yazıcı yeter | A |
| [Arctic Code Vault](https://archiveprogram.github.com/arctic-vault/), 2020 | 21 TB açık kaynak, Svalbard'da filme basılı; [rehberi](https://github.com/github/archive-program/blob/master/GUIDE.md) insan gözüyle okunur | Bir arşiv değil, çalışan tek bir makine | A |

### Kâğıttan ya da karekoddan açılan programlar

| Çalışma | Ne | Farkımız | |
|---|---|---|---|
| [webuxn](https://github.com/aduros/webuxn) `rom2url` | Uxn programını adrese gömer; küçükse “karekoda bile sığar ve kâğıda basılabilir” | Orada makine sayfadan gelir; bizde makinenin tarifi, derleyicisi, kaynağı da kâğıttadır | A |
| [qrapps](https://worldemar.github.io/qrapps/) | Tek karekodluk, internetsiz çalışan küçük uygulamalar | Bütün sistemi tarayıcıdır | A |
| [QRG](https://github.com/TylusKinas/QRG) | Oyun karekodda (en çok 2,9 KB sıkışık kod), konsolu web sayfasında | webuxn'daki gibi | A |
| [Petit Computer](https://en.wikipedia.org/wiki/Petit_Computer), 2011 | Nintendo DSi'de BASIC; programlar karekodla paylaşılırdı | Konsola bağlı | B |
| Karekodda Snake (MattKC, 2020) | Bir Windows programı karekodda. Sayfası açılmıyor (522); [85 baytlık ardılının](https://hackaday.com/2023/08/03/its-snake-in-a-qr-code-but-smaller/) haberi okundu | Hazır bir işletim sistemi ister | C |
| [qrquine](https://www.quaxio.com/qrquine/), 2013 | Kendi karekodunu çizen program, 1.500 bayt dolayında | Bizde kendini basan, bütün sistemdir | A |

### Küçük, kendine yeten bilgisayarlar

| Çalışma | Ne | Farkımız | |
|---|---|---|---|
| [Uxn](https://wiki.xxiivv.com/site/uxn.html) | [32 temel komutlu](https://wiki.xxiivv.com/site/uxntal_opcodes.html) küçük makine, [64 KB bellek](https://100r.co/site/uxn_design.html), kendini çeviren çevirici | Bizimki de 32 komutludur, bunu açıkça söyleriz; Uxn'un sistemini kâğıtta taşıyan bir çalışmaya rastlamadık | A |
| [Collapse OS](http://collapseos.org/), [Dusk OS](http://duskos.org/) | Kendini derleyip başka makineye kurabilen Forth sistemleri | Amaç yakın, ortam farklı: onlarda kâğıt yok | A |
| [stage0](https://github.com/oriansj/stage0), [live-bootstrap](https://github.com/fosslinux/live-bootstrap) | Okunabilir küçücük bir tohumdan bütün bir sistemi derlemek | Tohum fikri ortak; bizimki kâğıttadır | A |
| [Nand to Tetris](https://www.nand2tetris.org/) | Kapıdan işletim sistemine bir bilgisayar kurduran ders ve kitap | Ders değil, bitmiş bir nesne | A |
| [Decker](https://beyondloom.com/decker/) | HyperCard ruhunda, tek dosyalık siyah beyaz deste | Görünüş akrabalığı | A |

## 3. Adlar

**Mürekkep.** npm, PyPI ve crates.io'da boş. GitHub'da adında “murekkep” geçen 34 depo var, hiçbiri
yaygın değil; en bilineni bir kitap okuyucu ([Bihruze/murekkep](https://github.com/Bihruze/murekkep), 12 yıldız).
[Ehtisam/murekkep](https://github.com/Ehtisam/murekkep) ise Mürekkep adlı bir işaretleme dili. (A)

**Kalem.** Bu ad alınmış: [Fegeya Kalem](https://github.com/ferhatgec/kalem) (2020, uykuda) C++'a
çeviren bir programlama dili, [getkalem/kalem](https://github.com/getkalem/kalem) (2026) bir metin
düzenleyici. README'de “aynı adlı dillerle ilgisi yoktur” demek yeter; pakete bu ad verilmez. (A)

**Türkçe programlama dilleri.** İlk değiliz, tek de değiliz (hepsi A; özellikler kendi sayfalarından):

| Dil | Özelliği |
|---|---|
| [Kip](https://github.com/kip-dili/kip) | Hâl ekleri ile kipler tür dizgesinin parçası; araştırma dili, 887 yıldız |
| [u++](https://github.com/ploxdev/upp-lang) | Türkçe sözdizimli sistem dili; C'ye çevirir, kendini derlediğini söyler |
| [Zedin](https://github.com/Rrbluecat/Zedin-Turkish-Programming-Language-Zedin-Turkce-Programlama-Dili-) | Türkçe anahtar sözcüklü, kendi sanal makinesi var; kendini çalıştırdığını söyler |
| [Hüma](https://github.com/VastSea0/huma-lang), [Petek](https://github.com/muratboy/petek), [C Yıldız](https://github.com/hanion/cey) | Türkçe dilbilgisini gözeten genel amaçlı bir dil; Python'a benzeyen bir öğrenme dili; sözcükleri Türkçe olan C |

Kalem'in ayrıldığı yer: derleyicisi kendi dilinde yazılmış ve tek geçişlidir, kendi makinesinin
kodunu üretir, üstünde bütün bir işletim sistemi durur, hepsi kaynağıyla birlikte kâğıttadır.

## 4. İçinde anlatılanlar

### Hezarfen Ahmed Çelebi

- Tek kaynak Evliya Çelebi'dir. Seyahatnâme'nin 1. kitabında (YKY, Topkapı Bağdat 304 yazması):
  “Galata kullesinin tâ zirve-i a‘lâsından Ahmed Çelebi lodos rûzgârıyla uçup Üsküdar'da Doğancılar
  meydânına düşdüğü müsbettir.” Metin [iki](https://www.gzt.com/kultur/hezarfen-ahmet-celebi-efsanesi-ve-tarihi-gerceklik-4020131)
  [ayrı](https://www.yksedebiyat.org/2020/02/hezarfen-ahmet-celebi.html) sayfada aynıdır; basılı kitabın kendisine bakılmadı. (B)
- IV. Murad'ın sözü aynı yerde: “bu âdemden pek havf edecekdir kim her ne murâd edinse elinden
  gelir”. Sultan bir kese altın verir, Cezayir'e sürer. Yaygın “böyle kimselerin bekası caiz değil”
  tümcesi bu metinde **yoktur**; kullanılmaz. (B)
- Yılı Evliya vermez; 1632 [gelenekseldir](https://www.galatatower.info/history/hezarfen-ahmed-celebi). (B)
- Uçuşa [Ortaylı ile İnalcık](https://www.milliyet.com.tr/gundem/tarihciler-hezarfen-asla-ucmadi-diyor-5216352) efsane der;
  olduğunu savunan tarihçiler de vardır. Yol [3.358 m'dir](https://tr.wikipedia.org/wiki/Hez%C3%A2rfen_Ahmed_%C3%87elebi) ve 41:1 süzülme
  ister; bugünün delta kanadı 15:1 süzülür. (B) “Evliya Çelebi'nin anlattığına göre” diye yazılır.
- Lodos yolu tam arkadan değil yandan alır: hızının yarısı ileri iter, %85'i kuzeye sürükler. (H)
- 1632'nin kuleleri bugünkü gibi değildi: Galata'nın tepesi [1794 ve 1831 yangınlarından sonra
  değişti, şimdiki hâli 1965–67'nindir](https://tr.wikipedia.org/wiki/Galata_Kulesi); Kız Kulesi [1721'de yandı, 1763'te taştan
  yapıldı](https://en.wikipedia.org/wiki/Maiden%27s_Tower). Gravürdeki kuleler temsilîdir. (B)

### El-Cezerî: kâğıttaki tariften kurulan makine

- Kitabını [4 Cemâziyelâhir 602 / 16 Ocak 1206'da bitirdi](http://www.history-science-technology.com/articles/articles%206.html). En eski nüsha
  (Topkapı, III. Ahmed 3472) 10 Nisan 1206'da tamamlandığında hayatta değildi. (B)
- Kitabı çeviren Donald Hill'e göre cihazlarını [ardından gelen biri yeniden kurabilsin
  diye](https://www.encyclopedia.com/science/dictionaries-thesauruses-pictures-and-press-releases/al-jazari-badi-al-zaman-abu-l-izz-ismail-ibn-al-razzaz) anlattı. Birinci bölümdeki anıtsal su saatini P. N. Haward, 1976'da Londra Bilim
  Müzesi'ndeki World of Islam Festival için tam boy yaptı; Cezerî'nin yönergesini ve ölçülerini izledi,
  Hill'den az yardım aldı: “[saat kusursuz çalıştı](https://www.cambridge.org/core/journals/arabic-sciences-and-philosophy/article/abs/arabic-mechanical-engineering-survey-of-the-historical-sources/B312C64803EFB714C236A12F18F2D6CA)” (not 3). (A) İngilizce Vikipedi yapılanın
  kâtipli saat olduğunu yazar; işin içindeki Hill esas alınır.
- Türkiye'de Durmuş Çalışkan makineleri yıllarca kitaptan projelendirdi; 2022'de Diyarbakır'da
  [25'i sergilendi](https://rayhaber.com/2022/03/cezerinin-olaganustu-makineleri-sergisi-acildi/). (B)
- **Kullanılabilir:** “El-Cezerî, makinelerini anlattığı kitabı 1206'da bitirdi. 770 yıl sonra P. N.
  Haward o tarifi izleyip su saatini yeniden yaptı; saat çalıştı.” / “Al-Jazari finished the book
  describing his machines in 1206. In 1976, P. N. Haward followed it and rebuilt the water clock. It
  worked.”

### Müteferrika matbaası

- Ferman [Temmuz 1727 başında](https://nec.ro/wp-content/uploads/2019/05/ORLIN_SABEV.pdf) (evâsıt-ı Zilkade 1139) çıktı; ilk kitap Vankulu Lügati
  [31 Ocak 1729'da](https://belleten.gov.tr/tam-metin/1907/tur) basıldı, iki cilttir. (B)
- Kaç tane basıldığı tartışmalıdır (500 ya da [1.000](https://historyofinformation.com/detail.php?id=410)); sayı verilmez. (C)
- “Osmanlı'nın ilk matbaası” denmez: İstanbul'da Yahudiler 1493'te, Ermeniler 1567'de, Rumlar 1627'de
  [matbaa kurmuştu](https://www.ttk.gov.tr/wp-content/uploads/2022/06/14A-YasinMeral.pdf). “Osmanlı'da Arap harfleriyle basılan ilk Türkçe kitap” doğrudur. (B)

### Mangala

Resmî kural, Türkiye Geleneksel Spor Dalları Federasyonu'nun [Mangala Oyunu Müsabaka
Talimatı](https://www.gsdf.gov.tr/uploads/default/reports/ab02636f949a55e3a01e5e2f73d083a0.pdf) (2026), madde 22'dir (A):

1. 12 kuyu, 2 hazine, 48 taş; her kuyuda dört taş. Taşlar sağa doğru dağıtılır; ilki alındığı
   kuyuya bırakılır. Kuyuda tek taş varsa sağındakine geçer. Rakibin hazinesi atlanır.
2. Son taş kendi hazinene düşerse bir daha oynarsın.
3. Son taş kendi boş kuyuna düşer ve karşısı doluysa ikisini de alırsın; karşısı boşsa bir şey almazsın.
4. Son taş rakibin kuyusunu çift yaparsa oradakilerin hepsini alırsın.
5. Bir yanda taş bitince set biter; rakibin kuyularında kalanlar, taşı biten oyuncunundur. Çok
   taşı olan seti kazanır; üç setten ikisini alan maçı kazanır.

`kaynak/mangala.kalem`'in hamle kuralı 23 Aralık 2026'da bu maddenin bağımsız bir yazımıyla
karşılaştırıldı: 1.239.035 hamlede fark çıkmadı; bilerek bozulan altı kuralın altısı da yakalandı.
Oyunun son hâli aynı gün bir Python yazımıyla bir daha karşılaştırıldı: 1.240.734 hamlede fark yok,
bozulan dokuz kuralın dokuzu da yakalandı. (H)
Oyun 2020'de Kazakistan, Kırgızistan ve Türkiye adına [UNESCO listesine](https://ich.unesco.org/en/RL/togyzqumalaq-toguz-korgool-mangala-gocurme-traditional-intelligence-and-strategy-game-01597) girdi. (A)

### Mani

“Çoğunlukla yedi heceli bir dörtlükten oluşan, aaba kafiye örgüsüne sahip” bir [nazım
şeklidir](https://dergipark.org.tr/en/download/article-file/288435). Üçüncü dize serbesttir. “Çoğunlukla” önemlidir: kesik, cinaslı, artık maniler
bu kalıba uymaz. (B)

### Mürekkep balığı

- Göz bebeği ışıkta W biçimindedir, karanlıkta yuvarlaktır; W, tepeden gelen ışığı kısıp karşıtlığı
  artırır (PubMed özeti, [Mäthger ve ark. 2013](https://doi.org/10.1016/j.visres.2013.02.016)). (A)
- Renk körüdür, yine de rengini ve desenini zemine uydurur ([PNAS 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3107294/)). (A)
- Mürekkebinin karası melanindir; [antik çağdan 19. yüzyıla dek](https://pmc.ncbi.nlm.nih.gov/articles/PMC4052311/) yazıda ve resimde kullanıldı. (B)
- 160 milyon yıldan eski iki fosil mürekkep kesesindeki boya, bugünkünün benzeri çıktı (PubMed özeti,
  [Glass ve ark. 2012](https://doi.org/10.1073/pnas.1118448109), A); o mürekkeple [bir resim de çizildi](https://pmc.ncbi.nlm.nih.gov/articles/PMC4052311/) (B). Güzel bir
  hikâyedir ama toner için bir şey kanıtlamaz.

## 5. Kâğıt, yazıcı, telefon

Göze boyu değişebilir; güncel ölçüler [yaprak.md](yaprak.md)'dedir. Buradaki hesaplar 0,22 mm'lik göze ve
0,14 mm'lik en küçük damla içindir (H). Kâğıtta ya da telefonda ölçülmediler.

**Baskı.**
- Karekodu bulan DENSO WAVE, göze başına [en az 4 yazıcı noktası](https://www.qrcode.com/en/howto/cell.html) önerir; 600 dpi'de 0,17 mm eder. (A)
  Bizim gözemiz 5,2 noktadır, ama gözeyi doldurmayan en küçük damlamız 3,3 noktada kalır.
- Optar'ın yazarına göre 600 dpi yazıcının pratikte basabildiği en küçük kare
  [3 × 3 nokta](http://ronja.twibright.com/optar/), yani 0,13 mm'dir. (A) En küçük damlamız **bu sınırın hemen üstündedir.**
- Basılamayan kenar: Brother lazerlerde A4 ve Letter'da dört yanda [4,23 mm](https://support.brother.com/g/b/faqend.aspx?c=us&lang=en&prod=hl4570cdw_all&faqid=faq00000098_013) (A); ev
  yazıcılarında [kabaca 3–5 mm](https://rasterbator.io/guides/printer-minimum-margins-borderless-printing) (B). Yapraklarımız yanlardan 9,2, alttan 6 mm içeridedir.
- A4 210 × 297, Letter [215,9 × 279,4 mm](https://en.wikipedia.org/wiki/Paper_size)'dir (B). A4 sayfası Letter'a gerçek boyda basılırsa alttaki iki
  yaprağın köşe gözleri kesilir. “Sayfaya sığdır” %94'e küçültür: göze 0,21 mm, en küçük damla
  3,1 nokta. (H)

**Çözünürlük.** Bir gözeye düşen piksel; bulanıklık ve gürültü düşülmemiş, en iyi durumdur (H):

| Kadrajın uzun kenarı | 12 MP | 24 MP | 4K görüntü | 1080p |
|---|---:|---:|---:|---:|
| 140 mm: kadrajı dolduran tek yaprak | 6,3 | 9,0 | 6,0 | 3,0 |
| 210 mm: 15 cm'den netleyen telefonun en yakını | 4,2 | 6,0 | 4,0 | 2,0 |
| 290 mm: 20 cm'den netleyen telefonun en yakını | 3,1 | 4,3 | 2,9 | 1,5 |
| 310 mm: bütün A4 | 2,9 | 4,1 | 2,7 | 1,4 |

- En yakın netleme: iPhone 12 Pro 12 cm, 12 Pro Max [15 cm](https://developer.apple.com/videos/play/wwdc2021/10047/) (A); 14 Pro [20 cm](https://www.lux.camera/iphone-14-pro-camera-review-a-small-step-a-huge-leap/) (B); Galaxy S24
  Ultra [10 cm](https://www.camerafv5.com/devices/manufacturers/samsung/sm-s9280_e3q_0/) (B). Apple'ın önerisi görüntüyü yakınlaştırıp kullanıcıyı geri çekilmeye yöneltmektir.
- Yeni iPhone'ların Kamera uygulaması [24 MP çeker, 12'ye indirilebilir](https://support.apple.com/tr-tr/guide/iphone/iphb362b394e/ios). (A) Web sayfasının açtığı kamera
  ise o uygulama değildir; kaç piksel verdiğine dair bir kaynak bulamadık. 12 MP varsayılmalı. (C)

**Tarayıcı.** Sürümler [MDN uyumluluk verisinden](https://github.com/mdn/browser-compat-data) (A):

| Özellik | Android Chrome | iOS Safari | Not |
|---|---|---|---|
| `getUserMedia` | 53 | 11 | iOS 11'de [720p'de kalıyordu](https://bugs.webkit.org/show_bug.cgi?id=179994), düzeldi (A); [4K sunan modeller var](https://blog.addpipe.com/inline-recorder-on-ios-beta/) (B) |
| `ImageCapture.takePhoto` | 60 | [18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) | İstenen ölçü bir söz değildir (A) |
| `torch` (ışık) | [kaynağında var](https://github.com/chromium/chromium/blob/main/media/capture/video/android/java/src/org/chromium/media/VideoCaptureCamera2.java) | [17.5.1'de çalıştığı bildirildi](https://bugs.webkit.org/show_bug.cgi?id=243075) | MDN'de kaydı yok; telefonda denemedik (A) |
| `<input type="file">` | [tam boy fotoğraf ister](https://github.com/chromium/chromium/blob/main/ui/android/java/src/org/chromium/ui/base/SelectFileDialog.java) | [JPEG, nitelik 0,8](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm) | Kaynak kodundan okundu, telefonda denemedik (A) |

**Dayanıklılık.** Siyah lazer baskı, reçine içinde karbon karasıdır; koruma uzmanları onu [çok kararlı
sayar](https://psap.library.illinois.edu/collection-id-guide/officeprintcopy), koşulu iyi kâğıttır. Isı ve baskı toneri komşu yüzeye yapıştırır, PVC dosya onu yumuşatıp
üstüne alır. (B) Ölçünü [ISO 11798](https://standards.iteh.ai/catalog/standards/iso/0863076b-ed95-4fe9-a74f-942821040044/iso-11798-2023)'dir; yalnız kalıcı kâğıtta ve korunan ortamda geçerlidir. (A)
Yıl sözü verilmez; “asitsiz kâğıda siyah lazerle bas, PVC dosyaya koyma” denir.

## 6. Doğrulayamadıklarımız

- TDV İslâm Ansiklopedisi'nin Hezarfen maddesi açılmadı (403); yukarıda dayanak yapılmadı.
- Avustralya Ulusal Arşivi'nin toner kılavuzu ile MattKC'nin sayfası açılmadı.
- Gerçek yazıcıda ve telefonda önce şunlar denenmeli: 600 dpi'de en küçük damla, Letter baskısı,
  20 cm'den netleyen bir telefon, web sayfasından çekilen fotoğrafın piksel sayısı.
- Yıldız sayıları ve sürümler eskir; yayımlarken yeniden bakılmalıdır.
