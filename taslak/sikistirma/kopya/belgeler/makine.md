<p align="right"><a href="en/machine.md">English</a></p>

# Mürekkep makinesi (sürüm 1)

Bu belge makinenin eksiksiz tarifidir. Burada yazandan başka kural yoktur; burada yazanı
yapan her şey bir Mürekkep makinesidir.

## Parçalar

- **Bellek:** 2²³ bayt (8 MiB), adresler 0'dan başlar. Bütün adresler mod 2²³ alınır.
  Dört baytlık sözcükler küçük uçludur (en düşük bayt önce) ve hep 4'ün katı olan adrestedir;
  adresin son iki biti yok sayılır.
- **Yazmaçlar:** 65.536 sözcüklük ayrı bir dizi ve bu dizide bir başlangıç, `f`. Aşağıda
  `r[i]`, dizinin `f + i` numaralı öğesidir.
- **Dönüş yığını:** `(pc, f)` çiftleri.
- **pc:** sıradaki komutun adresi.

Bütün sayılar 32 bittir, taşan bitler atılır; karşılaştırma, bölme, `KESİR` ve `SAĞA`
sayıları işaretli (ikiye tümler) sayar.

**Açılış.** Bellek ve yazmaçlar sıfırdır. Açılacak veri belleğe 0 adresinden başlayarak
konur; `f = 0`, `pc = 0`, yığın boştur.

## Komut

Her komut dört bayttır: `k a b c`. `k`nin düşük 5 biti komutun numarası, en yüksek biti
**sayı işareti**dir, ikisi boştur. Komut okununca `pc` 4 artar, sonra yürütülür. Kısaltmalar:

- `x = r[b]`
- `y = r[c]`; sayı işareti varsa `y = c`nin kendisi, işaretli bayt olarak (−128 … 127)
- `n = b + 256·c`, işaretli 16 bit; `u = b + 256·c`, işaretsiz

| no | ad | yaptığı |
|---:|---|---|
| 0 | AYGIT | `r[a] =` aygıt `c`nin yanıtı (soru `r[b], r[b+1], …`) |
| 1 | AL | `r[a] = n` |
| 2 | UZUN | `r[a] =` pc'deki sözcük; `pc += 4` |
| 3 | TOPLA | `r[a] = x + y` |
| 4 | ÇIKAR | `r[a] = x − y` |
| 5 | ÇARP | `r[a] = x · y` |
| 6 | BÖL | `r[a] = x / y`, sıfıra doğru kesilir; `y = 0` ise 0 |
| 7 | KALAN | `r[a] = x − y · (x / y)`; `y = 0` ise 0 |
| 8 | KESİR | `r[a] = ⌊x · y / 65536⌋`; çarpım 64 bit alınır |
| 9 | VE | `r[a] = x ∧ y` |
| 10 | VEYA | `r[a] = x ∨ y` |
| 11 | AYRI | `r[a] = x ⊕ y` |
| 12 | SOLA | `r[a] = x << (y mod 32)` |
| 13 | SAĞA | `r[a] = x >> (y mod 32)`, işaret korunur |
| 14 | İNDİR | `r[a] = x >> (y mod 32)`, soldan 0 girer |
| 15 | EŞİT | `r[a] = 1`, `x = y` ise; değilse 0 |
| 16 | KÜÇÜK | `r[a] = 1`, `x < y` ise; değilse 0 |
| 17 | ENÇOK | `r[a] = 1`, `x ≤ y` ise; değilse 0 |
| 18 | OKU | `r[a] =` `x + y` adresindeki bayt (0 … 255) |
| 19 | YAZ | `x + y` adresine `r[a]`nın düşük baytı |
| 20 | OKU4 | `r[a] =` `x + 4y` adresindeki sözcük |
| 21 | YAZ4 | `x + 4y` adresine `r[a]` |
| 22 | GENELDEN | `r[a] =` `4u` adresindeki sözcük |
| 23 | GENELE | `4u` adresine `r[a]` |
| 24 | GİT | `pc += 4n` |
| 25 | SIFIRSA | `r[a] = 0` ise `pc += 4n` |
| 26 | DOLUYSA | `r[a] ≠ 0` ise `pc += 4n` |
| 27 | ÇAĞIR | yığına `(pc, f)` koy; `f += a`; `pc = 4u` |
| 28 | ÇAĞIRT | yığına `(pc, f)` koy; `f += a`; `pc = 4 · (r[b] mod 65536)` (`b`, eski `f` ile) |
| 29 | DÖN | `r[0] = y`; yığından `(pc, f)` al; yığın boşsa dur |
| 30 | KOPYALA | `r[b]` adresinden `r[a]` adresine `r[c]` bayt; bölgeler çakışsa da doğru |
| 31 | DOLDUR | `r[a]` adresinden başlayan `r[c]` bayta `r[b]`nin düşük baytı |

