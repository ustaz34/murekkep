S = [
('süzülüş açıklaması', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur. Başka bir
# sayfada başlayan dokunuş sayılmaz.
''', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur.
'''),
('süzülüş açıklaması 2', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur. Başka bir
# sayfada başlayan dokunuş sayılmaz.
''', '''# Sayfanın bu karede kaç nokta kayacağı; parmak kalkınca süzülür. Başka sayfada başlayan
# dokunuş sayılmaz.
'''),
('dizin açıklaması', '''# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni"yi (3) ve dosyaları dizer; "ad"ın yerini döndürür.
''', '''# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni"yi (3) ve dosyaları dizer; ad'ın yerini döndürür.
'''),
('dizin açıklaması 2', '''# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni"yi (3) ve dosyaları dizer; "ad"ın yerini döndürür.
''', '''# Dizin'e başlıkları (0, 1, 2), "yeni"yi (3) ve dosyaları dizer; adın yerini döndürür.
'''),
('anahtar açıklaması', '''# p ile son arası bir anahtar sözcükse numarası, değilse 0
''', '''# p ile son arasındaki anahtar sözcüğün numarası, yoksa 0
'''),
('damla açıklaması', '''        # damlaya vurmak, örttüğü yazıya dokunmaktır
''', '''        # damlaya vurmak, altındaki yazıya dokunmaktır
'''),
('değiştir açıklaması', '''# Seçili harflerin yerine m'deki n harfi koyar: Geçmiş'e bir kayıt düşüp yineler. Kayıt: boyu,
# yeri, silinen ve konan harf sayısı, öncekine bağlı mı, silinenler, konanlar, yine boyu. Bir
# sözcüğün kayıtları bağlıdır, birlikte geri alınır.
''', '''# Seçili harflerin yerine m'deki n harfi koyar: Geçmiş'e bir kayıt düşüp yineler. Kayıt: boyu,
# yeri, silinen ve konan harf sayısı, öncekine bağlı mı (bir sözcüğün harfleri birlikte geri
# alınır), silinenler, konanlar, yine boyu.
'''),
('bellek doldu', '"Bellek doldu. Bir iş durmadan kendini mi çağırıyor?"', '"Bellek doldu. Bir iş kendini mi çağırıp duruyor?"'),
('bellek doldu 2', '"Bellek doldu. Bir iş durmadan kendini mi çağırıyor?"', '"Bellek doldu; bir iş kendini çağırıp duruyor olmasın?"'),
('yanlış açıklaması', '''# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'den kaç harf ötede olduğunu döndürür.
# Derleyici adı geçmiş olabilir; ad geriye doğru aranır.
''', '''# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'nin kaçıncı harfinde olduğunu döndürür.
# Derleyici adı geçmiş olabilir; ad geriye doğru aranır.
'''),
('imleç satırı açıklaması', '''    eğer Sol > 215                                          # imlecin ya da ona en yakın satırın
''', '''    eğer Sol > 215                                          # imlecin satırı, görünmüyorsa en yakını
'''),
('sözcük açıklaması', '''# p'deki sözcüğün sonu. Biçimi: açıklamalar eğik, metinlerin altı noktalı, anahtar sözcükler
# kalın. Kapanmayan ' kesme işaretidir.
''', '''# p'deki sözcüğün sonu. Biçimi: açıklama eğik, metin altı noktalı, anahtar sözcük kalın.
# Kapanmayan ' kesme işaretidir.
'''),
('yer açıklaması anı', '''    Taban = Boş                                             # açılan sayfalar anıyı ezmesin
''', '''    Taban = Boş                                             # açılan sayfa anıyı ezmesin
'''),
('kaldı açıklaması', '''        kaldı = Tuş != 27 ve değil (Tutuyor ve Py < 24)     # okur çıkmadı, kendiliğinden bitti
''', '''        kaldı = Tuş != 27 ve değil (Tutuyor ve Py < 24)     # okur çıkmadı, kendi bitti
'''),
]
