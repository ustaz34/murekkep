değiş('''        eğer kaldı: Alt = 494; yaz_harf(' ')                # son satır şeridin altında kalmasın
''', '''        eğer kaldı: yaz "\\n ",                              # son satır şeridin altında kalmasın
''')
değiş('''    metni_çiz()
    eğer Yanlış
''', '''    metni_çiz()
    eğer Damlalı
        ekrandaki(İmleç)
        yazı(Defter, BEYAZ)                                 # damlanın çevresi boş kalsın
        döngü i = 0 .. 9: harf_bas(18, Göz_x - 6 + i % 3, Göz_y + 10 + i / 3)
        yazı(Defter, 0)
        harf_bas(18, Göz_x - 5, Göz_y + 11)
    eğer Yanlış
''')
değiş('''    eğer Damlalı ve Göz_y < Dip - 16
        yazı(Defter, BEYAZ)
        döngü i = 0 .. 9: harf_bas(18, Göz_x - 6 + i % 3, Göz_y + 10 + i / 3)
        yazı(Defter, 0)
        harf_bas(18, Göz_x - 5, Göz_y + 11)
''', '')
