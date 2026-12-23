# Şair'in derlemi: kaynaklar ve telif durumu

`derlem.txt`, Şair'in eğitildiği şiirlerdir: 2 387 şiir, 6 693 kıta, 23 508 dize, 593 369 harf
(dosya 798 KB). Hepsi kamu malıdır: ya söyleyeni bilinmeyen halk ürünüdür (anonim türkü ve
mani), ya da ölümünün üstünden çok uzun zaman geçmiş halk şairlerinindir (en yakını 1939'da
ölmüştür). Türkiye'de eser sahibinin hakları ölümünden sonra 70 yıl sürer (5846 sayılı Fikir ve
Sanat Eserleri Kanunu, madde 27); burada en kısa süre bile 87 yıldır.

## Nereden alındı

Bütün metinler **Türkçe Vikikaynak**'tan (<https://tr.wikisource.org>) gelir. Binlerce sayfayı
tek tek API'den istemek yerine Vikimedya'nın toplu dökümü bir kez indirildi:

- `trwikisource-20261201-pages-articles.xml.bz2` (25 374 826 bayt,
  SHA-1 `5818263986268b84d2e371e4d5a1e457e33b8110`),
  <https://dumps.wikimedia.org/trwikisource/20261201/>

`derlem.txt`'deki her şiirin başlık satırı, şiirin geldiği sayfayı ve o sayfanın sürümünü verir:

```
# tür | sayfa adı | sürüm numarası | söyleyen
```

Bir şiirin kaynağını görmek için: `https://tr.wikisource.org/w/index.php?oldid=SÜRÜM`.
Derlemi yeniden kurmak için `python3 derle.py DÖKÜM.xml.bz2 --sozluk tr_TR.dic tr_TR.aff`.

### 1. Anonim türküler ve maniler (derlemin %73'ü)

Vikikaynak'ın "… türküleri" (yörelere göre) ve "… manileri" kategorilerindeki, sayfasında
`{{Anonim eser}}` damgası taşıyan, söyleyeni belirtilmemiş metinler. Bunlar halk ağzından
derlenmiş, söyleyeni bilinmeyen geleneksel sözlerdir; Vikikaynak'ın sayfalarında kaynak olarak
çoğunlukla TRT Türk Halk Müziği repertuvarı ve bu repertuvar üstüne yazılmış tezler gösterilir.
Derleyenin notaya alması ya da yazıya geçirmesi söze sahiplik doğurmaz.

Temkin için şunlar **alınmadı**:

- Notunda söz yazarı, besteci, "yakılmış", "yazılmış", "ağıdı", "mahlas" geçen sayfalar.
- "Yöresi belli olmayan türküler" kategorisi (yakın dönem âşıklarının sözleri buraya karışmış).
- Ağıtlar, ninniler, tekerlemeler, çocuk şarkıları: bunların bir bölümü belli kişilerce, yakın
  zamanda söylenmiştir.
- Sözlerinde yakın dönem âşıklarının mahlası geçen türküler (Veysel, Mahzuni, Daimi, Reyhani …)
  ve ad listesiyle ayıklanan birkaç türkü (bkz. `derle.py`, `DISLA_AD`).
- Yakın dönemi ele veren sözcük geçen kıtalar (telefon, doktor, gazete, lira …): şiir zamansız
  kalsın, yakın dönem söyleyicisi karışmasın diye.
- Azerbaycan, Kerkük, Kırım, Gagavuz, Iğdır türküleri: başka bir yazım ve ses düzeni.

### 2. Adı bilinen halk şairleri (derlemin %9'u)

