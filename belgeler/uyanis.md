# Kâğıttan ekrana

Bir A4 kâğıdın fotoğrafını çekiyorsun, birkaç saniye sonra karşında bir bilgisayar açılıyor. Arada
ne olduğunu bu sayfa baştan sona anlatır. Bilgi gerektirmez; meraklısı için her adımın sonunda asıl
belgesine bir bağlantı var.

## 1. Nokta

Kâğıtta 504.374 nokta var. Hepsi görünmez bir ızgaranın 0,22 milimetrelik gözelerine oturur. Bir
gözede nokta ya vardır ya yoktur: varsa 1, yoksa 0. Yan yana sekiz göze bir bayttır.

Noktaların büyüklüğü hiçbir şey söylemez. Gravür oradan çıkar: koyu yerlere iri, açık yerlere ufak
nokta basılır. Mürekkepbalığını silmek için bilgisayarı silmek gerekmez, noktaları eşitlemek yeter.

<img src="resim/buyutec.png" alt="Kâğıdın bir bölümü ve üstünde bir büyüteç. Büyüteçte iri ve ufak noktalar, sekiz gözelik bir çerçeve.">

Okuyucu fotoğrafta önce köşelerdeki halkaları arar. Dördünü bulunca yaprağın nerede olduğunu, aralara
serpilmiş iri noktaları bulunca da kâğıdın nasıl büküldüğünü bilir. Sonra her gözenin ortasına bakıp
“mürekkep mi, kâğıt mı?” diye sorar. *Belgesi: [yaprak biçimi](yaprak.md).*

## 2. Leke, yırtık

Fotoğraf hep biraz yanlıştır: gölge düşer, kahve lekesi olur, bir köşe eksik kalır. Bu yüzden kâğıtta
iki ayrı sigorta var.

Baytlar 255'erlik öbeklere ayrılmıştır. Her öbeğin 56 baytı ötekilerden hesaplanmıştır; öbeğin
28 baytı yanlış okunsa bile doğrusu bulunur. Bir öbeğin baytları yan yana durmaz, bütün yaprağa
serpilmiştir. Leke bir öbeği yok etmez, çok sayıda öbekten birer ikişer bayt alır.

Kâğıt dört yapraktır; dördüncüsü öteki üçünden hesaplanır. Yapraklardan biri, hangisi olursa olsun,
yırtılıp atılabilir.

## 3. Tek bir sayı

Üç yaprağın baytları yan yana konunca 69.292 baytlık bir dizi çıkar. Baştaki 496 bayt küçük
bir programdır: tohum. Gerisi tek bir sayıdır. 0 ile 1 arasında, ikilik yazılışı 550.368 basamak
süren bir kesir.

O sayıda bilgisayarın bütün kaynak kodu durur. Nasıl durduğunu görmek için bir oyun kuralım. Elinde
bir şerit var. Sıradaki harf ya “a” ya da değil; şeridi bir yerinden kesip solunu “a”ya, sağını
gerisine veriyorsun. Harf neyse o parçayı alıp gerisini atıyorsun, sonraki harf için kalan parçayı
yine kesiyorsun. En sonunda elinde incecik bir şerit kalır. O şeridin içinden seçilen herhangi bir
sayı, kesimlerin hepsini, yani bütün yazıyı anlatır.

Şeridi ortadan kesersen her karar bir basamak tutar. Ama “a” geleceğinden neredeyse eminsen ona şeridin
yüzde doksan dokuzunu verirsin; “a” gelince şerit neredeyse hiç daralmaz, basamak da harcanmaz. İyi
tahmin eden, kısa yazar.

## 4. Tahmin

Tahmini yapan, on üç uzmandan kurulu küçük bir modeldir. Biri son üç harfe bakar, biri yarım kalmış
sözcüğe, biri üst satırda aynı yerde duran harfe, biri kaç ayraç açık olduğuna. Her biri sıradaki
harf için bir söz söyler; sözler tartılıp toplanır. Doğru bilenin ağırlığı artar. Uzmanlar
işe hiçbir şey bilmeden başlar: Türkçeyi de Kalem'i de açtıkları harflerden öğrenirler.

<img src="resim/bedel.png" alt="Kaynak kodundan birkaç satır; her harfin altında, kâğıtta tuttuğu yer kadar uzun bir çubuk.">

Harflerin altındaki çubuklar, o harfin kâğıtta kaç nokta tuttuğudur. Sözcüklerin başı pahalı, gerisi
ucuzdur; “döngü”nün “n”sinden sonrası neredeyse bedava. Ortalaması harf başına 1,8 nokta. Kaynak
kodun 290.212 harfi böyle 64.213 bayta iner; açıklamalar da dahil.
*Kaynağı: [`kaynak/model.kalem`](../kaynak/model.kalem).*

## 5. Tohum

Makine uyandığında belleğinde kâğıttan gelen baytlardan başka bir şey yoktur; 0 adresindeki komuttan
başlar. Orada tohum var. Bütün işi yukarıdaki oyunu tersinden oynamaktır: sayıya bakar, hangi parçaya
düştüğünü bulur, harfi yazar.

Ama tohum usta bir tahminci değildir; on üç uzman 496 bayta sığmaz. O yüzden iki adımda uyanır.
Önce kendi basit tahminiyle sayının başını açar; oradan çıkan 1.171 baytlık parça, on üç uzmanın
programıdır. Gerisini artık onlar açar. Hepsi 1,3 milyar komut sürer: bir dizüstünde dört beş saniye.
Beklerken açılan belleğin ekrandan aktığını görürsün.

Sayının sonundan derleyicinin makine kodu çıkar. Kâğıtta derlenmiş duran yalnız üç şeydir: tohum,
model, derleyici. Üçünün kaynağı da kâğıttadır.

## 6. Derleyici

Derleyici, dolapta duran bütün kaynağı baştan sona okur ve makine koduna çevirir: yazı tipleri, çizim,
ses, sayfalar, uygulamalar. 6.498 satır, bir saniyenin altında. Sonra son satırı yürütür ve kapağa
bir damla düşer.

Derleyicinin kendi kaynağı da o satırların içindedir. Yani açılan sistem, kendi derleyicisini de
derlemiştir. Çıkan kod, kâğıttan gelenle bayt bayt aynıdır; [bir sınama](../testler/sabitnokta.test.mjs)
bunu denetler.

## 7. Matbaa

Artık içeridesin: Kâtip'te sistemin herhangi bir satırını değiştirebilir, derleyip sürdürebilirsin.
Matbaa'da “Bu bilgisayarı bas”a dokununca yol tersine döner. Bilgisayar derleyicisini derler,
kaynağını sıkıştırır, onarım baytlarını hesaplar, gravürü çizer ve kâğıda noktaları tek tek dizer.
Hiçbir şey değiştirmediysen çıkan kâğıt elindekinin nokta nokta aynısıdır.

O kâğıdın fotoğrafını çek; birinci adıma dön.

## Kendin bak

[Röntgen](https://ustaz34.github.io/murekkep/rontgen.html) sayfasında kâğıdın istediğin noktasına dokunup onun hangi satırın hangi
harflerini taşıdığını görebilirsin.
