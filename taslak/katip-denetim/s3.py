S = [
('tam otuz satır yorumu', "                                 # tam otuz satır", ""),
('Alt 510 satırı', "        Üst = 30; Alt = 510                                 # tam otuz satır\n", ""),
('damla çevresi yorumu', "                                 # damlanın çevresi boş kalsın", ""),
('satır bitti yorumu', "                                      # satır bitti", ""),
('blok dönüşü', '''        eğer p == q
            eğer p{-1} < 11: düz = Sınıf{p{0}} & BÜYÜK ve değil metinde_bul(p, satır_sonu(p), "=", 0)
            q = sözcük_sonu(p)
            Stil = Biçimi * (değil düz)
''', '''        eğer p{-1} < 11: düz = Sınıf{p{0}} & BÜYÜK ve değil metinde_bul(p, satır_sonu(p), "=", 0)
        eğer p == q: q = sözcük_sonu(p); Stil = Biçimi * (değil düz)
'''),
('düz: yalnız büyük harf', '''& BÜYÜK ve değil metinde_bul(p, satır_sonu(p), "=", 0)''', '''& BÜYÜK'''),
('harf_sil: taşı', '''    eğer Çapa == İmleç: Çapa = arada(İmleç + n, Metin, Metin_sonu)
''', '''    eğer Çapa == İmleç: imleci_taşı(İmleç + n)
'''),
('imleç uçsuz', '''        ters_çevir(Göz_x - 1, Göz_y, 1, 10)
        ters_çevir(Göz_x - 2, Göz_y - 1, 3, 1)
        ters_çevir(Göz_x - 2, Göz_y + 10, 3, 1)
''', '''        ters_çevir(Göz_x - 1, Göz_y - 1, 1, 12)
'''),
('Ctrl a e', '''        eğer Denetim == 'a': imleci_koy(satır_başı(İmleç))
        eğer Denetim == 'e': imleci_koy(satır_sonu(İmleç))
''', '''        eğer Denetim == 'a' veya Denetim == 'e': imleci_koy([satır_başı, satır_sonu][Denetim == 'e'](İmleç))
'''),
]
