# Yaprak — baytları kâğıda yazma kuralı (sürüm 1)

Bir **yaprak**, noktalarla dolu, kartpostal boyunda bir dikdörtgendir ve yaklaşık 14 KB taşır.
Bir A4 kâğıda dört yaprak sığar (2 × 2). Mürekkep'in kâğıdında üç yaprak veri, dördüncüsü
eşliktir; herhangi biri yok olsa bilgisayar yine açılır. Bu belge yaprağı hem basacak hem de
okuyacak kişiye yeter.

## 1. Izgara

Yaprak, kare **gözelerden** oluşan bir ızgaradır. Kâğıtta bir göze 0,28 mm'dir (ölçü birimi:
1/100 mm; `ADIM = 28`). Genişlik `S = 28·m + 5`, yükseklik `T = 28·n + 5` gözedir. Olağan
boy: `m = 12, n = 16` → 341 × 453 göze → 95,48 × 126,84 mm. Gözeler sütun `x = 0..S−1`
(soldan sağa) ve satır `y = 0..T−1` (yukarıdan aşağıya) ile gösterilir. Izgaranın çevresinde
en az 4 göze boşluk bırakılır. Biçim basıldığı boydan bağımsızdır: aynı yaprak daha büyük de
basılabilir, bir ekranda da gösterilebilir (Mürekkep'in 360 × 512'lik ekranına bir yaprak,
1 göze = 1 nokta olarak sığar).

Üç tür işaret, gözelerin bir bölümünü kaplar:

- **Göz** (dört köşede). 16 × 16 gözelik köşe bölgesinin içinde, merkezi köşeden içeri doğru
  7. gözenin ortasında (yani sol üstte (7, 7) gözesi) olan iç içe üç daire: çapı 15 göze
  siyah, 75/7 göze beyaz, 45/7 göze siyah (28'lik adımda 420, 300, 180). Merkezden geçen her
  doğru üzerinde siyah–beyaz–siyah–beyaz–siyah kalınlıkları 1:1:3:1:1'dir.
- **Pul** (hizalama işareti). Merkezleri `(2 + 28i, 2 + 28j)`, `i = 0..m`, `j = 0..n`
  gözeleridir; dört köşedeki dört pul yoktur, onların yerinde gözler vardır. Bir pul 5 × 5
  gözelik bölgeyi kaplar: ortasında çapı 3 göze olan siyah bir damla, çevresi boş.
- Geri kalan bütün gözeler **veri gözesidir**; satır satır, soldan sağa, yukarıdan aşağıya
  0'dan başlayarak numaralanır. Sayıları `N` olsun.

Veri gözesinde ortaya basılmış bir **damla** 1, boşluk 0 demektir.

## 2. Damlanın çapı ve sayfanın resmi

Damlanın çapı veriyi etkilemez; okuyucu yalnızca gözenin ortasına bakar. Bu yüzden çap,
sayfada bir **resim** göstermek için kullanılır: resmin koyu olduğu yerde damla büyür, açık
olduğu yerde küçülür: çap 0,66 göze ile 1,25 göze arasında değişir. 28'lik adımda
`çap = 18 + ⌊17 · koyuluk / 255⌋` (1/100 mm; koyuluk 0..255). Yaprak hem veri taşır hem de
bir gravürdür; kâğıttaki dört yaprak birlikte tek bir resim oluşturur.

## 3. Künye

Künye 16 bayttır:

| bayt | içerik |
|---|---|
| 0–1 | `4D DC` ("MÜ", Windows-1254) |
| 2 | sürüm = 1 |
| 3 | tür: 0 = açılabilir bilgisayar, 1 = ek yaprak (dosya) |
| 4 | yaprak numarası, 0'dan başlar; eşlik yaprakları sondadır |
| 5 | veri yaprağı sayısı `D` |
| 6 | eşlik yaprağı sayısı `E` (0, 1 ya da 2) |
| 7 | öbek başına onarım baytı `p` (olağan 64) |
| 8–11 | bütün verinin uzunluğu (küçük uçlu) |
| 12–15 | bütün verinin CRC-32 değeri (küçük uçlu) |

Künyeye 48 onarım baytı eklenir (Reed–Solomon, aşağıda): 64 bayt = 512 bit eder. 512 bit
sayfaya yayılır: `q = ⌊N / 512⌋` olmak üzere `k` numaralı künye biti `k·q` numaralı veri
gözesindedir. Künye maskelenmez.

## 4. Gövde

Künyeye ayrılmayan veri gözeleri sırayla gövde bitlerini taşır. Her baytın **en düşük biti
önce** (en solda) gelir.

- Gövde kapasitesi `C = ⌊(N − 512) / 8⌋` bayt, öbek sayısı `B = ⌊C / 255⌋`.
- Her öbek 255 baytlık bir Reed–Solomon sözcüğüdür: `k = 255 − p` veri baytı ve ardından
  `p` onarım baytı.
- Gövdenin `j` numaralı baytı, `j mod B` numaralı öbeğin `⌊j / B⌋` numaralı baytıdır
  (`j = 0 .. 255·B − 1`). Bunun sonucu: gövdenin ilk `k·B` baytı, yaprağın taşıdığı verinin
  ta kendisidir, sırasıyla; onarım baytları sonra gelir. Onarım matematiğini bilmeyen biri
  de temiz bir sayfayı yalnızca büyüteçle okuyabilir.
- Artan gözelere 0 bitleri yazılır (maskeleri uygulanarak).

**Maske.** Siyahla beyaz dengeli dağılsın diye gövdenin her baytı bir maske baytıyla
XOR'lanır: `s = 1206`; her bayt için `s = (s · 1103515245 + 12345) mod 2^31`, maske baytı
`= ⌊s / 65536⌋ mod 256`.

**Reed–Solomon.** GF(256), indirgeme polinomu `x^8 + x^4 + x^3 + x^2 + 1` (0x11D), üreteç
`α = 2`. Üreteç polinomu `(x − α^0)(x − α^1)…(x − α^(p−1))`. Sözcüğün ilk baytı en yüksek
dereceli katsayıdır.

## 5. Yaprakların birleşmesi

Bütün veri, her biri `k·B` baytlık `D` parçaya bölünür (son parça sıfırla tamamlanır); `i`
numaralı parça `i` numaralı yaprağa yazılır. Eşlik yaprakları parçalardan, bayt bayt
hesaplanır:

- birinci eşlik yaprağı: bütün parçaların XOR'u,
- ikinci eşlik yaprağı: GF(256)'da `Σ α^i · parça_i`.

Böylece `E` tane yaprak kaybolsa bile bütün veri geri gelir.

## 6. Okumak

1. Fotoğrafta dört gözü bul (her doğrultuda 1:1:3:1:1).
2. Dört merkezden kabaca bir izdüşüm kur; pulları tek tek arayıp yerlerini düzelt. Kâğıt
   düz durmaz, kıvrılır; pullar bu eğriliği ölçer.
3. Her gözenin ortasındaki parlaklığı ölç, çevresinin ortalamasıyla karşılaştır: koyuysa 1.
4. Künyeyi oku (sayfa ters duruyor olabilir: dört yönü dene), gövdeyi topla, maskeyi kaldır,
   öbekleri onar, yaprakları birleştir, CRC'yi denetle.
5. Tür 0 ise veriyi belleğin 0 adresine koy ve makineyi çalıştır.
