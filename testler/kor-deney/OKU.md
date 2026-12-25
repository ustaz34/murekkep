# Kör deney

Kâğıdın arkasındaki tarif gerçekten yeter mi? Bunu anlamak için, makinenin hiçbir
yazılışına bakmamış bir yapay zekâ ajanına yalnız [`kaynak/tarif.txt`](../../kaynak/tarif.txt)
verildi, bir de sınamaların nasıl sorulduğunu anlatan [`OKU.md`](../uyum/OKU.md). O da bunlardan
[`makine.mjs`](makine.mjs)'yi yazdı.

İlk çalıştırışta **296 sınamanın 294'ü** geçti. Kalan ikisi onun değil, tarifin yanlışıydı: kesme
adresi `4w` diye yazılmıştı, doğrusu `4 × (w mod 65536)`. Tarif düzeltildi; `makine.mjs` o günkü
tarife göre yazıldığı gibi, iki yanlışıyla duruyor. Ajanın tahmin etmek zorunda kaldığı iki yer de
(ses örneklerinin boyu, durdurma tuşu) tarife eklendi.

```sh
node testler/uyum/kostur.mjs -- node testler/kor-deney/makine.mjs
```

Deney makineyi sınar, kâğıt okumayı değil. Bir insanla da yapılmadı; denersen
[anlat](../../../../issues/new/choose).
