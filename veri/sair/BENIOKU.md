# Şair — mürekkepten bir beyin

Şair, **bir ek yaprağa sığan bir sinir ağıdır**: 12 724 baytlık `sair.bin` dosyası, yani
yaklaşık 100 000 bit. Kâğıtta her bit bir gözedir (damla ya da boşluk), her dört göze bir
sinaps: ağın 23 374 bağlantısının her biri yaprağın üstünde büyüteçle görülebilir. Mürekkep
makinesinde yalnızca tamsayı işlemleriyle çalışır ve mani, koşma, semai, ilahi yazar: hecesi
sayılmış, kafiyesi uymuş, sözcüklerinin %95'i gerçek Türkçe sözcük olan dörtlükler.

```
$ node sair.mjs --tohum 1
Ellerim de ben oldum
Gurbet kara bir kurdum
Kalem oldum yollarım
Basma güzeller koydum
```

(Tohum 1, seçilmemiş. Otuz seçilmemiş mani daha: [ornekler.md](ornekler.md).)

Ağa hiçbir şiir kuralı öğretilmedi; o yalnızca 2 387 halk şiiri okudu (Karacaoğlan'dan Yunus
Emre'ye, Afyon manilerinden Rumeli türkülerine). Hece ölçüsü, kafiye ve durak, ağın üstünde
çalışan küçük yazıcının kurallarıdır. Ağın kâğıda sığması için her ağırlık dört bite, yani −7 ile
7 arasında bir tamsayıya indirildi; bu sıkıştırma eğitimin içinde yapıldı, sonradan değil: ağ,
kâğıda basılacak tamsayılarla düşünmeyi öğrendi.

## Dosyalar

| Dosya | İçinde ne var |
|---|---|
| `sair.bin` | ağın kendisi: ağırlıklar, ölçekler, eğilimler, tanh / üs / log çizelgeleri (12 724 bayt) |
| `sair.mjs` | tamsayı çıkarımı ve şiir yazıcı; makineye taşınacak olan budur (bağımlılık yok) |
| `derlem.txt` | eğitim derlemi: 2 387 şiir, 23 508 dize (her şiirin kaynağı başlık satırında) |
| `KAYNAKLAR.md` | derlemin kaynakları ve neden kamu malı oldukları |
| `ornekler.md` | **seçilmemiş** örnekler: 30 mani, ayaklı maniler, koşma, semai, ilahi (tohumlarıyla) |
| `derle.py` | Vikikaynak dökümünden derlemi kuran betik |
| `egit.py` | eğitim (PyTorch); `sair.bin`'i yazar |
| `hizli_gru.c` | eğitimi hızlandıran GRU çekirdeği (isteğe bağlı) |
| `olc.mjs` | ölçümler: bit/harf, gerçek sözcük oranı, özgünlük, hız; `ornekler.md`'yi yazar |
| `ngram.py` | karşılaştırma için aynı bütçede n-gram modeli |
| `sina.py`, `sina_js.mjs` | ağın Python'da bağımsız ikinci uygulaması; JavaScript ile bit bit aynı mı? |

## Kullanım

```sh
node sair.mjs                          # bir mani
node sair.mjs --ayak kalem             # ilk dizesi "kalem" ile biten, ona kafiyeli bir mani
node sair.mjs --bicim kosma --tohum 7  # üç kıtalık koşma (11 hece), son kıtada mahlas
node sair.mjs --bicim semai            # 8 heceli koşma; --bicim ilahi: tekke ağzıyla
node sair.mjs --adet 5                 # beş mani
```

Aynı tohum her makinede, her dilde aynı şiiri verir: kayan noktalı sayı yoktur.

Kitaplık olarak:

```js
import { yukle, siir } from "./sair.mjs";
const m = yukle(new Uint8Array(await (await fetch("sair.bin")).arrayBuffer()));
const s = siir(m, { bicim: "mani", ayak: "deniz", tohum: 42 });
console.log(s.metin);          // dört dize
console.log(s.islem);          // harcanan işlem sayısı
```

## Nasıl çalışır

**Ağ.** Bir GRU: 62 gizli birim, 53 girdi, 32 çıktı. Her adımda bir harf okur, bir sonraki harfin
olasılıklarını verir. Girdiler: son harf, dizede kalan hece sayısı, dizenin kıtadaki yeri
(1.–4.) ve şiirin türü (türkü / âşık / tekke). Harfler 29 Türkçe harf, boşluk, dize sonu ve
kıta sonudur.

**Ters yazım.** Şair her dizeyi **sondan başa** yazar. Önce son sözcüğün son harfi gelir; böylece
kafiye en başta seçilir, dizenin geri kalanı ona göre doldurulur. Âşıkların "ayak açma"sı gibi:
önce ayak, sonra söz.

**Tamsayı çıkarımı.** Bütün hesap 16.16 sabit noktalı tamsayılarla yapılır: ağırlıklar −7…7,
gizli durum −65 536…65 536. Tek özel işlem `kesir(x, y) = ⌊x·y / 65 536⌋`'dır (makinenin KESİR
komutu). tanh ve σ, 129 girdilik bir çizelgeden doğrusal aradeğerle; örnekleme için 2ˣ ve
log₂ birer 33 girdilik çizelgeden. `sina.py`, ağı Python'da sıfırdan yeniden yazar ve
JavaScript'le bit bit aynı sonuç verdiğini sınar.

