E = '''    Klavye = açık
    y = aygıt(9, açık)
    Dip += y - Görünen
    Görünen = y
    imleci_taşı(İmleç)
'''
S = [
('A', E, '''    Klavye = açık
    Çizilsin = 1
    y = aygıt(9, açık)
    Dip += y - Görünen
    eğer y != Görünen: Görünen = y; imleci_taşı(İmleç)
'''),
('B', E, '''    Klavye = açık
    Çizilsin = 1
    d = aygıt(9, açık) - Görünen
    Dip += d
    Görünen += d
    eğer d: imleci_taşı(İmleç)
'''),
('C: yalnız koşul', E, '''    Klavye = açık
    y = aygıt(9, açık)
    Dip += y - Görünen
    eğer y != Görünen: Görünen = y; imleci_taşı(İmleç)
'''),
]
