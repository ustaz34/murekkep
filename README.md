# Mürekkep

**Bu kâğıt bir bilgisayardır.** Fotoğrafını çek, açılsın.

<img src="belgeler/resim/kagit.jpg" alt="Masada duran bir A4 kâğıt. Üstünde 'Bu kâğıt bir bilgisayardır.' yazıyor; altında yüz binlerce noktadan oluşan bir mürekkep balığı gravürü var.">

Resimdeki tek A4 kâğıtta bir bilgisayarın tamamı duruyor: makinesi, programlama dili, derleyicisi,
işletim sistemi, yazı tipleri, sazı, uçuş oyunu, şairi, kılavuzu ve hepsinin kaynak kodu. Telefonla
fotoğrafını çekince noktalar belleğe dönüşüyor, bellek uyanıyor, kendi kaynağını derliyor ve
karşına bir defter açılıyor. Kâğıdın arka yüzünde, bu bilgisayarı sıfırdan kurmaya yeten tarifi var.

> **Yapım sürüyor.** [Önizlemeyi dene](https://ustaz34.github.io/murekkep/): bilgisayar tarayıcıda
> açılır, basılacak kâğıdı da orada. Sazende ile Hezarfen daha kâğıda girmedi. Yukarıdaki resim bir
> fotoğraf değil, bilgisayarla hesaplanmış bir benzetimdir; kâğıt henüz gerçek bir yazıcı ve telefonla
> denenmedi.

*This sheet of paper is a computer: a tiny 32-instruction machine, its own Turkish programming
language, compiler, operating system and apps, printed as dots on one A4 page. Photograph it and it
boots. Work in progress: [try the preview](https://ustaz34.github.io/murekkep/?dil=en). English
documents are in [`belgeler/en/`](belgeler/en).*

## Depoda gezinti

| | |
|---|---|
| [`kaynak/`](kaynak) | kâğıda basılan her şey, Kalem'le |
| [`okuyucu/`](okuyucu) | fotoğraf çekip bilgisayarı açan sayfa |
| [`js/`](js) | ilk derleyici, JavaScript makinesi, yaprak yazan ve okuyan kod |
| [`makine/`](makine) | makinenin öteki dillerdeki yazılışları |
| [`belgeler/`](belgeler) | tarifler: [makine](belgeler/makine.md), [Kalem dili](belgeler/kalem.md), [yaprak biçimi](belgeler/yaprak.md), [Defter](belgeler/defter.md) |
| [`veri/`](veri) | harflerin, hattın, gravürün, sazın, İstanbul'un, şairin çizim masaları |
| [`testler/`](testler) | sınamalar, fotoğraf benzetimi |

Geliştirmek için Node 22 yeter, kurulacak paket yok: [KATKI.md](KATKI.md).

## Lisans

MIT. Kâğıt da buna dahil: bas, as, katla, dağıt.