**Şiir yazmak.** Her dize için 8 aday üretilir, en iyisi seçilir:

- *Hece ölçüsü* (hece sayısı = ünlü sayısı): ağa her adımda kalan hece sayısı söylenir; dize
  bitmeden dize sonu, hece dolunca ünlü seçilemez. Ölçü her zaman tutar.
- *Kafiye*: mani **aaba**; koşma ve semai ilk kıtada **xaxa**, sonrakilerde **bbba** (son dizeler
  birbirine ve ilk kıtanın kafiyesine uyar: kavuşturak). Kafiyeli dizenin son hecesi ağa önceden
  verilir; ağ dizeyi ona göre kurar. Redif (sondaki aynı sözcükler) tanınır: "gelir bana / gülür
  bana" kafiyelidir, "bana / bana" değildir.
- *Durak*: 7 heceli dizede 4 + 3, 8 hecelide 4 + 4, 11 hecelide 6 + 5 (ya da 4 + 4 + 3) duraklı
  adaylar öne çıkar.
- *Ses düzeni*: sözcük ünsüz öbeğiyle başlamaz; sonunda en çok iki ünsüz olur, o da Türkçenin
  izin verdiği ikililerden biridir (dert, üst, aşk, renk…). Derlemdeki sözcüklerin %99,9'u bu
  kurallara uyar.
- *Örnekleme*: sözcüğün ilk seçilen harfi sıcaklık 1,0 ile, öbürleri 0,8 ile seçilir; en olası
  harfin onda birinden az olası harfler hiç seçilmez. Adaylar ağın kendi olasılığıyla
  (harf başına ortalama) sıralanır; durağa ve zengin kafiyeye pay, aynı sözcüğü yinelemeye ceza
  eklenir.
- *Ayak*: `--ayak söz` verilirse ilk dize bu sözle biter ve 2. ile 4. dize ona kafiyeli olur.
- *Mahlas*: koşmanın son kıtası "Mürekkep der ki" ile başlar, halk şairlerinin adını son
  kıtaya koyması gibi.

## Ölçümler

Ağın, n-gram'ın ve şiirlerin sayıları `node olc.mjs`, `python3 ngram.py` ve `python3 egit.py`
ile yeniden üretilebilir (harf / parça karşılaştırması ayrı bir deneme betiğiyle yapıldı).
Sınama kümesi: derlemin şiir adına göre ayrılmış %8'i, eğitimde aynen geçen dizeyi taşıyan kıtalar
çıkarılmış hâliyle (402 kıta, 36 302 harf). Ağ bu kıtaları hiç görmedi.

### Dil modeli: sınama kıtalarında bit/harf