| Şair | Yaşamı | Şair | Yaşamı |
|---|---|---|---|
| Yunus Emre | ö. 1320 dolayı | Pir Sultan Abdal | 16. yy |
| Kaygusuz Abdal | 15. yy | Şah Hatayi (Şah İsmail) | ö. 1524 |
| Eşrefoğlu Rumi | ö. 1469 | Bursalı Âşık Yunus | ö. 1439 |
| Muhyiddin Abdal | ö. 1529 | Seyyid Nesimi | ö. 1417 |
| Köroğlu | 16. yy | Âşık Garip, Âşık Kerem | 16. yy |
| Kul Himmet | 16. yy | Virani, Kazak Abdal, Öksüz Dede | 16. yy |
| Karacaoğlan | 1606 – 1689 | Âşık Ömer | 1621 – 1707 |
| Niyazi-i Mısri | 1618 – 1694 | Kul Nesimi, Teslim Abdal, Kul Mustafa | 17. yy |
| Kul Hasan | ö. 1736 | Gevheri | ö. 1737 dolayı |
| Aşık Dertli | 1772 – 1846 | Kuddusi Ahmed Efendi | ö. 1849 |
| Bayburtlu Zihni | ö. 1859 | Erzurumlu Emrah | 19. yy |
| Seyrani | ö. 1866 | Dadaloğlu | ö. 1868 dolayı |
| Kul Hüseyin (Şarkışla) | 19. yy | Ruhsati | 1835 – 1911 |
| Sümmani | 1861 – 1915 | Harabi | 1853 – 1917 |
| Agahi | 1860 – 1921 | Sıdkı Baba | 1865 – 1928 |
| Âşık Mesleki | 1848 – 1939 | | |

Yaşam yılları Vikikaynak'ın yazar sayfalarından alındı; sayfası yıl vermeyenlerde yaşadığı
yüzyıl.

### 3. Telif süresi dolmuş antolojiler (derlemin %19'u)

Vikikaynak'ta taranıp gönüllülerce düzeltilmiş üç kitabın şiirleri (açıklama ve önsözleri değil):

- Sadettin Nüzhet Ergun, *Halk Edebiyatı Antolojisi*, İstanbul: Devlet Basımevi, 1938.
  16. yüzyıldan 19. yüzyıla saz şairleri ve tekke şairleri.
- Sadettin Nüzhet Ergun, *Bektaşi Şairleri ve Nefesleri (19. asra kadar)*, cilt 1–2, İstanbul:
  Maarif Kitaphanesi, 1944.
- Sadettin Nüzhet Ergun, *Hatayî Divanı* (Şah İsmail Safevî'nin şiirleri), İstanbul: Maarif
  Kitaphanesi, ikinci baskı 1956.

Şiirlerin kendileri 13.–19. yüzyıl şairlerinindir. Derleyen Sadettin Nüzhet Ergun 1946'da öldü;
onun hakları da 2016 sonunda sona erdi. Ergun'un açıklamaları ve yayınevinin önsözü derleme
alınmadı. Osman Cemal Kaygılı'nın *İstanbul'da Semai Kahveleri ve Meydan Şairleri* (1937)
**alınmadı**, çünkü içindeki manilerin bir bölümü 1937'de yaşayan kişilerindir ve ölüm yılları
bilinmiyor.

## Temizlik

`derle.py` şunları yapar: viki işaretlerini, dipnotları, açıklamaları ve noktalamayı soyar;
küçük harfe çevirir, şapkaları düzleştirir (â → a); Arap ve Yunan harfli, rakamlı, eksik
(üç noktalı) dizeleri atar; bir kıtanın içindeki en uzun ölçülü bölümü (hece sayıları en çok
bir farklı) alır; nakarat yinelemelerini ve aynı kıtanın çeşitlemelerini teke indirir.
Ağız yazımları ölçünlü yazıma yaklaştırılır (gız → kız, gardaş → kardeş, durna → turna); bu,
yalnızca sözlükte olmayan sözcüklere ve hece sayısını değiştirmeden yapılır.

Ölçünlü yazım ve sözlük dışı kıtaların ayıklanması için LibreOffice'in Türkçe yazım denetleyicisi
(`tr_TR.dic`, `tr_TR.aff`, hunspell-tr 1.1.1, Türkçe Veri Deposu topluluğu, MPL 2.0;
<https://github.com/LibreOffice/dictionaries/tree/master/tr_TR>) yalnızca **ölçüt** olarak
kullanıldı. Sözlüğün kendisi depoda yoktur ve Şair'e girmez.

## Bir yanlışlık görürsen

Derlemde kamu malı olmadığından şüphelendiğin bir dize görürsen lütfen bir konu (issue) aç;
o şiir derlemden çıkarılır ve ağ yeniden eğitilir.
