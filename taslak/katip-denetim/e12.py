değiş('''        Üst = 30; Alt = 478                                 # altta şeride yer kalsın
        program()
        kaldı = Tuş != 27 ve değil (Tutuyor ve Py < 24)     # okur çıkmadı, kendiliğinden bitti
''', '''        Üst = 30; Alt = 510                                 # tam otuz satır
        program()
        kaldı = Tuş != 27 ve değil (Tutuyor ve Py < 24)     # okur çıkmadı, kendiliğinden bitti
        eğer kaldı: Alt = 494; yaz_harf(' ')                # son satır şeridin altında kalmasın
''')
değiş('''    eğer İmleç == Son_yer
        r[4] = eski + n == 1 ve (m{0} <= ' ' veya p{-1} > ' ') veya n > 1 ve Zaman - Kirli < 200
    yoksa: r[4] = 0
''', '''    r[4] = İmleç == Son_yer ve (n > 1 ve Zaman - Kirli < 200
        veya eski + n == 1 ve (m{0} <= ' ' veya p{-1} > ' '))
''')