Düşük daha iyidir. Bir harfi tahmin etmenin bedeli; 32 harfi eşit olasılıkla tahmin etmek 5 bit
eder.

| Model | Boyut | bit/harf |
|---|---:|---:|
| **Şair** (`sair.bin`, tamsayı çıkarım, `olc.mjs`) | **12 724 bayt** | **2,378** |
| Şair + yan bilginin bedeli¹ | 12 724 bayt | 2,448 |
| aynı mimari, yan bilgisiz (4 bit, H = 68, 20 devir)² | 12 376 bayt | 2,545 |
| harf n-gram (Kneser–Ney), bütçeye sığan en iyisi³ | 12 738 bayt | 2,947 |
| harf n-gram, 4 harflik bağlam, budamasız | 336 KB | 2,370 |
| harf n-gram, 5 harflik bağlam, budamasız | 939 KB | 2,327 |

¹ Ağ her adımda kalan hece sayısını, dizenin yerini ve şiirin türünü bilir; n-gram bilmez. Bu
bilgiyi eğitimdeki sıklıklarla kodlamanın bedeli 0,071 bit/harf'tir (`ngram.py` hesaplar). Adil
karşılaştırma için ağın sayısına eklenmiştir. ² `egit.py --bit 4 --yan-bilgi 0 --butce 12800
--devir 20`. ³ `ngram.py`:
bağlam uzunluğuna göre budama eşikleri aranır; saklama maliyeti n-gram lehine cömert hesaplanır
(girdi başına 11 bit, olasılıklar nicemlenmeden).

Yani aynı bayt bütçesinde ağ, n-gram'dan harf başına yarım bit daha iyidir; ağın 12,7 KB'ta
ulaştığı yere n-gram ancak ~340 KB ile ulaşır.

**Ağırlık biti ve gizli birim sayısı.** Her satırda ağ aynı bayt bütçesine (~12,3 KB) sığacak en
büyük H ile kuruldu; yan bilgisiz, 20 devir. İlk sütun derlemin bir önceki (%2 büyük) sürümüyle,
ilk deneme eğiticisiyle; ikinci sütun son derlemle, `egit.py --bit B --yan-bilgi 0 --butce 12800
--devir 20` ile.

| Ağırlık | H | Bağlantı | bit/harf (deneme) | bit/harf (`egit.py`) |
|---|---:|---:|---:|---:|
| 1 bit (±1): bir göze bir sinaps | 150 | 86 700 | 2,756 | |
| üçlü (−1, 0, 1) | 116 | 55 216 | 2,624 | |
| 2 bit | 102 | 44 268 | 2,593 | |
| 3 bit | 82 | 30 668 | 2,530 | 2,549 |
| **4 bit** | 68 | 22 576 | **2,527** | **2,545** |

