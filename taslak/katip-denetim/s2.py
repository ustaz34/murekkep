L = '''    eğer Sol > 215                                          # imlecin ya da ona en yakın satırın
        s = ekrandaki(arada(İmleç, noktadaki(0, 30), noktadaki(EN, Dip - 12)))
        n = 0
        döngü p = Satırlar .. s + 1 adım 8: n += değil p[1]
        tampona(TAMPONLAR); yaz "{n}. satır",; tampondan()
        ortala(TAMPONLAR, 3)
'''
S = [
('konum', L, '''    eğer Sol > 215                                          # imlecin ya da ona en yakın satırın
        s = ekrandaki(arada(İmleç, noktadaki(0, 30), noktadaki(EN, Dip - 12)))
        n = 0
        döngü p = Satırlar .. s + 1 adım 8: n += değil p[1]
        konum(150, 3); yaz "{n}. satır",
'''),
('konum, yorumsuz', L, '''    eğer Sol > 215
        s = ekrandaki(arada(İmleç, noktadaki(0, 30), noktadaki(EN, Dip - 12)))
        n = 0
        döngü p = Satırlar .. s + 1 adım 8: n += değil p[1]
        konum(150, 3); yaz "{n}. satır",
'''),
('konum, yalnız imleç', L, '''    eğer Sol > 215
        n = 0
        döngü p = Satırlar .. ekrandaki(İmleç) + 1 adım 8: n += değil p[1]
        konum(150, 3); yaz "{n}. satır",
'''),
('üstteki satır', L, '''    eğer Sol > 215
        n = 0
        döngü p = Satırlar .. ekrandaki(noktadaki(0, 30)) + 1 adım 8: n += değil p[1]
        konum(150, 3); yaz "{n}. satır",
'''),
('koşulsuz', L, '''    n = 0
    döngü p = Satırlar .. ekrandaki(İmleç) + 1 adım 8: n += değil p[1]
    konum(150, 3); yaz "{n}. satır",
'''),
]
