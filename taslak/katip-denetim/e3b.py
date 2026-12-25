değiş("    eğer Damlalı ve Göz_y < Dip - 16: harf_bas(18, Göz_x - 5, Göz_y + 11)\n", '''    eğer Damlalı ve Göz_y < Dip - 16
        yazı(Defter, BEYAZ)
        döngü i = 0 .. 9: harf_bas(18, Göz_x - 6 + i % 3, Göz_y + 10 + i / 3)
        yazı(Defter, 0)
        harf_bas(18, Göz_x - 5, Göz_y + 11)
''')
