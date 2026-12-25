# Yaprak — baytları kâğıda yazma kuralı (sürüm 1)

Bir **yaprak**, noktalarla dolu, kartpostal boyunda bir dikdörtgendir ve yaklaşık 23 KB taşır.
Bir A4 kâğıda dört yaprak sığar (2 × 2). Mürekkep'in kâğıdında üç yaprak veri, dördüncüsü
eşliktir; herhangi biri yok olsa bilgisayar yine açılır. Bu belge yaprağı hem basacak hem de
okuyacak kişiye yeter. Bütün hesaplar tam sayılarladır.

## 1. Izgara

Yaprak, kare **gözelerden** oluşan bir ızgaradır: genişliği `S = 28·m + 5`, yüksekliği
`T = 28·n + 5` göze (`m, n ≥ 2`). Gözeler sütun `x = 0..S−1` (soldan sağa) ve satır
`y = 0..T−1` (yukarıdan aşağıya) ile gösterilir. Izgaranın çevresinde en az 4 göze boşluk
bırakılır. `m` ile `n` hiçbir yere yazılmaz; okuyucu onları işaretlerin yerinden bulur.

Biçim basıldığı boydan bağımsızdır: aynı yaprak büyük de küçük de basılabilir, bir ekranda da
gösterilebilir. Mürekkep'in kullandığı boylar:

| | m × n | göze | yaprak | onarım | taşıdığı |
|---|---|---|---|---|---:|
| A4 kâğıttaki dört yaprak | 15 × 21 | 0,22 mm | 93,5 × 130,5 mm | p = 56 | 23.482 bayt |
| ekranda gösterilen yaprak | 6 × 8 | 2 nokta | 346 × 458 nokta | p = 48 | 3.519 bayt |

Üç tür göze vardır:

- **Göz.** Dört köşedeki 16 × 16 gözelik bölgeler. Merkezleri `(7, 7)`, `(S−8, 7)`, `(7, T−8)`,
  `(S−8, T−8)` gözeleridir: çapı 15 göze siyah, 75/7 göze beyaz, 45/7 göze siyah iç içe üç
  daire. Merkezden geçen her doğruda siyah–beyaz–siyah–beyaz–siyah kalınlıkları 1:1:3:1:1'dir.
- **Pul.** `x = 28i .. 28i+4`, `y = 28j .. 28j+4` (`i = 0..m`, `j = 0..n`) 5 × 5 gözelik
  bölgeler; dört köşedekiler yoktur (orada göz vardır). Ortasında, `(28i+2, 28j+2)`
  gözesinde, çapı 3 göze olan siyah bir damla vardır; çevresi boştur.
- Geri kalanlar **veri gözesidir**; satır satır, soldan sağa 0'dan başlayarak numaralanır.
  Sayıları `N = S·T − 4·256 − 25·((m+1)(n+1) − 4)`.

Veri gözesinin ortasına basılmış bir **damla** 1, boşluk 0 demektir.

## 2. Damlalar

`(x, y)` gözesinin ortası yaprağın sol üst köşesinden `x·a + ⌊a/2⌋`, `y·a + ⌊a/2⌋`
uzaklıktadır (`a`: iki göze arasındaki adım, örneğin 1/100 mm). Damlalar şu sırayla, üst üste
basılır: dört göz (sol üst, sağ üst, sol alt, sağ alt; her biri çapı `15a` siyah,
`⌊75a/7⌋` beyaz, `⌊45a/7⌋` siyah), pullar (satır satır, çap `3a`), veri damlaları (satır
satır). Beyaz damla, kâğıt renginde boyanır.

Damlanın çapı veriyi etkilemez; okuyucu gözenin ortasına bakar. Çap sayfada bir **resim**
gösterir: `çap = ⌊(18 + ⌊13·k/255⌋)·a / 28⌋`; `k`, resmin o gözedeki koyuluğudur (0 kâğıt …
255 en koyu). Kâğıttaki dört yaprak birlikte tek bir gravür olur. Bir gözeden çok taşan damla
boş komşusunu kapatır; en büyüğü bu yüzden 31/28 gözedir. Çok küçük damlalar da okumayı
zorlaştırır: resmin en açık yeri `k = 60` dolayında tutulmalıdır.

Ekranda bir göze bir (ya da tam sayı kat) pikseldir: veri gözesi 1 ise siyah; göz merkezine
`(dx, dy)` uzaklıktaki piksel `d = 196·(dx² + dy²) ≤ 2025` ya da `5625 < d ≤ 11025` ise siyah;
pulun ortasındaki 3 × 3 piksel siyah.

## 3. Künye

Künye 16 bayttır:

| bayt | içerik |
|---|---|
| 0–1 | `4D DC` ("MÜ", Windows-1254) |
| 2 | sürüm = 1 |
| 3 | tür: 0 = açılabilir bilgisayar, 1 = ek yaprak (dosya) |
| 4 | yaprak numarası `no`, 0'dan başlar; eşlik yaprakları sondadır |
| 5 | veri yaprağı sayısı `D ≥ 1` |
| 6 | eşlik yaprağı sayısı `E` (0, 1 ya da 2) |
| 7 | öbek başına onarım baytı `p` (2 … 254) |
| 8–11 | bütün verinin uzunluğu (küçük uçlu) |
| 12–15 | bütün verinin CRC-32 değeri (küçük uçlu; IEEE, `"123456789"` → `CBF43926`) |

Künyeye 48 onarım baytı eklenir (aşağıdaki Reed–Solomon, `p = 48`): 64 bayt, 512 bit.
`k` numaralı bit, `⌊k/8⌋` numaralı baytın `k mod 8` numaralı bitidir (en düşük bit önce) ve
`q = ⌊N/512⌋` olmak üzere `k·q` numaralı veri gözesine yazılır. Künye maskelenmez.

## 4. Gövde

Künyeye ayrılmayan veri gözeleri, sırayla, gövde bitlerini taşır: `i` numaralı bit, gövdenin
`⌊i/8⌋` numaralı baytının `i mod 8` numaralı bitidir.

- Gövde kapasitesi `C = ⌊(N − 512) / 8⌋` bayt, öbek sayısı `B = ⌊C / 255⌋`.
- Her öbek 255 baytlık bir Reed–Solomon sözcüğüdür: `k = 255 − p` veri baytı ve ardından `p`
  onarım baytı. Yaprağın taşıdığı veri `k·B` bayttır.
- Gövdenin `j` numaralı baytı, `j mod B` numaralı öbeğin `⌊j/B⌋` numaralı baytıdır
  (`j < 255·B`). Gövdenin ilk `k·B` baytı yaprağın verisinin ta kendisidir, sırasıyla.
- Artan gözeler (`j ≥ 255·B`) sıfır baytlarla doldurulur.

**Maske.** Gövdenin `j` numaralı baytı (artanlar dahil) `j` numaralı maske baytıyla XOR'lanır:
`s = 1206`; her bayt için `s = (s·1103515245 + 12345) mod 2^31` (32 bitte taşarak çarpıp
`0x7FFFFFFF` ile maskelemekle aynı), maske baytı `⌊s / 65536⌋ mod 256`. (1206, el-Cezerî'nin
makinelerini anlattığı kitabı bitirdiği yıldır.)

**Reed–Solomon.** GF(256), indirgeme polinomu `x^8 + x^4 + x^3 + x^2 + 1` (0x11D), `α = 2`.
Üreteç `g(x) = (x − α^0)(x − α^1)…(x − α^(p−1))`. Sözcüğün ilk baytı en yüksek dereceli
katsayıdır; onarım baytları `veri(x)·x^p mod g(x)`. Denetim: `20 5B 0B 78 D1 72 DC 4D 43 40 EC
11 EC 11 EC 11` için `p = 10` onarım baytları `C4 23 27 77 EB D7 E7 E2 5D 17`.

## 5. Yaprakların birleşmesi

Bütün veri `k·B` baytlık `D` parçaya bölünür (son parça sıfırla tamamlanır); `i` numaralı
parça `no = i` yaprağına yazılır. Eşlik yaprakları (`no = D`, `D+1`) bayt bayt hesaplanır ve
öteki yapraklar gibi yazılır:

- birinci eşlik yaprağı: bütün parçaların XOR'u,
- ikinci eşlik yaprağı: GF(256)'da `Σ α^i · parça_i`.

Hepsinin künyesi aynıdır, yalnız `no` değişir. `E` tane yaprak (ya da her öbek sırasında `E`
öbek) yitse bile bütün veri geri gelir; CRC bütün verinin doğruluğunu denetler.

## 6. Okumak

1. Fotoğrafta gözleri bul (her doğrultuda 1:1:3:1:1).
2. Gözlerden kabaca bir izdüşüm kur; pulları tek tek arayıp yerlerini düzelt. Kâğıt düz
   durmaz, kıvrılır; pullar bu eğriliği ölçer. `m`, `n` pul sayısından çıkar.
3. Her gözenin ortasındaki parlaklığı çevresiyle karşılaştır: koyuysa 1.
4. Künyeyi oku (yaprak ters ya da aynalanmış olabilir: sekiz yönü dene), gövdeyi topla,
   maskeyi kaldır, öbekleri onar, yaprakları birleştir, CRC'yi denetle.
5. Tür 0 ise veriyi belleğin 0 adresine koy ve makineyi çalıştır.

Mürekkep'in okuyucusu (`js/yaprak-oku.js`) bu adımları bulanık, eğik, kıvrık, lekeli
fotoğraflar için genişletir: bulanıklığı geri alan süzgeci her fotoğrafta künyeden öğrenir,
damlaların boyunu kestirir, çözülen öbeklerin bitleriyle kalanları yeniden kestirir.
