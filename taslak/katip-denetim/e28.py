değiş('''    Kesilince = 0
    Açılan{0} = 0
''', '''    Kesilince = 0
''')
değiş('''    düzen()
    Boş = b
''', '''    düzen()
    Açılan{0} = 0
    Boş = b
''')
değiş('''    seçili = dizini_diz(ad)
    silinen = 0; kaydı = 0; Hız = 0
    sayfa("Kâtip")
    Çizilsin = 1
    göster = 0
''', '''    seçili = dizini_diz(Açılan)                             # DUR'dan sonra o dosyadayız
    Açılan{0} = 0
    silinen = 0; kaydı = 0; Hız = 0
    sayfa("Kâtip")
    Çizilsin = 1
    göster = 1
''')
