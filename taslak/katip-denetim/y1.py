değiş('''# Metin bellekte tek parçadır, iki ucunda birer 0 ya da satır sonu durur. Her değişiklikten sonra
# yeniden satırlara bölünür; ekrandaki her yer Satırlar tablosundan bulunur.
''', '''# Metin bellekte tek parçadır, iki ucunda birer 0 ya da satır sonu durur. Her değişiklikten sonra
# yeniden satırlara bölünür; ekrandaki her yer Satırlar tablosundan bulunur.
''')
değiş('# düzenlenen dosyanın adı; düzenleyici kapalıyken boş', '# düzenlenen dosya; düzenleyici kapalıyken boş')
değiş('# Çubuğun düğmeleri; ¹ ve kırılan satırın devamı', '# Çubuğun simgeleri, ¹, kırılan satırın devamı')
değiş('''# Satırlar tablosu: her satırın metindeki yeri ve kaç harf içeriden başladığı. Sığmayan satır
# sonundaki açıklamadan, yoksa bir boşluğundan kırılır; yalnız devamı içeriden başlar.
''', '''# Satırlar tablosu: her satırın metindeki yeri, kaç harf içeriden başladığı. Sığmayan satır
# sonundaki açıklamadan ya da bir boşluğundan kırılır; yalnız devamı içeriden başlar.
''')
değiş('# Metindeki bir yerin ekrandaki yerini (Göz_x, Göz_y) bulur; tablodaki satırını döndürür.', '# Metindeki yerin ekrandaki yerini (Göz_x, Göz_y) bulur, tablodaki satırını döndürür.')
değiş('# Ekrandaki bir noktaya en yakın harfin metindeki yeri', '# Tersi: ekrandaki noktaya en yakın harf')
değiş('# İmleci taşır, sayfayı o görünecek kadar kaydırır. Seçim, İmleç ile Çapa arasındadır.', '# Sayfa, imleç görünecek kadar kayar. Seçim, İmleç ile Çapa arasındadır.')
değiş('# Üst ya da alt satıra geçer; kısa satırlarda sütununu unutmaz.', '# Kısa satırlardan geçerken sütununu unutmaz.')
değiş('''# p'deki "eski" harfin yerine m'deki n harfi koyar.
''', '')
değiş('''# Seçili harflerin yerine m'deki n harfi koyar. Geçmiş'e bir kayıt düşer: boyu, yeri, silinen ve
# konan harf sayısı, öncekine bağlı mı, silinenler, konanlar, yine boyu. Bir sözcüğün harfleri,
# yapıştırılan metnin parçaları birbirine bağlanır, birlikte geri alınır.
''', '''# Seçili harflerin yerine m'deki n harfi koyar, Geçmiş'e bir kayıt düşer: boyu, yeri, silinen ve
# konan harf sayısı, öncekine bağlı mı, silinenler, konanlar, yine boyu. Bir sözcüğün harfleri,
# yapıştırılan bir metnin parçaları bağlıdır, birlikte geri alınır.
''')
değiş('''# m metninin p ile son arasındaki ilk yeri; yoksa 0. "tam" ise iki yanında harf olmamalı.
''', '''# p ile son arasında m metnini arar; yoksa 0. "tam" ise iki yanında harf olmamalı.
''')
değiş('# p ile son arası derleyicinin bir anahtar sözcüğüyse onun numarası, değilse 0', '# p ile son arası bir anahtar sözcükse numarası, değilse 0')
değiş('''# p'deki sözcüğün sonu. Biçimi, nasıl dizileceğidir: açıklamalar eğik, metinlerin altı noktalı,
# anahtar sözcükler kalın. Kapanmayan ' düz yazıdadır.
''', '''# p'deki sözcüğün sonu. Biçimi, nasıl dizileceğidir: açıklamalar eğik, metinlerin altı noktalı,
# anahtar sözcükler kalın. Kapanmayan ' kesme işaretidir.
''')
değiş('# Yeni satır üsttekinin girintisiyle, üstteki blok açıyorsa dört boşluk daha içeriden başlar.', '# Yeni satır üsttekinin girintisiyle, o blok açıyorsa dört boşluk daha içeriden başlar.')
değiş('# Sayfanın altına bir not düşer; tek satıra sığmayanı bir boşluğundan böler.', '# Sayfanın altına bir not düşer; sığmazsa iki satıra böler.')
değiş('# sayfanın sıradaki satırı', '# satır bitti')
değiş('''# Program sistemin üstüne derlenir, onun her şeyini değiştirebilir. Bu yüzden önce ekran dışında
# bütün bellek saklanır, sonra geri konur.
''', '''# Program sistemin her şeyini değiştirebilir: önce ekran dışında bütün bellek saklanır, sonra
# geri konur.
''')
değiş('# programın açtığı sayfalar anıyı ezmesin', '# açılan sayfalar anıyı ezmesin')
değiş('''    kopyala(0, a, EKRAN)                                    # Taban da eski değerini alır
''', '''    kopyala(0, a, EKRAN)
''')
değiş('''# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'deki metnin kaçıncı harfinde olduğunu
# döndürür. Derleyici bir adı ancak ardını okuyunca beğenmeyebilir; ad geriye doğru aranır.
''', '''# Derleyicinin bulduğu yanlışı TAMPONLAR'a yazar, m'den kaç harf ötede olduğunu döndürür.
# Derleyici, beğenmediği adı geçmiş olabilir; ad geriye doğru aranır.
''')
değiş('''# Metni derleyip çalıştırır, sonra her şeyi eski hâline getirir. Metinde yanlış varsa yerini,
# yoksa -1 döndürür.
''', '''# Metni derleyip çalıştırır, sonra her şeyi eski hâline getirir. Yanlışın yerini, yoksa -1 döndürür.
''')
değiş('''        # yeni bir dokunuş ya da tuş beklenir; oyundan basılı kalmış ok tuşları sayılmaz
        yazı(Defter, EĞİK)
''', '''        yazı(Defter, EĞİK)                                  # oyundan basılı kalmış oklar sayılmaz
''')
değiş('# Çalışan iş yarıda kesilince kesildi() yığını boşaltıp buraya gelir.', '# kesildi() yığını boşaltıp buraya gelir.')
değiş('# Sistemin dolaptaki son hâlini boş bir yere derleyip dener; çalışan sisteme dokunmaz.', '# Sistemin dolaptaki hâlini boş bir yere derleyip dener.')
değiş('# Kopyalanan parça "pano" adlı bir dosya olur; başka bir yazıya, başka bir gün de yapıştırılır.', '# Kopyalanan parça "pano" adlı bir dosya olur; başka yazıya, başka gün de yapıştırılır.')
değiş('# Seçili sözü, seçim yoksa okurun yazdığını arar: önce imleçten sonra, sonra baştan.', '# Seçili sözü, seçim yoksa okurun yazdığını arar: önce imleçten sonra, sonra baştan.')
değiş('# Çubuktaki düğmelerin adları, denetim tuşuyla birlikte basılan harfleri, işleri', '# Düğmelerin adları, denetim tuşuyla basılan harfleri, işleri')
değiş('# Bir karede gelen harfler topluca konur: birden çoksa dışarıdan yapıştırılıyordur.', '# Bir karede biriken harfler topluca konur; dışarıdan yapıştırılan metin böyle yetişir.')
değiş('''# Parmağın sürüklediği sayfanın bu karede kaç nokta kayacağı; parmak kalkınca sayfa süzülür,
# yavaşlayıp durur. Başka sayfada başlayan dokunuş sayılmaz.
''', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur. Başka bir
# sayfada başlayan dokunuş sayılmaz.
''')
değiş('''# Damla, imlecin ucunda durur; parmak imleci onunla taşır.
''', '''# İmlecin ucundaki damla, parmakla onu taşır.
''')
değiş('''        # Damlaya dokunup çekilmek, onun örttüğü yazıya dokunmaktır.
''', '''        # damlaya vurmak, örttüğü yazıya dokunmaktır
''')
değiş('# Çalışan iş yarıda kesilince buraya yeniden girilir; bütün durumu bu yüzden geneldedir.', '# DUR tuşu buraya yeniden girer; bütün durumu bu yüzden geneldedir.')
değiş('# metin en çok kaç harf olabilir', '# en çok bu kadar harf')
değiş('''# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni" satırını (3) ve dosyaları dizer. "ad" adlı
# dosyanın satırını döndürür.
''', '''# Dizin'e bölüm başlıklarını (0, 1, 2), "yeni"yi (3) ve dosyaları dizer; "ad"ın yerini döndürür.
''')
değiş('# sığmayan satırlar sayfayı kaydırmasın', '# yazı sayfayı kaydırmasın')
değiş('# Silinecek dosyanın önce üstü çizilir; bir daha istenirse silinir, başka bir şey yapılırsa kalır.', '# Silinecek dosyanın önce üstü çizilir, bir daha istenirse silinir.')
