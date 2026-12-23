# Şair — mürekkepten bir beyin

Şair, **bir ek yaprağa sığan bir sinir ağıdır**: 12 724 baytlık `sair.bin` dosyası. Kâğıda
basıldığında yaklaşık 100 000 nokta eder; her dört nokta bir sinapstır (ağırlık), yani ağın
23 374 bağlantısının her biri kâğıtta gözle görülebilir. Mürekkep makinesinde yalnızca tamsayı
işlemleriyle çalışır ve mani, koşma, semai, ilahi yazar: hecesi sayılmış, kafiyesi uymuş,
sözcüklerinin neredeyse hepsi gerçek Türkçe sözcük olan dörtlükler.

```
$ node sair.mjs --tohum 3
(örnek şiir: bkz. ornekler.md)
```

Şair'i kimse şiir kurallarıyla donatmadı; hece ölçüsü, kafiye, durak, ünlü ve ünsüz düzeni dışında
ona öğretilen tek şey 2 387 halk şiiridir (Karacaoğlan'dan Yunus Emre'ye, Afyon manilerinden
Rumeli türkülerine). Ağın kâğıda sığması için her ağırlığı dört bite, yani −7 ile 7 arasında bir
tamsayıya indirildi; bu sıkıştırma eğitimin içinde yapıldı, sonradan değil.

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

**Şiir yazmak.** Her dize için 12 aday üretilir, en iyisi seçilir:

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

Bütün sayılar `node olc.mjs`, `python3 ngram.py` ve `python3 egit.py` ile yeniden üretilebilir.
Sınama kümesi: derlemin şiir adına göre ayrılmış %8'i, eğitimde aynen geçen dizeyi taşıyan kıtalar
çıkarılmış hâliyle (402 kıta, 36 302 harf). Ağ bu kıtaları hiç görmedi.

TODO_OLCUMLER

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

TODO_ZAYIF

## Yeniden kurmak

```sh
# 1. derlem (Vikikaynak dökümü ve hunspell-tr sözlüğü gerekir; bkz. KAYNAKLAR.md)
python3 derle.py trwikisource-20261201-pages-articles.xml.bz2 --sozluk tr_TR.dic tr_TR.aff
# 2. eğitim (PyTorch, işlemci; 2 iş parçacığıyla ~15–25 dakika)
python3 egit.py --bit 4 --H 62 --devir 120
# 3. ölçüm ve sınama
node olc.mjs --sozluk büyük_sözcük_listesi.txt --yaz
python3 sina.py --karsilastir
python3 ngram.py
```
