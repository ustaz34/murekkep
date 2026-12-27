# Katkı

Mürekkep'in gereksediği tek şey Node 22'dir; kurulacak paket yoktur.

```bash
node araclar/dene.mjs            # sistemi derler, başsız makinede açar
npm test                         # bütün sınamalar
npm run yap                      # kâğıda basılan görüntü: yapim/murekkep.img
npm run site                     # okuyucu: yapim/site/index.html
```

## Nereden başlamalı

- **Bir kâğıt bas, fotoğrafını çek.** Yazıcılar da telefonlar da birbirine benzemez. Açılmayan her
  fotoğraf, okuyucuyu iyileştirecek bir sınamadır; “Kâğıdım açılmadı” başlığıyla gönder.
- **Makineyi bildiğin bir dilde yaz.** Tarifi [`belgeler/makine.md`](belgeler/makine.md)'de, doğruluk
  sınavı `testler/uyum/` içinde. Bir öğleden sonralık iştir.
- **Bir örnek program yaz.** Birkaç ekranı geçmesin, okuması da çalışması kadar zevkli olsun.
- **Mürekkep'in içinde bir şey değiştir ve kendi kâğıdını bas.** Kâtip'te bir dosyayı aç, değiştir,
  sistemi yeniden kur, Matbaa'ya gir. Çıkan kâğıt senin sürümündür.

## Yazım

- Kaynak kod kâğıda basılıyor ve okunuyor. Kısa, açık, güzel olsun; her dosyanın başında ne işe
  yaradığı yazar.
- Adlar ve açıklamalar Türkçedir. Bir satır en çok 100 harftir.
- Kâğıtta yer dardır: `npm run yap` son satırında kaç bayt kaldığını, `node araclar/bedel.mjs`
  hangi dosyanın, hangi işin, hangi satırın kaç bayt tuttuğunu söyler.
- Derleyici iki kez yazılmıştır: `js/derleyici.js` ve `kaynak/derleyici.kalem`. İkisi aynı girdiden
  bayt bayt aynı çıktıyı üretmelidir; birini değiştiren ötekini de değiştirir, sonra ikisini rastgele
  programlarla karşılaştırır: `node testler/derleyici-bulanik.mjs 2000`, bir de `--boz 4000` ile.
- Dışarıdan kütüphane, yazı tipi, resim ya da ses eklenmez. Her şey ya burada yapılmıştır ya da
  kamu malıdır, kaynağı yazılıdır.

## Baskılar ve zeyiller

Basılmış bir baskı değiştirilmez: görüntüsü [`baski/`](baski) içinde durur, sitedeki kâğıt da odur. Ondan sonra
değişen her şey kendiliğinden bir zeyil yaprağına girer (`zeyil.pdf`). `node araclar/zeyil.mjs` son baskıdan bu
yana neyin değiştiğini söyler. Zeyil var olan dosyaları değiştirir, yeni dosya ekleyemez; o zaman yeni bir baskı
gerekir: `kaynak/matbaa.kalem` içindeki `BASKI_ADI` değişir, `npm run yap`, sonra
`node araclar/zeyil.mjs dondur "2. baskı"`.

## Değişiklik göndermek

Önce `npm test`. Davranış değiştiyse sınamasını da ekle, belgeyi de düzelt. Açıklamana ne
yaptığını değil, neden gerektiğini yaz; ne yaptığın zaten görünüyor.
