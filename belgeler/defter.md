# Defter

Defter, Mürekkep'in işletim sistemidir: ekranı bir kâğıt, uygulamaları o kâğıdın sayfalarıdır.
Bütün kaynağı `kaynak/` dizinindedir ve her açılışta makinenin içinde yeniden derlenir. Sistemin
bütün işleri, sistemin üstünde yazılan her programdan doğrudan çağrılabilir; arada başka bir
katman yoktur.

## Bir uygulama

```
# Selam: dokunulan yere bir nokta koyar.

iş selam()
    sayfa("Selam")                      # sayfayı temizler, başlığı yazar
    yaz "Bir yere dokun."
    döngü kare()                        # her turda ekranı gösterir, olayları toplar
        eğer Tutuyor: daire(Px, Py, 3)
```

Uygulama bir **iştir**. `kare()` bir sonraki ekran karesini bekler ve okur sayfadan çıkmak
isterse (çıkış tuşu ya da sol üstteki "İçindekiler") 0 döndürür; o zaman uygulama işi biter,
aldığı bütün bellek geri alınır. Uygulama hiçbir şeyi kapatmak zorunda değildir.

## Denemek

```bash
node araclar/dene.mjs -u selam kaynak/selam.kalem "bekle 2; dokun 100 200; çek /tmp/a.png 2"
```

Sistemi derler, makineyi başsız çalıştırır, senaryoyu oynatır; `çek` ekranı PNG'ye yazar,
`ölç 60` kare başına komut sayısını ölçer (`--profil` hangi işin ne kadar tuttuğunu da söyler).
Bütün seçenekler dosyanın başında yazılıdır. **Bütçe:** 60 karelik akıcılık için kare başına en
çok 1,5 milyon komut; ağır üç boyutlu sahnelerde 3 milyon.

## Çekirdek (`cekirdek.kalem`)

| | |
|---|---|
| `yer(boy)` | `boy` baytlık, sıfırlanmış bellek (uygulama bitince kendiliğinden geri alınır; toplam 3 MB) |
| `küçüğü(a, b)` `büyüğü(a, b)` `arada(x, alt, üst)` `mutlak(x)` | |
| `uzunluk(m)` `aynı(a, b)` `metin_kopyala(hedef, m)` `sayıya(m)` | metinler 0 ile biter |
| `EN` 360 · `BOY` 512 · `ENİNE` 48 · `EKRAN` · `EKRAN_BOYU` 24576 | |
| `ARKA` | ekran boyunda boş bir yer (kopya almak, iki resim arasında geçmek için) |
| `TAMPONLAR` | küçük geçici metinler için 16 KB; kalıcı bir şey koyma |

## Sayılar (`sayilar.kalem`)

Kesirli sayılar 16.16 biçimindedir (`1.0` = 65536); çarpma `*.`, bölme `/.` ile. Tam açı 4096
birimdir. `sin(a)`, `kos(a)` kesirli sayı verir: `yarıçap *. sin(a)` tam sayıdır. Hızlı döngüde
`Sinüs[a & 4095]` doğrudan okunabilir.

| | |
|---|---|
| `rastgele(n)` | 0 … n−1 (tohumu `Tohum`) |
| `karekök(n)` `uzaklık` yok: `karekök(x*x + y*y)` | tam sayı karekök |
| `açı(dx, dy)` | yönün açısı, 0 … 4095 |
| `kesir_böl(a, b)` | `a /. b` bunu çağırır |
| `üs2(x)` (ses.kalem) | 2ˣ, ikisi de 16.16 |

## Çizim (`cizim.kalem`)

Ekran bir bitliktir; gri, nokta deseniyle olur. `ton(t)`: 0 kâğıt … 64 düz mürekkep. `Kip`:
`ÖRTER` (olağan), `EKLER`, `SİLER`, `TERS`. Çizimler `Hedef`e yapılır (olağan: `EKRAN`).

