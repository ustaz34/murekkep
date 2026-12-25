# Uyum sınaması

`belgeler/makine.md` bir makineyi baştan yazmaya yeter mi? Buradaki 296 küçük program bunu sınar:
Mürekkep makinesini hangi dilde yazarsanız yazın, hepsini tek bit şaşmadan yürütmelidir.

```
node testler/uyum/kostur.mjs                 depodaki bütün makineler (makine/)
node testler/uyum/kostur.mjs go lua          yalnızca bunlar
node testler/uyum/kostur.mjs -- ./makinem    sizinki
```

Makineniz yanılırsa koşturucu, yanlışın başladığı ilk komutu bulur; o komutu, yazmaçları ve doğru
sonucu gösterir.

## Sözleşme

```
makinem --uyum <görüntü> <sınır> [<görüntü> <sınır> …]
```

Her görüntü sıfırlanmış bir makinede 0 adresine konur, en çok `sınır` komut yürütülür, sonra tek satır
yazılır:

```
durdu 1304 7725a25a e2054b42 540 0
```

| | |
|---|---|
| neden | makine kendisi durduysa `durdu`, sınır dolduysa `doldu` |
| komut | yürütülen komut sayısı; durduran komut da sayılır |
| bellek | belleğin (8.388.608 bayt) CRC-32'si, 8 küçük harfli onaltılık basamak |
| yazmaç | bütün yazmaçların CRC-32'si: 65.536 sözcük, küçük uçlu, 262.144 bayt |
| pc | bayt adresi |
| f | |

CRC-32, zip ile PNG'nin kullandığıdır (`0xEDB88320`; "123456789" için `cbf43926`).

Makine durduğunda: `pc` durduran komuttan sonrakini gösterir ve `AYGIT 0` yazmaçlara dokunmaz. Yığın boşken
`DÖN`, `r[0]`a yanıtını yazıp öyle durur. Kesme adresi yokken taşan bir `ÇAĞIR`, `pc` ile `f`yi
değiştirmiş olarak durur.

## Aygıtlar

Sonuç her yerde aynı çıksın diye dış dünya da bellidir: olay yoktur, her kare 20 milisaniye sürer. `kare`,
o ana kadar `EKRAN`a kaç kez sorulduğudur.

| c | aygıt | yanıt |
|---:|---|---|
| 0 | DUR | makine durur |
| 1 | EKRAN | `kare` bir artar, beklemeden `20 · kare` |
| 2 | SAAT | 0: `20 · kare`; 1: 19.659 (29 Ekim 2023); 2: `43.200.000 + 20 · kare`; ötekiler 0 |
| 7 | SAKLA | `s₁ > 0` ise baytlar bir kenara konur (dosyaya yazılmaz); 0 |
| 8 | GETİR | saklananın başından en çok `s₁` bayt belleğe konur; konan bayt sayısı |
| 9 | KLAVYE | 512 |
| 10 | GÜNLÜK | harf yan çıktıya (stderr) yazılır; 0 |
| öteki | | hiçbir şey olmaz; 0 |

## İkinci sözleşme

```
makinem <görüntü> --kare <N> --cikti <ekran.pbm>
```

Aynı aygıtlarla, `EKRAN`a N'inci kez sorulana kadar yürütür; o an gösterilen resmi 360 × 512'lik ikili PBM
(`P4`) olarak yazar; belleğin sonunu aşan satırlar boştur. Böylece bütün sistem de sınanabilir: `node araclar/yap.mjs --ham` ile üretilen
`yapim/ham.img` her makinede aynı sayfayı göstermelidir.

## Sınamalar

`beklenen.txt` her sınamanın adını, sınırını ve beklenen yanıtını tutar; görüntüler depoda durmaz, her
koşuda yeniden üretilir.

- **40 öbek** (`obekler.mjs`): komut komut bütün uç durumlar. Taşan toplamlar, 0'a ve −1'e bölme, 32'den
  büyük ve eksi kaydırmalar, belleğin sonundan başına dönen adresler, çakışan kopyalar, sıfır, eksi ve
  taşan uzunluklar, boş yığın, dolan yığın, kesmeler, bilinmeyen aygıtlar.
- **256 rastgele program** (`rastgele.mjs`): 224'ü anlamlı parçalardan dokunmuştur, 32'si düpedüz rastgele
  bayttır. Tohum sınamanın adındadır.

```
node testler/uyum/uret.mjs --metin kesir     bir sınamanın programını okunur biçimde gösterir
node testler/uyum/uret.mjs --yeni            tarif değişirse: beklenen.txt'yi yeniden yazar
```

Beklenen yanıtları `js/makine.js` verir. O yanılırsa öteki diller ona uymaz: durduğunda `f`yi eski hâliyle
bırakan bir yanlışı böyle bulundu.
