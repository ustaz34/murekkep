# Mürekkep — tasarım

> **mürekkep** *(a.)* 1. Yazı yazmaya, baskı yapmaya yarayan renkli sıvı.
> *(sf.)* 2. Birden çok parçadan oluşan, birleşik.

Mürekkep, **tek bir A4 kâğıda basılan bir bilgisayardır.** Kâğıdın fotoğrafını çekersin;
noktalar bir belleğe dönüşür, bellek uyanır, ekranda bir "defter" açılır. Defterin içinde bir
metin düzenleyici, bir programlama dili ve o dilin kendi kendini derleyen derleyicisi, resim
defteri, saz, üç boyutlu bir uçuş oyunu, bir matbaa vardır. Matbaa, bilgisayarın tamamını
yeniden kâğıda basar: çıkan kâğıt eldekinin nokta nokta aynısıdır. Mürekkep, kâğıt üstünde
yaşayan ve kendini çoğaltan bir bilgisayardır.

Kâğıdın **ön yüzünde** bilgisayar vardır: dört yaprak (2 × 2), üçü veri, biri eşlik. Kâğıdın
dörtte biri yırtılıp atılsa bile bilgisayar açılır. Dört yaprak birlikte bir gravür oluşturur.
**Arka yüzünde** bu bilgisayarı sıfırdan kurmanın tarifi vardır: makinenin 32 komutu ve yaprak
biçimi. Bu kâğıttan başka hiçbir şeyi kalmamış biri bile bilgisayarı yeniden kurabilir. Tarifin
yanında Meddah'ın aklı oturur: düşünen küçük bir program ile okuduğu Türkçe kitap, kendi yaprağında. Bilgisayar
açıldıktan sonra kâğıt çevrilip ona gösterilir.

## Dört parça

| Parça | Nedir | Belge |
|---|---|---|
| **Mürekkep** | makine: 32 komutluk, tarifi tek sayfaya sığan sanal bilgisayar | `makine.md` |
| **Kalem** | dil: Türkçe anahtar sözcüklü, girintili, kendi kendini derleyen programlama dili | `kalem.md` |
| **Yaprak** | kâğıt biçimi: baytları basılı noktaya, fotoğrafı bayta çeviren kural | `yaprak.md` |
| **Defter** | işletim sistemi: ekranı bir kâğıt olan masaüstü | `defter.md` |

## İlkeler

1. **Kâğıt yeter.** Elinde yalnızca bu kâğıt olan biri, arka yüzdeki tarifi okuyup herhangi bir
   bilgisayarda Mürekkep'i yeniden kurabilmeli. Bu yüzden tarifler kısa, eksiksiz ve
   belirsizliksizdir; tanımsız davranış yoktur.
2. **Kendi kendine yeter.** Kâğıtta yarım bin baytlık bir tohum, onun açtığı bir model ile
   derleyici, bir de sistemin **kaynak kodu** vardır. Makine her açılışta kaynağı okur ve kendini yeniden derler.
3. **Kendini çoğaltır.** Çalışan sistem kendi kaynağını derleyip sıkıştırıp yapraklara
   basabilir; sonuç özgün yapraklarla nokta nokta aynıdır. Değiştirirsen, basılan şey senin
   sürümündür: kâğıt üstünde çatallanma (fork).
   Basılan kâğıt değişmez; yenilik, yalnız değişen dosyaları taşıyan bir **zeyil** yaprağıyla gelir ve
   kâğıttan açılan bilgisayar kendini onunla yeniden kurar.
4. **Tek renk.** Ekran 1 bittir: mürekkep var ya da yok. Gri tonlar nokta deseniyle (Bayer)
   elde edilir. Ekrandaki her şey kâğıda olduğu gibi basılabilir.
5. **Dayanıklı.** Kâğıda kahve dökülse, üstü çizilse, bir çeyreği yırtılsa bile bilgisayar açılır.
6. **Türkçe.** Dil, arayüz, karakter kümesi (Windows-1254), kaynak kodundaki adlar ve
   açıklamalar Türkçedir. Depoda İngilizce bir tanıtım ve sözlükçe de bulunur.
7. **Bağımsız.** Hiçbir parça dış kütüphaneye dayanmaz.

## Sayılar

- **Ekran:** 360 × 512 nokta, 1 bit; A4 kâğıdın oranı (1 : √2). Satır başına 48 bayt (384 bit;
  soldaki 360'ı görünür), toplam 24 KB. Baytın **en düşük biti en soldaki** noktadır.
  1 = mürekkep (siyah), 0 = kâğıt.
- **Bellek:** 8 MiB, küçük uçlu (little-endian).
- **Sayılar:** 32 bit işaretli tam sayı. Kesirli sayı gerektiğinde 16.16 sabit noktalı biçim.
  Makinede (x × y) >> 16 işlemini 64 bit ara değerle yapan tek bir komut vardır; onun dışında
  64 bit yoktur, kayan nokta hiç yoktur.
- **Hız bütçesi:** yorumlayıcı telefonda saniyede kabaca 60–100 milyon komut yürütür. Saniyede
  30 karelik bir uygulamanın karesi 1–2 milyon komutu aşmamalıdır.
- **Yer bütçesi:** üç veri yaprağı toplam 70.446 bayt taşır; bunun yaklaşık 5 KB'si tohum, model ve
  derleyicidir, gerisi sıkışmış kaynaktır (290 bin harf). Her satır yerini hak etmelidir.
- **Karakter kümesi:** Windows-1254 (Türkçe). 1–31 arası kodlar yazı tiplerinde simgelere
  ayrılmıştır (oklar, işaretler, süsler).

## Görünüş

Ekran bir **kâğıttır**. Pencere, ikon, masaüstü yoktur; İçindekiler sayfası, bölümler, sayfa
numaraları, dipnotlar, süslemeler vardır. Görsel dil: 1 bitlik oyma baskı (gravür), noktalı
gölgeleme, bol boşluk, matbaa hurufatı. Emojiden, yuvarlak köşeli düğmelerden ve bilgisayar
arayüzü klişelerinden kaçınılır.

## Dizinler

```
kaynak/     Kalem ile yazılmış sistem (kâğıda basılan şey)
js/         JavaScript: makine, ilk (stage-0) derleyici, yaprak yazıcı ve okuyucu
makine/     makinenin başka dillerde uygulamaları (C, Python, ...)
araclar/    komut satırı araçları ve yapım betikleri
okuyucu/    tarayıcıda çalışan okuyucu (GitHub Pages'te yayımlanan tek dosyalık site)
testler/    sınamalar
veri/       yazı tipi, ses, model gibi ham veriler ve üretim betikleri
baski/      baskıya hazır A4 kâğıt (ön ve arka yüz)
belgeler/   tarifler
yapim/      üretilen dosyalar
```