| | |
|---|---|
| `yatay(x0, x1, y)` | x1 dışta; en hızlı boyama budur |
| `kutu(x, y, g, b)` `çerçeve(x, y, g, b)` | dolu / yalnız kenar |
| `nokta(x, y)` `çizgi(x0, y0, x1, y1)` | |
| `daire(x, y, r)` `elips(x, y, rx, ry)` `çember(x, y, r)` | dolu, dolu, yalnız kenar |
| `çokgen(p, n)` | `p`: n tane (x, y) sözcük çifti; her biçimde çokgen |
| `damga(resim, enine, x, y, g, b)` | 1 bitlik resim basar (`enine`: satır baytı, 4'ün katı) |
| `sil()` `ters_çevir(x, y, g, b)` | |

Hızlı işler için satıra doğrudan yaz: `p = EKRAN + y * ENİNE`, `p[x >> 5]` sözcüğünde en düşük
bit en soldaki noktadır. `ton(t)` sonrası `Desen[y & 7]` o satırın desenidir.

## Yazı (`yazi.kalem`)

`yazı(hurufat, stil)`: hurufat `Defter` (orantılı, satır 16 nokta) ya da `Daktilo` (6 nokta eş
aralıklı, satır 12 nokta); stil 0 ya da `KALIN | EĞİK | ÇİZGİLİ | BEYAZ` (`BEYAZ`: koyu
zemine kâğıt rengi).

| | |
|---|---|
| `konum(x, y)` | yazının başlayacağı yer; `x` satır başı da olur |
| `yaz "… {sayı} … {m:metin}"` | konumdan başlar, sonunda alt satıra geçer; virgülle biterse geçmez |
| `X Y Sol Sağ Üst Alt Aralık` | kalemin ucu, sınırlar, satır yüksekliği |
| `en(m)` `ortala(m, y)` `sağa_yasla(m, x, y)` | |
| `paragraf(m, x, y, g)` | iki yana yaslı; `*eğik*`, `_kalın_`, boş satır; bittiği y'yi döndürür |
| `yaz_harf(h)` `yaz_metin(m)` `yaz_sayı(n)` | kalemin ucundan sürerek tek harf, metin, sayı yazar |
| `harf_bas(h, x, y)` | tek harf, konumu değiştirmez |
| `tampona(t)` … `tampondan()` | aradaki `yaz`lar ekrana değil `t` adresine yazar |

Biçimler: `{x:metin}`, `{x:harf}`, `{x:kesir}`, `{x:onaltılık}`, `{x:roma}`.

## Hat (`hat.kalem`)

Büyük başlıklar resim değildir: `veri/hat/hat.txt`, her harf için kalemin izleyeceği yolu tutar;
`hat` o yolu kesik uçlu bir kalemle yürür. Kalınlık harfte yazılı değildir, ucun açısından doğar.

| | |
|---|---|
| `hat(m, x, y, boy)` | metni yazar; `y` taban çizgisi, `boy` küçük harflerin yüksekliğidir (nokta) |
| `hat_yaz(m, x, y, boy, önce, süre)` | yolun yalnızca iki an arasını boyar: `süre` her karede büyütülünce yazı kalemden akar; bitince 1 döndürür |
| `Hat_eni` `Kalem_x` `Kalem_y` | son yazının eni; ucun yeri (1/256 nokta) |

Harfler `Hedef`e, o anki `Desen` ve `Kip` ile boyanır. Kodu 1 … 8 olan harfler süstür: başlık
altı, köşe, ayraç, yaprak, damla, üç nokta, lale, kırlangıç.

## Sayfa (`sayfa.kalem`)

| | |
|---|---|
| `sayfa(ad)` | temiz sayfa, başlık, çizgi; içerik y = 26'dan başlar |
| `kare()` | ekranı gösterir, olayları toplar; okur çıkmak isterse 0 |
| `Px Py Tutuyor Dokundu Kalktı` | parmağın yeri; sayfada mı, bu karede değdi mi, kalktı mı |
| `Tuş` | bu karede basılan son tuş (harf kodu; 1 sol, 2 sağ, 3 yukarı, 4 aşağı, 5 çalıştır, 8 geri sil, 10 giriş, 27 çıkış) |
| `Basılı{t}` | `t` tuşu şu anda basılı mı |
| `harf_al()` | sıradaki yazılmış harf, yoksa 0 (yazı girişi için) |
| `Denetim` | Ctrl ile basılan harf (küçük harf), yoksa 0 |
| `Zaman` `Geçen` | açılıştan beri ms; önceki kareden beri ms (en çok 100) |
| `Eğim_x` `Eğim_y` | aygıtın eğimi, 1/10 derece |
| `düğme(m, x, y, g)` | 22 nokta yüksek düğme çizer; dokunulup kaldırıldıysa ya da sekme tuşuyla seçilip giriş tuşuna basıldıysa 1. Her karede çağrılır |
| `Seçili_düğme` | sekme tuşuyla seçilmiş düğmenin sırası (1 …), yoksa 0; `sayfa()` sıfırlar |
| `üstünde(x, y, g, b)` | parmak bu kutuda mı |
| `sor(m, tampon, n)` | okurdan bir satır yazı; vazgeçerse 0 |

Okur durdurma tuşuna basınca ya da bir iş kendini sonsuza dek çağırınca makine `kesildi()` işine
atlar: yığın boşalır, okur içindekiler sayfasına döner, dolap ve sistem olduğu gibi kalır. Başka
bir programı kendi içinde çalıştıran uygulama (Kâtip böyledir) önce toparlanmak isterse
`Kesilince`ye bir iş koyar.

Hareketi kare sayısıyla değil `Geçen` ile ölç: aygıtlar 60 da, 120 de kare gösterebilir.
Her şey hem **parmakla** hem **klavyeyle** kullanılabilmelidir; hiçbir yer yalnızca klavye ya da
yalnızca fareyle gezilmemelidir. Parmak hedefleri en az 24 × 24 noktadır.

## Ses (`ses.kalem`)

`nota(perde, süre, şiddet)`: hazır çalgı; perde yarım sesin yüzde biri (orta la 6900), süre ms,
şiddet 0–100. Kendi sesini üretmek için `Çalan`a bir iş koy: `Çalan = üret` — `üret(t, n)`,
`t`den başlayan n sözcüğe −32768 … 32767 arası örnek yazar; `kare()` gerektikçe çağırır.
`sus()` susturur.

## Dolap (`dolap.kalem`)

Dosyalar adı, metni ve boyu olan kayıtlardır; klasör yoktur. `d = dosya("ad")` tablodaki satırı
(yoksa 0) verir: `d[D_METİN]` metnin adresi (sonunda 0 vardır), `d[D_BOY]` boyu, `d[D_TÜR]`
türü. `dosya_yaz(ad, metin, boy)` yazar ve kalıcı olarak saklar (ad en çok 23 harf),
`dosya_sil(ad)` siler; kâğıttan gelen bir dosyanın eski hâli geri gelir. Yazmak ve silmek
önceki `D_METİN` adreslerini geçersiz kılar.

## Birbirinin içinden

Uygulamalar da iştir; biri ötekini çağırabilir.

| | |
|---|---|
| `düzenle(ad)` | dosyayı Kâtip'te açar |
| `çalıştır(metin, uzun)` | bir programı çalışan sistemin üstüne derler, yürütür, sonra her şeyi eski hâline getirir; derlenemezse yanlışın yerini, yoksa −1 döndürür |
| `oku(ad)` | dosyayı küçük bir kitap gibi dizer: `= Ad` bölüm açar, `*eğik*`, `_kalın_`; dört boşlukla başlayan satırlar programdır |

## Yazım kuralları

Bu kaynak kâğıda basılır; yer dardır ve okurlar onu okuyacaktır.

- Her dosya, ne olduğunu anlatan kısa bir açıklamayla başlar. Açıklamalar "ne" değil "neden" ve
  "nasıl bir düşünceyle"yi söyler; kısa ve düzgün Türkçedir. Her satıra açıklama yazılmaz.
- Adlar gerçek Türkçe sözcüklerdir (`yükseklik`, `Hamle_sırası`), kısaltma uydurulmaz; ama kısa
  tutulur. Döngü sayaçları ve birkaç satır yaşayan yerel adlar tek harf olabilir.
- Satır en çok 100 harf. Girinti 4 boşluk.
- Aynı işi gören iki parça kod yazılmaz; sistemde olan iş yeniden yazılmaz.
- Kod kısa olsun: kâğıtta 1 KB kaynak kabaca 250 bayt tutar. Ama okunaklılık kısalıktan önce
  gelir: tek satıra dört deyim sıkıştırmak yer kazandırmaz, sıkıştırma onu zaten halleder.
- Büyük tablolar yerine tabloyu hesaplayan kod yazılır.
- Genel adlar bütün sistemde ortaktır. Uygulamanın genel adları başka dosyadakilerle
  çakışmamalıdır; emin değilsen uygulamanın adından bir sözcükle başlat (`Tahta`, `Tahta_sırası`).
