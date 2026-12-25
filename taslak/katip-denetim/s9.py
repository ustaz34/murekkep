S = [
('hizala A', '''    sayfayı_kaydır(Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24))
''', '''    d = Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24)
    eğer d: d += 11 - (Kaydı + d + 11) % 12                 # bütün satırlara hizalı
    sayfayı_kaydır(d)
'''),
('hizala B', '''    sayfayı_kaydır(Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24))
''', '''    d = Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24)
    sayfayı_kaydır(d)
    eğer d: Kaydı = (Kaydı + 11) / 12 * 12
'''),
('hizala D: iki kaydırma', '''    sayfayı_kaydır(Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24))
''', '''    d = Göz_y - arada(Göz_y, METİN_ÜSTÜ + 12, Dip - 24)
    sayfayı_kaydır(d)
    eğer d: sayfayı_kaydır(11 - (Kaydı + 11) % 12)
'''),
]
