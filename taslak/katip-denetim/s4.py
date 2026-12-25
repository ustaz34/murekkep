S = [
('düz_yazı ilk değeri', "    q = p\n    düz_yazı = 0\n", "    q = p; düz_yazı = 0\n"),
('Tohum', "        Tohum += Zaman\n", ""),
('dön neden', "    eğer değil Açılan{0}: dön neden\n", "    eğer değil Açılan{0}: dön 0\n"),
('gösterim', "        eğer kaldı: yaz \"\\n \",                              # son satır şeridin altında kalmasın\n", "        eğer kaldı: yaz \"\\n \",                              # son satır şeridin üstüne çıksın\n"),
('süzülüş yorumu', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur. Başka bir
# sayfada başlayan dokunuş sayılmaz.
''', '''# Sayfanın bu karede kaç nokta kayacağı: parmak kalkınca süzülür, yavaşlayıp durur.
'''),
('sorulan', '''# Seçili sözü, seçim yoksa okurun yazdığını arar: önce imleçten sonra, sonra baştan.
''', '''# Seçili sözü, seçim yoksa okurun yazdığını arar: imleçten sonra, bulamazsa baştan.
'''),
('silinen yorumu', '''# Silinecek dosyanın önce üstü çizilir, bir daha istenirse silinir.
''', ''),
('kes', 'iş seçileni_kes(): seçileni_kopyala(); değiştir("", 0)', 'iş seçileni_kes(): seçileni_kopyala(); harf_sil(0)'),
('uzun metin: tür', "    eğer d ve değil (d[D_TÜR] & 5) veya aynı(Açılan, \"açılış\"): yanlış = sistemi_dene()\n", "    eğer d ve değil (d[D_TÜR] & 5): yanlış = sistemi_dene()\n"),
('Kirli kısa', '''    eğer değil Kirli: dön
    Kirli = 0
    Çizilsin = 1
''', '''    eğer değil Kirli: dön
    Çizilsin = Kirli
    Kirli = 0
'''),
]
