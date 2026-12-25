değiş('''Açılan = yer(24)             # düzenlenen dosya; düzenleyici kapalıyken boş
''', '''Açılan = yer(24)             # düzenlenen dosya; düzenleyici kapalıyken boş
Son_ad = yer(24)             # dizinden en son açılan
''')
değiş('''    ad = yer(24)
    Dizin = yer(4096)
    seçili = dizini_diz(ad)
    silinen = 0; kaydı = 0; Hız = 0
    sayfa("Kâtip")
    Çizilsin = 1
    göster = 0
''', '''    Dizin = yer(4096)
    seçili = dizini_diz(Son_ad)
    silinen = 0; kaydı = 0; Hız = 0
    sayfa("Kâtip")
    Çizilsin = 1
    göster = 1
''')
değiş('''                dizini_diz(ad)
            yoksa: silinen = seçili
''', '''                dizini_diz(Son_ad)
            yoksa: silinen = seçili
''')
değiş('''            ad{0} = 0
            eğer d > 3: metin_kopyala(ad, d[D_AD])
''', '''            Son_ad{0} = 0
            eğer d > 3: metin_kopyala(Son_ad, d[D_AD])
''')
değiş('''            yoksa eğer ad{0} veya sor("Yazının adı ne olsun?", ad, 18)
                düzenle(ad)
                seçili = dizini_diz(ad)
''', '''            yoksa eğer Son_ad{0} veya sor("Yazının adı ne olsun?", Son_ad, 18)
                düzenle(Son_ad)
                seçili = dizini_diz(Son_ad)
''')
