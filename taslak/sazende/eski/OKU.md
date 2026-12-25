# Saz: makine taksim ediyor

Taksim, bir makamı doğaçlayarak anlatmaktır: ölçüsü yoktur, önceden yazılmaz. Buradaki motor bir
makam seçer, bir tanbur ya da ud akort eder ve bir, bir buçuk dakikalık bir taksimi açılışından
tam kararına kadar çalar. Ses de ezgi de o anda, yalnızca 32 bitlik tam sayılarla hesaplanır.
İçinde kaydedilmiş ses ya da notaya alınmış eser yoktur; hepsi sıkışınca 8 KB, okurun da
çalabildiği [sayfasıyla](#sazende-sayfası) birlikte 11 KB kadar tutar.

Aynı makam, tohum ve çalgı her zaman aynı taksimi verir. Beğendiğin bir taksimi başkasına üç
sözcükle verebilirsin: *hicaz, 3, ud*.

```bash
node veri/saz/dinlet.mjs hicaz 3 ud              # taksim-hicaz-3.wav
node veri/saz/dinlet.mjs hepsi 3 tanbur sesler   # on makamın her birinden bir taksim
node veri/saz/resim.mjs hicaz 3 ud hicaz.svg     # aynı taksim, mürekkeple
node veri/saz/sina.mjs                           # her şeyi sınar ve ölçer
```

![Hüzzam taksim, tanbur, tohum 4](ornek/huzzam.svg)

*Bir hüzzam taksim. Her iz bir mızrap vuruşudur: yüksekliği perdesi, kalınlığı sesinin gücü.
Alttaki noktalar dem telleri.*

> **Bunu henüz hiçbir insan dinlemedi.** Motor ölçerek yapıldı: akordu, sönümü, tayfı, vuruş
> sıklığı, hangi perdede ne kadar durduğu sayılarla denetlendi, eski plaklarla karşılaştırıldı.
> Ama bu satırlar yazılırken çıkan sesi hiçbir kulak duymamıştı. İlk dinleyen sen olabilirsin.
> Kulağına ters gelen her şey düzeltilmeye değer.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `saz.kalem` | motorun makinedeki hâli; kâğıda basılan budur |
| `sazende.kalem` | Defter'deki sayfası: makine taksim eder, okur söze girer |
| `saz.mjs` | aynı motor JavaScript'te; iki motorun sesi örnek örnek aynıdır |
| `makamlar.mjs` | tablolar: makamlar, nağmeler, planlar, çalgıların gövdeleri, perde adları |
| `tablo.mjs` | bu tabloları `saz.kalem`'e işler |
| `dinlet.mjs` | taksimi WAV dosyasına yazar |
| `resim.mjs` | taksimi çizer (SVG) |
| `sina.mjs` | sınamalar ve ölçümler |
| `KAYNAKLAR.md` | hangi bilgi nereden alındı |

## Kuram

### Koma ve perde

Bir sekizli 53 komaya bölünür; bir koma, yarım sesin dörtte birinden biraz azdır. Komşu perdelerin
arası beş boydan biridir: bakiye (4 koma), küçük mücenneb (5), büyük mücenneb (8), tanini (9), artık
ikili (12). Perdeleri rasttan sayıyoruz: rast 0, dügâh 9, segâh 17, çargâh 22, nevâ 31, hüseynî 40,
eviç 48, gerdâniye 53. Rast 146,83 Hz'dir; tanburun boş yegâh teli böylece 110 Hz'e gelir.

### Makam

Makam yalnızca bir dizi değildir. Aynı perdeleri kullanan iki makam başka şeyler söyler, çünkü
yürüyüşleri (*seyir*) başkadır. Bir makamı tanıtan şunlardır:

- **durak**: ezginin bittiği perde. **Yeden**, onun hemen altındaki perdedir; tam karar yedene
  değip durağa döner.
- **güçlü**: ezginin ikinci evi. Cümleler en çok burada asılı kalır.
- **seyir**: ezginin nereden başlayıp nereye yürüdüğü. *Çıkıcı* durağın, *inici* tiz durağın,
  *inici-çıkıcı* güçlünün çevresinde açılır.
- **asma karar**: ezginin geçici olarak durduğu öteki perdeler.
- **geçki**: meyanda, yani taksimin en tiz ve en coşkun yerinde, başka bir makamın kokusu.

| makam | durak | güçlü | yeden | seyir | asma karar | ikinci dem | geçki |
|---|---|---|---|---|---|---|---|
| Rast | rast | nevâ | ırak | çıkıcı | segâh, dügâh | yegâh | nevâda hicaz |
| Uşşak | dügâh | nevâ | rast | çıkıcı | segâh, çargâh, rast | yegâh | nevâda hicaz |
| Hüseynî | dügâh | hüseynî | rast | inici-çıkıcı | çargâh, nevâ | aşîran | nevâda hicaz |
| Hicaz | dügâh | nevâ | rast | inici-çıkıcı | hicaz, kürdî | yegâh | hüseynîde hicaz |
| Nihavend | rast | nevâ | ırak | inici-çıkıcı | kürdî, çargâh, hisar | yegâh | nevâda hicaz |
| Kürdî | dügâh | nevâ | rast | çıkıcı | çargâh | yegâh | nevâda hicaz |
| Segâh | segâh | nevâ | kürdî | çıkıcı | nevâ, rast | ırak | nevâda hicaz (hüzzam) |
| Saba | dügâh | çargâh | rast | çıkıcı | çargâh, segâh | çargâh | dügâhta uşşak |
| Hüzzam | segâh | nevâ | kürdî | inici-çıkıcı | nevâ, rast | ırak | nevâda uşşak |
| Hicazkâr | rast | nevâ | ırak | inici | nevâ, çargâh | yegâh | nevâda kürdî |

### Kitaptaki perde, çalınan perde

Kitaptaki dizi bir başlangıçtır. Ustalar bazı perdeleri başka yerde, çoğunu da çıkarken dik,
inerken pes çalar; makamın tadı da çoğu kez oradadır. Burada icra ölçümlerine uyuldu (ayrıntısı
`KAYNAKLAR.md`'de):

| makam | kitaptaki dizi, rasttan koma | burada çalınan |
|---|---|---|
| Rast | 0 9 17 22 31 40 48 53 | segâh 16,5, inerken 16; inerken eviç yerine acem (44) |
| Uşşak | 9 17 22 31 40 44 53 62 | segâh 16, inerken 15 |
| Hüseynî | 9 17 22 31 40 48 53 62 | segâh 16,5, inerken 16; inerken acem |
| Hicaz | 9 14 26 31 40 48 53 62 | inerken artık ikili daralır: 14,5 ve 25,5; inerken acem |
| Nihavend | 0 9 13 22 31 35 44 53 | çıkarken acem yerine eviç (48) |
| Kürdî | 9 13 22 31 40 44 53 62 | kürdî 13,5 |
| Segâh | 17 22 31 39 48 53 65 70 | yeden 12,5, inerken dügâh (9); inerken acem ve muhayyer |
| Saba | 9 17 22 27 39 44 53 58 | segâh 16, inerken 15; sabâ 29; dik hisar 40, yani hüseynî |
| Hüzzam | 17 22 31 36 48 53 62 70 | hisar 37,5, inerken 37; eviç 48,5; inerken sünbüle (66) |
| Hicazkâr | 0 5 17 22 31 36 48 53 | inerken 5,5 ve 16,5; hisar 36,5; eviç 47,5, inerken 47 |

### On makam

**Rast.** Rastta açılır, nevâya yürür, karara ırakla döner. Segâhı
uşşaktakinden diktir; iki makamı ayıran ilk şey budur.

**Uşşak.** Dügâhtan ağır ağır çıkar. Kimliği ikinci perdesindedir: kitap dügâhla segâhın arasına 8
koma koyar, Niyazi Sayın'ın üç taksiminde bu aralık 4 ile 6 koma arasında ölçülmüştür. Burada
çıkarken 7, inerken 6.

**Hüseynî.** Neredeyse uşşakla aynı perdeleri kullanır, ama güçlüsü bir perde yukarıdadır ve
taksim oradan başlar. Dizinin makama yetmediğini en iyi bu ikisi gösterir.

**Hicaz.** Kürdî ile hicaz perdeleri arasındaki geniş adımla tanınır. Bu adım çıkarken 12, inerken
11 komadır. Meyanda hüseynî üstüne bir hicaz daha kurulur.

**Nihavend.** Batı müziğinin minörüne en yakın duran makamdır. Çıkarken nevâda hicaz, inerken
nevâda kürdî gösterir.

**Kürdî.** İlk adımı dardır. Güçlüsü nevâ olduğu hâlde çargâhta çok oyalanır.

**Segâh.** Durağı, makama adını veren ara perdedir. Yedeni yöne göre değişir: karara çıkarken
kürdî, inerken dügâh.

**Saba.** Dördüncü perdesi çargâha sokulur: kitapta onun 5 koma üstündedir, Tanburi Cemil Bey'in
plaklarında 7. Güçlüsü çargâhtır; ezgi vaktinin beşte ikisini orada geçirir. Gerdâniyenin üstünde
muhayyer değil şehnaz vardır, yani sekizlisi kapanmaz.

**Hüzzam.** Segâhta durur, nevâda hicaz kurar. Karara giderken hisar çoğu kez dik hisara döner;
bir meyanı da nevâdan tiz çargâha atlayarak açılır. İkisi de Necdet Yaşar'ın taksimlerinde
saptanmış alışkanlıklardır.

**Hicazkâr.** İnicidir: en tiz yerinden, gerdâniyeden başlar; durağa inişi bütün taksim boyunca
sürer.

## Nağme yazısı

Makamın bilgisi, taksimcinin dağarcığı gibi, kısa nağmelerde durur. Bir nağme bir sözcüktür:

| yazı | anlamı |
|---|---|
| `0` … `9` `A` `B` | durağın üstündeki dereceler; `0` durak |
| `z` `y` `x` `w` | durağın altındakiler; `z` yeden |
| `.` `'` `:` | önceki sesi uzat, kısalt, ezgiyi orada dinlendir (kalış) |
| `(…)` | içindeki motifi, sonraki sese varana dek basamak basamak kaydırarak çal |
| `>` | sonraki sese bir geçitle git |
| `&` | bu taksimin süsü |
| `!` | geçkiyi aç ya da kapa |
| `D` `G` `T` `Q` | bundan sonraki rakamları duraktan, güçlüden, tiz duraktan, bir asma karardan say |

Rastın karar nağmelerinden biri, `4.(4543)0.z.0:`, şöyle okunur: nevâda uzun dur; nevâ hüseynî nevâ
çargâh motifini birer basamak indirerek rasta kadar in; rast, ırak, rast ve kal.

Her makamın on üç, on dört kendi nağmesi vardır (açılış, makama özgü, meyan, karar). `D`, `G`, `T`,
`Q` ile yazılmış on dokuz nağme ise bütün makamlarda ortaktır; her birinde o makamın durağına ve
güçlüsüne oturur.

## Bir taksim nasıl kurulur

**1. Plan.** Her seyrin iki planı vardır. Çıkıcı bir makamınki şöyledir:

```
a Zc Q cG Gc Q cM mm N YQ c Zc r
```

`a` açılış, `c` makama özgü nağme, `Z` zemin, `Q` asma karar, `G` güçlüde kalış, `M` ve `m` meyan,
`N` geçkili meyan, `Y` dönüş, `r` tam karar. Bitişik yazılanlar birbirine bağlanır, boşlukta soluk
alınır.

**2. Nağmeden notaya.** Plandaki her harf için bir nağme seçilir; aynı kümedeki bütün nağmeler
çalınmadan hiçbiri yinelenmez. Geçitler küçük ezgi hücreleriyle örülür, yol uzunsa düz ve hızlı
akar. Her taksim başında kendine altı süsten birini seçer ve bütün taksimde ona döner; taksimler
birbirinden en çok bununla ayrılır. Uzun nağmelerin beşte ikisi yarısına kadar çalınır, bırakılır,
baştan alınıp tamamlanır.

**3. Notadan mızraba.** Cümle ağır girer, ortasında akar, sonuna doğru yayılır. Vuruşların gücü
geçidin adımlarına göre değişir; meyan daha hızlı ve daha güçlüdür. Yapının direkleri (durak,
güçlü, tiz durak) dümdüz çalınır, öteki sesler kıvrılır: önce hafifçe pese iner, sonra tize döner.
Kalışlar beş biçimdedir (tek vuruş ve uzun çınlama, hızlanıp yavaşlayan mızrap, demle söyleşme, düz
vuruşlar, komşusuyla dalgalanma) ve art arda iki kalış aynı biçimde çalınmaz. Çarpmalar, alttan
kaydırmalar ve dem vuruşları araya serpilir. Her sürenin sonuna küçük bir insan eli payı eklenir.

**4. Kapanış.** Son cümle yedene değip durakta biter, demler taranır, teller sönene kadar beklenir.

## Ses

Altı tel vardır: ezginin çift teli (aralarında bir sent vardır, ikincisi 1,6 ms geç vurulur), üç dem
teli (kaba durak, durak ve makama göre bir üçüncüsü) ve uygulamaya bırakılmış bir boş tel.

**Tel**, boyu kadar gecikmeli bir halkadır. Halkayı üç musluklu tek bir süzgeç kapatır; gecikmenin
kesirli kısmını, telin kaybını ve tizlerin çabuk sönmesini o sağlar. Perde böylece bir sentin onda
birinden küçük adımlarla ayarlanır, kayarken basamak duyulmaz.

**Mızrap** teli bir yerinden çeker; o yere düğümü denk gelen titreşimler duyulmaz. Güçlü vuruş
yalnızca daha yüksek değil, daha parlaktır.

**Gövde**, 48 titreşim kipinin toplamıdır. Baştan bir kez hesaplanır ve telin kendisine değil,
mızrabın vuruşuna katılır: tel zaten gövdeden geçmiş gibi çınlar, çalarken ayrıca süzgeç gerekmez.
Kiplerin gücü, tanburla ud üzerinde yayımlanmış ölçümlere uydurulmuştur.

**Dem telleri** kendiliğinden de titreşir; ezginin sesi onlara azıcık sızar. Boşluklarda duyulan
çınlama budur.

**Kubbe**, yarım hızda dönen tek halkalı bir yankıdır (sönmesi bir buçuk saniye). Çıkışta 7 Hz'in
altı atılır, tavana yaklaşan ses yumuşakça bükülür; hiçbir örnek ±32767'yi aşamaz.

Sesler 36 örneklik öbeklerle üretilir. Bütün çarpmalar `kesir(x, y) = (x · y) >> 16` ile yapılır;
teldeki sayılar çıkıştakilerin 1024 katıdır, küçük sesler bu yüzden yuvarlanıp kaybolmaz.

## Sazende sayfası

![Sazende sayfasında hicaz: okur bir nağme çalmış, makine karşılık veriyor](ornek/sazende.png)

*Üstü çizili yer okurun çaldığıdır; sağda makine ona karşılık veriyor.*

`sazende.kalem` motoru bir sayfaya oturtur. Sağda bir tel durur, kâğıt telin önünden sola akar,
çalınan her ses kamış kalemle kâğıda yazılır: izin yüksekliği perde, kalınlığı sesin gücüdür.
Mürekkep uzaklaştıkça solar. Alttaki küçük noktalar dem telleridir; kalın yazılan iki ad durak
ile güçlüdür. İz çizgisinden sapmışsa ses de sapmıştır: hicazda çıkarken basılan acem eviçe
doğru yükselir, inerken yerine oturur.

Tele dokununca makine susar, söz okura geçer.

| | |
|---|---|
| dokunmak | tele vurur; parmağın yüksekliği perde, tele yakınlığı güçtür |
| aşağı yukarı kaydırmak | sesi kaydırır; çizgilerin üstünde tam perdeye oturur |
| sağa sola silkmek | her dönüşte yeniden vurur |
| `a s d f g h j k l ş i` | duraktan yukarı dereceler; `z x c v` durağın altındaki dört derece |
| sol ve sağ ok | önceki ve sonraki makam |
| boşluk | taksimi susturur, yenisini başlatır |

Okur bir buçuk saniye kadar duralayınca makine karşılık verir. Okurun son dört sesini kendi
tartısıyla bir nağmeye çevirir, o motifi makamın içinde basamak basamak yürütür; okur sözü peste
bıraktıysa güçlüde, tizde bıraktıysa durakta karar verir. Bunun için ayrı bir düzenek yoktur,
yukarıdaki nağme yazısı yeter: okur 5 4 3 2 çaldıysa kurulan nağme `(5432)0.z0:` olur.

Alttaki sayı taksimin tohumudur: aynı makam, çalgı ve sayı hep aynı taksimi verir. Sayfa ilk sayıyı
saatten alır; üstüne dokununca başkası yazılabilir.

## Kullanmak

### Defter'de

```
iş dinleti()
    sayfa("Dinleti")
    saz_aç()                             # yer ayırır; uygulama açılırken bir kez
    saz_kur(3, Zaman, 1)                 # makam (hicaz), tohum, çalgı: 0 tanbur, 1 ud
    Çalan = saz_doldur
    döngü kare()
        eğer Dokundu
            Taksim = 0                   # makine susar, söz okurundur
            ezgi_çek(İnen[4 + Px / 30], 180, 0)
    sus()
```

| | |
|---|---|
| `Taksim` | taksim sürerken 1; 0 yaparsan makine bırakır, teller çınlamayı sürdürür |
| `Bölüm` | plandaki harf: `'a'` açılış … `'r'` karar |
| `Makamlar[i * ALAN]` `Makam[0]` | i. makamın, kurulu makamın adı |
| `İnen[4 + d]` | kurulu makamda d. derecenin perdesi (−4 … 11), *ince* olarak |
| `Teller[T_PERDE]` `Teller[T_CAN]` | ezginin şimdiki perdesi ve kabaca gücü (çizmek için) |
| `perde_adı(ince)` | en yakın perdenin adı |
| `ezgi_çek(ince, şiddet, oynak)` | çift teli çeker; şiddet 0–255; oynak kıvrımın genişliği, 1/256 koma |
| `tel_kaydır(t, ince, hız)` | çalan teli çekmeden kaydırır; 18 ağır, 120 çabuk (ezgi için hem t 0 hem 1) |
| `tel_çek(t, ince, şiddet, oynak, 0)` | tek teli çeker; 2, 3, 4 demler, 5 boştaki tel |

*İnce*, 1/256 komadır ve kaba bir perdeden sayılır: rast `RAST << 8`, onun 9 koma üstü
`RAST + 9 << 8`.

- `saz_kur` 1,1 milyon komutluk bir iştir; taksim sürerken kare başına yaklaşık 56 bin komut gider.
- `saz_kur` çınlayan telleri birden keser. Çıt demesin diye arkasından
  `Çıkış_tabanı = -(son << 10)` yaz; `son`, önceden alınmış `Artık[ÖBEK - 1 - Artık_n]`'dir.
- Rastgele sayılar sistemin `Tohum`'undan gelir. Taksim sürerken uygulama `rastgele` çağırırsa
  aynı tohum aynı taksimi vermez olur.
- Hepsinin bir arada kullanıldığı yer `sazende.kalem`'dir.

### JavaScript'te

```js
import { sazKur, sazDoldur, makamAdları } from './veri/saz/saz.mjs';

sazKur(makamAdları().indexOf('Saba'), 1923, 0);
const tampon = new Int32Array(735);
while (sazDoldur(tampon, 735)) çal(tampon);      // saniyede 22 050 örnek, −32767 … 32767
```

Elle çalmak için `sazBırak()`, `ezgiÇek(ince, şiddet, oynak)`, `telÇek`, `telKaydır`; perdeler için
`makamPerdesi(d)`, `perdeAdı(ince)`, `sazPerdesi()`.

## Yeni bir makam eklemek

`makamlar.mjs`'ye on metin ekle, `node veri/saz/tablo.mjs` ile `saz.kalem`'e işle, sına. İlk altısı
makamın yapısıdır. Rastınki:

| metin | anlamı |
|---|---|
| `Rast` | adı |
| `047O021` | durak `0` koma; güçlü `4`. derece; tiz durak `7`.; ikinci dem teli kaba duraktan `O` = 31 koma yukarıda; plan `0` (çıkıcı); asma kararlar `2` ve `1` |
| `998598599859859` | durağın dört perde altından başlayarak aralıklar |
| `2-1` | çıkarken 2. derece yarım koma pes |
| `2-26-8` | inerken 2. derece bir koma, 6. derece dört koma pes |
| `5-86+8` | geçkide, ayrıca, 5. derece dört koma pes, 6. derece dört koma dik |

Koma harfi, harfin kodundan 48 çıkarılarak okunur: `9` dokuz, `<` on iki, `O` otuz bir. Sonraki dört
metin açılış, makama özgü, meyan ve karar nağmeleridir.

## Ölçümler

`node veri/saz/sina.mjs` hepsini yeniden ölçer; plaklarla karşılaştırmalar bir kez yapılmıştır.

Makinede:

| | |
|---|---|
| iki motorun ayrılığı | on makamın baştan sona on taksiminde (748 saniye) 0 farklı örnek |
| örnek başına komut | ortalama 128; öbeklerin yirmide on dokuzunda en çok 150, en pahalısında 172 |
| saniyede | 2,8 milyon komut; 60 karelik bir ekranda karenin yüzde dördü |
| `saz_kur` | en çok 1,13 milyon komut |
| yer | 8,5 KB makine kodu, 4 KB tablo, 167 KB çalışma belleği |
| kaynak | 26 455 harf; sıkışınca 8,1 KB, açıklamaları atılınca 6,3 KB |
| Sazende sayfası | taksim sürerken karede ortalama 160 bin, makam değişirken 1,5 milyon komut; 10 265 harf, sıkışınca 2,8 KB |

Seste:

| | |
|---|---|
| akort | kaba çargâhtan tiz hüseynîye bütün komalarda sapma en çok 0,09 sent |
| taksimlerin süresi | 61 – 89 saniye |
| düzey | tepe en çok 31 924, güç −18,4 … −19,7 dB, doğru akım en çok 1,6; yumuşakça bükülen örnekler yüzde biri geçmez |
| tel | 110 Hz'lik tanbur telinde sönme süresi (60 dB) temel seste 6,5, on altıncı titreşimde 3,4 saniye |
| tayfın ağırlık merkezi | tanbur 926 Hz, ud 735 Hz |
| gövde | yayımlanmış yankılanım eğrilerinden sapma 0,9 dB; uzun süreli tayfta tanbur 2,7, ud 3,5 dB |

Müzikte, dört eski ud plağıyla (78 devir) yan yana:

| | burada | plaklarda |
|---|---|---|
| saniyede vuruş | 4,6 – 4,9 | 4,2 – 7,1 |
| iki vuruşun arası, ortanca | 149 ms | 134 – 186 ms |
| komşu iki vuruşun gürlük farkı, ortanca | ud 2,3 – 3,2 dB, tanbur 1,8 – 2,3 dB | 2,5 – 3,2 dB |
| perdenin kıvrımı | ud 6 komaya kadar | 5 – 13 komaya kadar |

En tiz ses çıkıcı ve inici-çıkıcı makamlarda taksimin ortasında (%45–53), inici hicazkârda başında
(%8) duyulur. Sınanan altmış taksimin altmışı da yedene değip durakta biter.

Ezginin perdelerde geçirdiği süre (yüzde):

| makam | en çok durulan perdeler |
|---|---|
| Rast | rast 23, nevâ 21, dügâh 13, segâh 13, çargâh 8, gerdâniye 8 |
| Uşşak | dügâh 26, nevâ 24, segâh 14, çargâh 11, rast 8 |
| Hüseynî | hüseynî 27, dügâh 18, çargâh 13, nevâ 13, acem 8, muhayyer 8 |
| Hicaz | nevâ 28, dügâh 21, hicaz 17, kürdî 9, hüseynî 8, muhayyer 7 |
| Nihavend | nevâ 26, rast 22, çargâh 12, hisar 10, gerdâniye 9, kürdî 7 |
| Kürdî | dügâh 26, nevâ 23, çargâh 21, hüseynî 7, kürdî 6, muhayyer 6 |
| Segâh | nevâ 32, segâh 29, çargâh 8, dik hisar 7 |
| Saba | çargâh 39, dügâh 16, segâh 13, sabâ 11 |
| Hüzzam | nevâ 34, segâh 24, hisar 10, gerdâniye 10, çargâh 7 |
| Hicazkâr | nevâ 26, rast 20, gerdâniye 19, çargâh 10, hisar 7 |

`sina.mjs`'nin bir de kulağı vardır: taksimi, notalarını bilmeden, yalnızca sesinden dinler ve
hangi perdelerde durulduğunu çıkarır. Örneğin uşşakta 9,0 15,0 21,9 31,0 (dügâh, segâh, çargâh,
nevâ), sabada 9,0 15,0 22,0 29,0 40,0 duyar. Duyduğu her perde, o makamın bir perdesine bir
komadan yakın olmak zorundadır; on makamın onunda da öyledir. Aynı kulak Sazende sayfasını da
dinler: rast, hicaz, saba ve hüzzamda on beşer çizgiye dokunulur. Altmış çizginin elli sekizinde
duyduğu perde, çizgininkinden en çok 0,2 koma uzaktır; ikisinde, dem telleri de çınlarken, karar
veremez (rastta kaba çargâh, hüzzamda eviç).

## Eksikler

- Kimse dinlemedi. En önemlisi bu.
- Seyir bilgisi nağmelerde ve planlarda durur. Makine kendi taksiminde bir motifi alıp sonradan
  dönüştürerek geri getirmez; bunu yalnızca okurun son sesleriyle yapar.
- Perde adlarında *nim* ve *dik* ekleri söylenmez: hicazın ikinci perdesi kitapta dik kürdî,
  burada kürdîdir. (Dik hisarla sabâ ayrı yazılır, çünkü makamı onlar ayırır.)
- Telin sertliği, parmağın tele sürtünmesi, mızrabın dönüş vuruşunun ayrı rengi yoktur.
- Çalgılar iki tanedir ve ney yoktur; yeri kâğıtta kalmadı.
- Telefonda iki çizginin arası dört milimetre kadardır; kalın bir parmak komşu perdeye basabilir.
  Dokunuşla ses arasında sistemin ses kuyruğu kadar, saniyenin onda biri gecikme vardır.