Bir göze bir sinaps olan 1 bitlik ağ, ağırlık sayısı dört kat olduğu hâlde en kötüsüdür: bu
boyda ağın gücünü bağlantı sayısı değil, her bağlantının inceliği belirliyor. 3 ve 4 bit
başa baş. Yan bilgiyle (son derlemle, 30 devir, dosya ≤ 12 800 bayt) 4 bit açıkça önde: 4 bit
H = 62 → 2,424; 3 bit H = 74 → 2,480; girdi ağırlıkları 2 bit, öbürleri 4 bit, H = 70 → 15.
devirde 2,586 (4 bitin 2,464'üne karşı; durduruldu). Karşılaştırma için kayan noktalı (32 bit) H = 64 ağ, 98 KB ile, 20 devirde
2,375'e iner; aynı boydaki 4 bitlik ağ 2,455'e. Sıkıştırmanın bedeli ~0,08 bit/harf'tir, buna
karşılık ağ 8 kat küçülür. **Seçilen: 4 bit, H = 62, 120 devir.**

**Harf mi hece parçası mı** (eşit bütçe ~12 KB, yan bilgisiz, 30 devir): harfler (V = 32,
H = 68) 2,502; harfler + en sık 32 parça (BPE, V = 64, H = 54) 2,486; + 96 parça (V = 128,
H = 36) 2,516. 32 parça 0,016 bit kazandırıyor ama büyük sözlük çıktı katmanını şişirir ve hece
sayma, kafiye zorlama, ses kuralları harf düzeyinde çok daha yalın kalır. **Seçilen: harfler.**

### Şiirler (200 mani, tohum 1–200, öntanımlı ayarlar)

| Ölçü | Sonuç |
|---|---:|
| 7 heceli dize | %100 (kuralla) |
| aaba kafiyeli mani | %100 (kuralla) |
| 4 + 3 duraklı dize (derlemde %57) | %77,3 |
| gerçek sözcük: derlemde ya da hunspell-tr'nin çekimli biçimlerinde (4,9 milyon biçim) | %95,4 |
| gerçek sözcük: yalnızca derlemin dağarcığında | %85,7 |
| derlemden aynen alınmış dize | %0 |
| derlemle 3 sözcüklük ortak dizi taşıyan dize | %0,3 |
| derlemle ortak en uzun sözcük dizisi | 3 sözcük ("benim de bir") |
| derlemle ortak en uzun harf dizisi | 17 harf (" gidelim sevdiğim") |

Yani Şair ezberden yazmıyor: dizelerinin hiçbiri derlemde yok, ortak parçaları da kalıp sözlerden
(benim de bir, gidelim sevdiğim) öteye geçmiyor.

Aday sayısı nitelikle hız arasında seçimdir (200 mani): 6 aday %93,6 gerçek sözcük, yazılan harf
başına ~460 000 işlem; **8 aday %95,4, ~580 000**; 12 aday %96,1, ~840 000; 24 aday %97,1.
Aday çoğaldıkça sözcükler sağlamlaşır ama dağarcık daralır.

### Hız ve boyut

| | |
|---|---:|
| `sair.bin` | 12 724 bayt: ağırlıklar 11 687, ölçekler 404, eğilimler 218, çizelgeler 390, başlık 25 |
| bir harf (ağın bir adımı) | ~60 000 basit işlem⁴ |
| bir mani (4 dize × 8 aday) | ~45 milyon basit işlem; Node'da ~0,06 sn |
| yazılan harf başına (adaylarla birlikte) | ~580 000 basit işlem |

⁴ Her yükleme, çarpma, toplama, kaydırma, karşılaştırma ve çizelge okuması bir sayılır; döngü
denetimi sayılmaz (`adim` içinde sayılır, `olc.mjs` raporlar). Mürekkep makinesinde döngü
denetimiyle birlikte ağın bir adımı ~100 000 komut tutar (tahmin); saniyede 60–100 milyon
komutla bir mani ~1 saniyede yazılır.

## sair.bin biçimi (sürüm 1)

Bütün sayılar küçük uçludur.

| bayt | içerik |
|---|---|
| 0–3 | `DE 41 DD 52` ("ŞAİR", Windows-1254) |
| 4 | sürüm = 1 |
| 5, 6, 7 | H (gizli birim, 62), V (harf, 32), F (girdi öbeği, 4) |
| 8 … 8+F−1 | öbeklerin boyu: 32 (harf), 13 (kalan hece 0–12), 5 (yer 0–3, dörtlük değilse 4), 3 (tür) |
| +9 | üç ağırlık matrisinin biçimi, her biri `bit, çarpan, kaydırma`: değer = kod·çarpan − kaydırma |
| +4 | eğilim kesir bitleri (girdi 4, çıktı 3), tanh çizelgesinin adımı (2⁻⁴) ve son dizini (128) |
| … | `Wi` (3H × 53), `Wh` (3H × H), `Wo` (V × H): kodlar art arda, her matris bayta tamamlanır; baytın en düşük biti önce |
| … | ölçek kodları: 3H + 3H + V bayt; ölçek = 2^((e − 192) / 16) |
| … | eğilimler: 3H bayt (q / 16), V bayt (q / 8), işaretli |
| … | çizelgeler: tanh(k/16), k = 0…128; 2^(−k/32), k = 0…32; log₂(1 + k/32), k = 0…32; her biri 16 bit, 65 536 ile çarpılmış (en çok 65 535) |

Kapıların sırası PyTorch'unkiyle aynıdır (r, z, n):

```
r = σ(Wi_r x + Wh_r h + b_r)      z = σ(Wi_z x + Wh_z h + b_z)
n = tanh(Wi_n x + b_n + r ⊙ (Wh_n h))      h' = n + z ⊙ (h − n)
```

## Bilinen zayıflıklar

- **Anlam zayıf.** Ağ 62 gizli birimlik; sözcükleri, ekleri ve kalıp sözleri iyi bilir, iki üç
  sözcükten uzun bir söz dizimini pek tutamaz, anlamı hiç bilmez. Dizeler çoğu zaman halk
  şiirinin sesini taşıyan ama bir şey anlatmayan parçalardır ("Evlerimi besine").
- **Sözcüklerin %5'i uydurma** (güzellerdenler, dettinden). Uydurmalar çoğunlukla gerçek bir
  kökün üstüne yanlış ek dizisidir.
- **Dağarcık dar ve tekrarlı.** En sık sözcükler (ben, beni, yar, gel, eline, elinden, gönül)
  çok geçer; sıcaklığı düşürmek uydurmaları azaltır ama tekrarı artırır.
- **Kafiyeler çoğu zaman ek kafiyesidir** (-ler, -den, -ine). Halk şiirinde de yaygındır ama
  zayıftır; zengin kafiyeye küçük bir pay verilir.
- **Mahlas sonradan eklenir.** Ağ dizeyi tersinden kurduğu için "Mürekkep der ki" en son yazılır;
  ağ onu önceden bilmez, ek yeri kimi zaman aksar.
- **Ölçümün sınırları.** Sınama kümesi şiir adına göre ayrıldı ve eğitimdeki bir dizeyi aynen
  taşıyan kıtalar atıldı; yine de aynı türkünün başka adla kaydedilmiş çeşitlemeleri kalmış
  olabilir, bit/harf biraz iyimser olabilir. Model seçimi (bit sayısı, H) ayrı bir doğrulama
  kümesiyle değil bu sınama kümesiyle yapıldı. "Gerçek sözcük" ölçüsü sözlüğe bağlıdır: hunspell
  bazı uydurma ek dizilerini de kabul eder, derlemde olmayan bazı gerçek ağız biçimlerini reddeder.
- **Derlem.** Anonim türkülerin Vikikaynak'taki yazımı ağız özellikleri taşır; ölçünlü yazıma
  yaklaştırma eksiktir (gız → kız yapılır, "gidiyom" kalır). Kamu malı olmayan bir dizenin
  süzgeçlerden kaçmış olma olasılığı sıfır değildir (bkz. KAYNAKLAR.md).
- **Çizelgeler.** tanh, 2ˣ ve log₂ çizelgeleri dosyada 390 bayt tutar; makine bunları açılışta
  kendisi de hesaplayabilirdi.

## Yeniden kurmak

```sh
# 1. derlem (Vikikaynak dökümü ve hunspell-tr sözlüğü gerekir; bkz. KAYNAKLAR.md)
python3 derle.py trwikisource-20261201-pages-articles.xml.bz2 --sozluk tr_TR.dic tr_TR.aff
# 2. eğitim (PyTorch, işlemci, tek iş parçacığı; ~10–25 dakika)
python3 egit.py --bit 4 --H 62 --devir 120
# 3. ölçüm ve sınama
node olc.mjs --sozluk büyük_sözcük_listesi.txt --yaz
python3 sina.py --karsilastir
python3 ngram.py
```

Aynı makinede aynı tohumla aynı ağ çıkar. `hizli_gru.c`, `-march=native -ffast-math` ile
derlendiğinden başka bir işlemcide eğitilen ağın son basamakları biraz farklı olabilir; eğitilmiş
ağın çalışması ise (sair.mjs) her yerde bit bit aynıdır.