`KOPYALA`, `DOLDUR` ve aygıtlarda uzunluk 0 ya da eksiyse hiçbir şey olmaz; belleğin sonunu
aşan kısım yapılmaz. (Bu komutlarda sayı işareti kullanılmaz.)

Çağıran, çağırdığı işin değerlerini `r[a], r[a+1], …` yazmaçlarına koyar; iş bunları
`r[0], r[1], …` olarak görür ve yanıtını `r[0]`a bırakır, yani çağıranın `r[a]`sına.

**Kesme.** Kullanıcı DUR tuşuna basarsa (neden 1) ya da yığın 4096 çifti veya `f` 65.024'i
aşarsa (neden 2): 4 adresindeki sözcük 0 ise makine durur; değilse yığın boşalır, `f = 0`,
`r[0] =` neden, `pc = 4 ·` (o sözcük mod 65536).

## Aygıtlar

`AYGIT a b c`: `s₀ = r[b]`, `s₁ = r[b+1]`, `s₂ = r[b+2]` soruları, `r[a]` yanıtı taşır.
Bilinmeyen aygıtın, bilinmeyen sorunun ve aşağıda yanıtı yazmayan aygıtın yanıtı 0'dır.
Yalnızca 1 ve 3 ile de her şey açılır.

| c | aygıt | yaptığı |
|---:|---|---|
| 0 | DUR | makine durur |
| 1 | EKRAN | `s₀` adresindeki resmi göster, ekranın bir sonraki tazelenmesini bekle; yanıt: açılıştan beri geçen milisaniye |
| 2 | SAAT | `s₀ = 0`: açılıştan beri milisaniye; 1: 1 Ocak 1970'ten beri gün (yerel); 2: gün içindeki milisaniye |
| 3 | OLAY | bekleyen ilk olay; yoksa 0 |
| 4 | SES | `s₀` adresindeki `s₁` ses örneğini kuyruğa ekle; yanıt: kuyrukta bekleyen örnek sayısı |
| 5 | DAMLA | kâğıtta `(s₀, s₁)` noktasına çapı `s₂` olan mürekkep damlası (birim 1/100 mm; eksi çap kâğıt rengidir); `s₂ = 0`: `s₀ × s₁` boyundaki kâğıdı çıkar |
| 6 | TARA | bir ek yaprak okut, verisini `s₀` adresine (en çok `s₁` bayt) koy; yanıt: uzunluk, vazgeçildiyse 0 |
| 7 | SAKLA | `s₀` adresindeki `s₁` baytı kalıcı olarak sakla |
| 8 | GETİR | saklananı `s₀` adresine (en çok `s₁` bayt) koy; yanıt: konan bayt sayısı |
| 9 | KLAVYE | `s₀ = 1`: ekran klavyesini aç, 0: kapa; yanıt: ekranda görünür kalan satır sayısı |
| 10 | GÜNLÜK | `s₀` harfini yan çıktıya yaz |

**Ekran** 360 × 512 noktadır, bir bit bir nokta: 1 mürekkep, 0 kâğıt. Her satır 48 bayttır
(soldaki 360 nokta görünür), toplam 24.576 bayt. Baytın en düşük biti en soldaki noktadır.

**Ses** saniyede 22.050 örnek, tek kanal; her örnek −32.768 … 32.767 arasında bir sözcüktür.

**Olay** = `tür · 2²⁴ + değer`:

| tür | olay | değer |
|---:|---|---|
| 1 | tuşa basıldı | harf |
| 2 | tuş bırakıldı | harf |
| 3, 4, 5 | parmak değdi, kaydı, kalktı | `4096 · x + y` |
| 6 | aygıt eğildi | `4096 · (sağa + 2048) + (öne + 2048)`, 1/10 derece |
| 7 | denetim tuşuyla birlikte harf | harf |

**Harfler** Windows-1254 kodlarıdır. Özel tuşlar: 1 sol, 2 sağ, 3 yukarı, 4 aşağı, 5 çalıştır,
8 geri sil, 9 sekme, 10 satır sonu, 27 çıkış, 127 ileri sil.
