# aynı iş, tek işle: satırla() sona imleci_koy'u da alır
değiş('''    s[0] = Metin_sonu + 1
    Satır_sayısı = s - Satırlar >> 3
''', '''    s[0] = Metin_sonu + 1
    Satır_sayısı = s - Satırlar >> 3
    Seçiyor = 0
    Yanlış = 0
    imleci_koy(İmleç)
''')
değiş('''    Metin_sonu += n - eski
    satırla()
    Seçiyor = 0
    Yanlış = 0
    imleci_koy(p + n)
    Kirli = Zaman
''', '''    Metin_sonu += n - eski
    İmleç = p + n
    Kirli = Zaman
''')
değiş('''    yerine_koy(p, eski, m, n)
    Son_yer = İmleç
''', '''    yerine_koy(p, eski, m, n)
    satırla()
    Son_yer = İmleç
''')
değiş('''        yerine_koy(r[1], r[3], r + 20, r[2])
        eğer değil r[4]: çık
''', '''        yerine_koy(r[1], r[3], r + 20, r[2])
        eğer değil r[4]: çık
    satırla()
''')
değiş('''        yerine_koy(r[1], r[2], r + 20 + r[2], r[3])
        Geri += r[0]
        eğer değil Geri[4]: çık
''', '''        yerine_koy(r[1], r[2], r + 20 + r[2], r[3])
        Geri += r[0]
        eğer değil Geri[4]: çık
    satırla()
''')
değiş('''    yerine_koy(Metin, 0, d[D_METİN], küçüğü(d[D_BOY], Sınır))
    imleci_koy(Metin)
''', '''    yerine_koy(Metin, 0, d[D_METİN], küçüğü(d[D_BOY], Sınır))
    İmleç = Metin
    satırla()
''')
