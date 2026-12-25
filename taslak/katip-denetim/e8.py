# Düzenleyiciden dönünce o dosya görünsün
a = m.index('    seçili = dizini_diz(ad)\n    silinen = 0; kaydı = 0; Hız = 0\n'); b = m.index('        eğer değil istek: geç\n')
m = m[:a] + '''    seçili = dizini_diz(ad)
    silinen = 0; kaydı = 0; Hız = 0
    sayfa("Kâtip")
    Çizilsin = 1
    göster = 0
    döngü
        eğer göster: kaydı = arada(kaydı, seçili * 24 + 84 - BOY, seçili * 24 - 36)
        kaydı = arada(kaydı, 0, büyüğü(0, Dizin_n * 24 + 60 - BOY))
        eğer Çizilsin: dizini_çiz(kaydı, seçili, silinen)
        eğer değil kare(): dön
        d = süzülüş()
        kaydı += d
        istek = Tuş
        göster = Tuş == 3 veya Tuş == 4
        eğer göster: seçili = arada(seçili + Tuş * 2 - 7, 0, Dizin_n - 1)
        eğer Kalktı ve Dokunuş == DOKUNDU                   # ada dokunmak açar, sondaki im siler
            seçili = arada((Py + kaydı - 32) / 24, 0, Dizin_n - 1)
            istek = 10 - (Px > 334) * 2
        Çizilsin = d | istek
''' + m[b:]
değiş('''                Hız = 0
                Çizilsin = 1
''', '''                Hız = 0
                göster = 1
                Çizilsin = 1
''')
