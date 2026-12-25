değiş('''iş yerine_koy(p, eski, m, n)
    kopyala(p + n, p + eski, Metin_sonu + 1 - p - eski)
    kopyala(p, m, n)
    Metin_sonu += n - eski
    satırla()
    Seçiyor = 0
    Yanlış = 0
    imleci_koy(p + n)
    Kirli = Zaman
''', '''iş yerine_koy(p, eski, m, n)
    kopyala(p + n, p + eski, Metin_sonu + 1 - p - eski)
    kopyala(p, m, n)
    Metin_sonu += n - eski
    İmleç = p + n
    Kirli = Zaman

# Metin değişince bir kez
iş toparla()
    satırla()
    Seçiyor = 0
    Yanlış = 0
    imleci_koy(İmleç)
''')
değiş('''    yerine_koy(p, eski, m, n)
    Son_yer = İmleç
''', '''    yerine_koy(p, eski, m, n)
    Son_yer = İmleç
    toparla()
''')
değiş('''        yerine_koy(r[1], r[3], r + 20, r[2])
        eğer değil r[4]: çık
''', '''        yerine_koy(r[1], r[3], r + 20, r[2])
        eğer değil r[4]: çık
    toparla()
''')
değiş('''        yerine_koy(r[1], r[2], r + 20 + r[2], r[3])
        Geri += r[0]
        eğer değil Geri[4]: çık
''', '''        yerine_koy(r[1], r[2], r + 20 + r[2], r[3])
        Geri += r[0]
        eğer değil Geri[4]: çık
    toparla()
''')
değiş('''    yerine_koy(Metin, 0, d[D_METİN], küçüğü(d[D_BOY], Sınır))
    imleci_koy(Metin)
''', '''    yerine_koy(Metin, 0, d[D_METİN], küçüğü(d[D_BOY], Sınır))
    İmleç = Metin
    toparla()
''')
