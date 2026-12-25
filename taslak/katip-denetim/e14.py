# Düğmeler 1'den sayılır; 0 hiçbiri
değiş('''    döngü i = 0 .. 9
        h = i ve 151 + i veya 5
        harf_bas(h, i * 40 + 20 - harf_eni(h) / 2, çubuk + 7)
        eğer i == Basılan veya i == 3 ve Seçiyor: ters_çevir(i * 40 + 4, çubuk + 3, 32, 23)
    i = Basılan
    eğer i >= 0: düğme(Buyruklar[i * 3], arada(i * 40 - 20, 4, 276), çubuk - 21, 80)
''', '''    döngü i = 1 .. 10
        h = i > 1 ve 150 + i veya 5
        harf_bas(h, i * 40 - 20 - harf_eni(h) / 2, çubuk + 7)
        eğer i == Basılan: düğme(Buyruklar[i * 3 - 3], arada(i * 40 - 60, 4, 276), çubuk - 21, 80)
        eğer i == Basılan veya i == 4 ve Seçiyor: ters_çevir(i * 40 - 36, çubuk + 3, 32, 23)
''')
değiş("iş buyruk(i): Çizilsin = 1; Buyruklar[i * 3 + 2]()", "iş buyruk(i): Çizilsin = 1; Buyruklar[i * 3 - 1]()")
değiş("        döngü i = 0 .. 9: eğer Buyruklar[i * 3 + 1] == Denetim: buyruk(i)", "        döngü i = 1 .. 10: eğer Buyruklar[i * 3 - 2] == Denetim: buyruk(i)")
değiş('''    i = -1
    eğer Py >= Görünen - ÇUBUK_BOYU: i = Px / 40
''', '''    i = (Py >= Görünen - ÇUBUK_BOYU) * (Px / 40 + 1)         # hangi düğme
''')
değiş("        eğer i >= 0: Dokunuş = ÇUBUKTA\n", "        eğer i: Dokunuş = ÇUBUKTA\n")
değiş("        eğer Kalktı: Basılan = -1; eğer i >= 0: buyruk(i)\n", "        eğer Kalktı: Basılan = 0; eğer i: buyruk(i)\n")
değiş("    Basılan = -1; Damlalı = 0; Hız = 0\n", "    Basılan = 0; Damlalı = 0; Hız = 0\n")
