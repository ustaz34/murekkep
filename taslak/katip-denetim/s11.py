S = [
('iki ad', '''    eğer d ve değil (d[D_TÜR] & 5) veya aynı(Açılan, "açılış"): yanlış = sistemi_dene()
''', '''    eğer d ve değil (d[D_TÜR] & 5) veya aynı(Açılan, "açılış") veya aynı(Açılan, "tohum"): yanlış = sistemi_dene()
'''),
('metinde_bul', '''    eğer d ve değil (d[D_TÜR] & 5) veya aynı(Açılan, "açılış"): yanlış = sistemi_dene()
''', '''    eğer d ve değil (d[D_TÜR] & 5) veya metinde_bul("tohum açılış", TAMPONLAR, Açılan, 1): yanlış = sistemi_dene()
'''),
('açılışsız', '''    eğer d ve değil (d[D_TÜR] & 5) veya aynı(Açılan, "açılış"): yanlış = sistemi_dene()
''', '''    eğer d ve değil (d[D_TÜR] & 5): yanlış = sistemi_dene()
'''),
]
