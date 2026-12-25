# damlanın çevresinde beyaz pay
değiş("    eğer Damlalı ve Göz_y < Dip - 16: harf_bas(18, Göz_x - 5, Göz_y + 11)\n", '''    eğer Damlalı ve Göz_y < Dip - 16
        yazı(Defter, BEYAZ)                                 # damlanın çevresi boş kalsın
        döngü i = 0 .. 3: harf_bas(18, Göz_x - 6 + i, Göz_y + 11 + (i & 1))
        yazı(Defter, 0)
        harf_bas(18, Göz_x - 5, Göz_y + 11)
''')
