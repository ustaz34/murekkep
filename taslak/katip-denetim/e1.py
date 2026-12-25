# Dokunuş tek değişken: Tutulan kalkar
değiş('''sabit ÇUBUKTA = 1, DAMLADA = 2                              # parmağın tuttuğu yer
''', '''sabit DOKUNDU = 1, KAYDIRIYOR = 2, ÇUBUKTA = 3, DAMLADA = 4      # Dokunuş: parmağın yaptığı
''')
değiş('''# yavaşlayıp durur. Dokunuş: 0 bu sayfada başlamadı, 1 bir yere dokunuyor, 2 sayfayı sürüklüyor.
iş süzülüş()
    eğer Dokundu: Dokunuş = 1 + (Hız != 0); Hız = 0; Önceki_y = Py
    eğer değil (Tutuyor | Kalktı): Dokunuş = 0
    d = Önceki_y - Py
    eğer Dokunuş == 2 veya Dokunuş ve mutlak(d) > 5
        Dokunuş = 2
''', '''# yavaşlayıp durur. Başka bir sayfada başlayan dokunuş burada sayılmaz.
iş süzülüş()
    eğer Dokundu: Dokunuş = DOKUNDU + (Hız != 0); Hız = 0; Önceki_y = Py
    eğer değil (Tutuyor | Kalktı): Dokunuş = 0
    d = Önceki_y - Py
    eğer Dokunuş == KAYDIRIYOR veya Dokunuş == DOKUNDU ve mutlak(d) > 5
        Dokunuş = KAYDIRIYOR
''')
a = m.index('# Parmak çubuktaki düğmelere basar'); b = m.index('# ---------------------------------------------------------------- düzenleyici')
m = m[:a] + '''# Parmak çubuktaki düğmelere basar, sayfayı kaydırır, imleci koyar, imlecin ucundaki damlayı
# taşır. Uzun basınca oradaki sözcük, sözcük yoksa satır seçilir; damla parmağın ucuna gelir.
iş damlayı_tut()
    Dokunuş = DAMLADA
    Damlalı = 1
    ekrandaki(İmleç)
    Tut_x = Göz_x - Px
    Tut_y = Göz_y + 6 - Py
iş parmağı_izle()
    eğer Dokundu ve Py >= Görünen: klavyeyi_aç(0); Dokundu = 0      # okur ekran klavyesini indirmiş
    d = süzülüş()
    eğer d: sayfayı_kaydır(d)
    p = noktadaki(Px, Py)
    i = -1
    eğer Py >= Görünen - ÇUBUK_BOYU: i = Px / 40
    eğer Dokundu
        Tutuş = Zaman
        eğer i >= 0: Dokunuş = ÇUBUKTA
        ekrandaki(İmleç)
        eğer Damlalı ve üstünde(Göz_x - 14, Göz_y + 5, 28, 26): damlayı_tut()
    eğer Dokunuş == ÇUBUKTA
        eğer i != Basılan: Basılan = i; Çizilsin = 1
        eğer Kalktı: Basılan = -1; eğer i >= 0: buyruk(i)
    yoksa eğer Dokunuş == DAMLADA
        # Damlaya dokunup çekilmek, onun örttüğü yazıya dokunmaktır.
        eğer Tutuyor veya Zaman - Tutuş > 250: p = noktadaki(Px + Tut_x, Py + Tut_y)
        eğer Kalktı veya Zaman - İmleç_anı > 40: imleci_taşı(p)
    yoksa eğer Dokunuş == DOKUNDU
        eğer Kalktı
            Damlalı = 1
            imleci_koy(p)
            klavyeyi_aç(1)
        yoksa eğer Zaman - Tutuş > 400
            Çapa = p
            döngü Sınıf{Çapa{-1}}: Çapa -= 1
            döngü Sınıf{p{0}}: p += 1
            eğer Çapa == p: Çapa = satır_başı(p); p = satır_sonu(p) + 1
            imleci_taşı(p)
            damlayı_tut()

''' + m[b:]
değiş('    Basılan = -1; Tutulan = 0; Damlalı = 0; Hız = 0\n', '    Basılan = -1; Damlalı = 0; Hız = 0\n')
değiş('eğer Kalktı ve Dokunuş == 1    ', 'eğer Kalktı ve Dokunuş == DOKUNDU')
