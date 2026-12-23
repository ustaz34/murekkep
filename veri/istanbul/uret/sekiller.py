# Şekiller: gemiler, servi, ağaç, insan, Hezarfen'in gövdesi, başlık... Hepsi düzlem çizimidir.
#
# Bir şekil, art arda gelen parçalardan oluşur:
#   C(tarama, x,y, x,y, ...)      dış çizgili çokgen (y-tekdüze olmalı: her satırı bir kez keser)
#   I(tarama, x,y, ...)           çizgisiz çokgen
#   L(desen, x,y, x,y, ...)       kırık çizgi; desen 0 düz, 1 noktalı, 2 kesik
# tarama = T(yön, ton): yön 0..7 (22,5 derecelik adımlar; 0 yatay, 4 düşey), ton 0..7.
# Koordinatlar -30..60 arasındadır ve tek harfe sığar; ölçek çizerken verilir.

def T(yon, ton): return yon * 8 + ton
BEYAZ, SIYAH, YATIK, DIK = 0, 7, 0, 4
def C(t, *k): return (len(k) // 2, t, k)
def I(t, *k): return (len(k) // 2 + 30, t, k)
def L(d, *k): return (len(k) // 2 + 60, d, k)
def ayna(p): return [(n, t, tuple(-v if i % 2 == 0 else v for i, v in enumerate(k))) for n, t, k in p]
def kutu(t, x0, y0, x1, y1): return C(t, x0, y1, x1, y1, x1, y0, x0, y0)

KALYON = [  # üç direkli, demirli; birim 2 m
    L(0, 0,6, 0,34), L(0, 11,6, 11,28), L(0, -12,8, -12,24), L(0, 18,8, 29,14),
    L(1, -9,6, 0,30, 8,6), L(1, 5,6, 11,26, 28,14), L(1, -17,10, -12,22, -7,6),
    C(1, -8,27, 8,27, 7,25, -7,25), C(1, -10,17, 10,17, 9,15, -9,15), C(1, 5,23, 17,23, 16,21, 6,21),
    C(1, 4,14, 18,14, 17,12, 5,12), C(1, -17,18, -7,18, -8,16, -16,16),
    C(1, -20,7, -17,1, -13,0, 13,0, 17,2, 20,7), C(T(4,4), -21,14, -11,12, -10,6, -20,7), C(T(4,4), 9,9, 21,10, 20,7, 10,6),
    C(5, -18,2, 17,2, 13,0, -13,0), L(0, -20,7, -10,4, 18,4), L(2, -10,5, 16,5),
    C(7, 0,34, -7,33, 0,31), C(7, 11,28, 5,27, 11,26), C(7, -12,24, -18,23, -12,22), C(7, -21,20, -28,18, -21,16), L(0, -21,14, -21,20),
    L(2, -22,-1, 20,-1), L(2, -17,-3, 22,-3), L(1, -20,-5, 12,-5)]
KADIRGA = [  # kürekli, latin yelkenli; birim 2 m
    C(6, -22,3, 22,3, 18,0, -18,0), C(0, -21,3, 22,3, 21,2, -20,2), C(T(4,4), -27,8, -18,5, -18,3, -23,3), L(0, 21,3, 29,4),
    L(0, 1,3, 1,22), L(0, 14,3, 14,17), C(T(4,1), -12,28, 10,4, -13,6), C(T(4,1), 4,20, 21,4, 4,5), C(7, 1,29, -8,28, 1,26)] \
    + [L(0, u,2, u-3,-1) for u in range(-15, 18, 3)] + [L(2, -20,-2, 18,-2), L(1, -14,-4, 22,-4)]
KEMER = [  # Bozdoğan Kemeri; birim 16 m x 2 m
    C(1, -30,24, 30,24, 30,-20, -30,-20), C(T(4,5), -29,20, 29,20, 29,13, -29,13), C(T(4,6), -26,10, 26,10, 24,-20, -24,-20)]
KAYIK = [  # üç çifte kürekli; birim 1/2 m
    L(0, -14,3, -11,1), L(0, 14,3, 11,1), I(7, -12,2, 12,2, 8,0, -8,0)] \
    + [p for u in (-6, 0, 6) for p in (I(7, u,6, u+2,2, u-2,2), L(0, u,8, u+1,8), L(0, u,3, u+4,-1))] + [L(2, -9,-2, 11,-2), L(1, -11,-4, 6,-4)]
def INSAN(t): return [C(t, -3,12, 3,12, 2,8, 5,0, -5,0, -2,8), C(0, -1,15, 1,15, 1,12, -1,12),
    C(0, -2,19, 2,19, 3,17, 2,15, -2,15, -3,17), L(0, -3,12, -7,17), L(0, 3,12, 7,17)]  # kolları havada; birim 1/8 m
SANCAK = [I(7, 0,30, 1,30, 1,0, 0,0), C(5, 1,30, 17,28, 11,25, 17,22, 1,20)]
SERVI = [C(T(4,6), 0,60, 4,46, 6,30, 6,14, 4,4, 1,0, -1,0, -4,4, -6,14, -6,30, -4,46)]
AGAC = [I(7, -1,8, 1,8, 1,0, -1,0),
    C(0, 0,40, 6,38, 9,33, 8,28, 14,25, 16,18, 13,11, 7,8, 0,7, -7,8, -13,11, -16,18, -14,25, -8,28, -9,33, -6,38),
    L(0, -5,20, 0,23, 4,21), I(T(5,3), 4,30, 8,28, 14,24, 15,18, 12,11, 6,9, 4,20)]
MARTI = [L(0, -20,0, -11,8, -3,2, 0,0, 3,2, 11,8, 20,0)]
#  Hezarfen'in gövdesi, sırttan (y aşağı doğru artar; birim 1/32 m)
BEDEN = [C(7, 1,43, 7,43, 8,58, 2,58), C(7, -7,43, -1,43, -2,58, -8,58),
    C(T(4,1), -6,14, -1,14, -6,45, -18,45), C(T(4,2), 1,14, 6,14, 17,46, 6,46), C(0, -2,14, 3,14, 8,49, -6,49),
    C(T(4,2), -9,-7, 9,-7, 6,11, -6,11), L(0, -7,-7, 5,10), L(0, -8,-7, 4,10), L(0, 7,-7, -5,10), L(0, 8,-7, -4,10),
    C(7, -6,10, 6,10, 6,15, -6,15)]
BAS = [C(T(4,6), -4,9, 4,9, 4,0, -4,0), C(T(4,5), -3,-10, 3,-10, 5,-4, -5,-4),
    C(0, -4,-6, 4,-6, 8,-3, 8,1, 5,4, -5,4, -8,1, -8,-3), L(0, -7,1, 5,-5), L(0, -5,4, 8,-2)]
#  Şerefe korkuluğu (birim 6 nokta x 1 nokta; y aşağı)
def _yay(y, k): return [v for x in range(-30, 31, 6) for v in (x, y + round(x * x * k / 900))]
KORKULUK = [C(0, *_yay(0, 24), 30,60, -30,60), C(T(3,5), *_yay(17, 32), 30,60, -30,60)] \
    + [L(0, x*5, round(x*x*24/36), min(30, max(-30, x*6)), 17 + round(x*x*32/25)) for x in range(-5, 6)] \
    + [L(0, *_yay(38, 20)), L(0, *_yay(39, 20))] + [L(0, x, 18 + round(x*x*32/900), x, 38 + round(x*x*20/900)) for x in (-24, -12, 0, 12, 24)]
#  Başlık şeridi (birim 6 x 1,25) ve harfler (birim 13/16)
_ust = [(-25,11), (-20,7), (-15,4), (-10,2), (-5,0), (0,0)]
_sol = [C(T(4,2), -21,19, -29,23, -27,38, -29,56, -21,52), I(7, -21,44, -25,48, -21,52)]
_yarim = [I(0, *[v for p in reversed(_ust) for v in p], *[v for x, y in _ust for v in (x, y + 37)])]
_cizgi = [L(0, *[v for x, y in _ust for v in (x, y + d)]) for d in (0, 2, 35, 37)] + [L(0, -25,11, -25,48)]
SERIT = _sol + _yarim + _cizgi + ayna(_sol + _yarim + _cizgi)
def dik(x, k): return [I(7, x-k-4,0, x+k+4,0, x+k,3, x+k,45, x+k+4,48, x-k-4,48, x-k,45, x-k,3)] + ([I(0, x-3,4, x-1,4, x-1,44, x-3,44)] if k > 3 else [])
def kol(a, b, y): return [I(7, a,y-2, b,y-2, b,y+1, a,y+1), I(7, b,max(0,y-9), b+(-7 if b > a else 7),y, b,min(48,y+9))]
def egik(a, b, k): return [I(7, a-k,0, a+k,0, b+k,48, b-k,48)]
def ayak(a, b, y): return [I(7, a,y, b,y, b,y+3, a,y+3)]
HARFLER = {
    'H': dik(9,5) + dik(33,5) + ayak(9,33,23),
    'E': dik(9,5) + kol(9,32,2) + kol(9,26,24) + kol(9,34,46),
    'Z': egik(33,8,6) + [I(0, 32,4, 33,4, 11,44, 10,44)] + kol(34,3,2) + kol(6,38,46),
    'A': egik(21,7,2) + egik(21,35,6) + [I(0, 19,4, 20,4, 32,44, 31,44)] + ayak(11,30,31) + ayak(1,13,45) + ayak(25,43,45),
    'R': dik(9,5) + [I(7, 9,0, 24,1, 32,5, 35,13, 32,21, 24,26, 9,27), I(0, 14,3, 20,4, 25,8, 25,18, 20,23, 14,24), I(7, 14,26, 26,26, 40,48, 28,48)] + ayak(27,43,45),
    'F': dik(9,5) + kol(9,32,2) + kol(9,26,24),
    'N': dik(7,2) + dik(37,2) + egik(8,36,6) + [I(0, 7,4, 8,4, 33,44, 32,44)]}

LISTE = [KALYON, KADIRGA, KEMER, KAYIK, INSAN(7), INSAN(0), SANCAK, SERVI, AGAC, MARTI, BEDEN, BAS, KORKULUK, SERIT] + [HARFLER[h] for h in 'HEZARFN']
ADLAR = 'KALYON KADIRGA KEMER KAYIK INSAN INSAN2 SANCAK SERVI AGAC MARTI BEDEN BAS KORKULUK SERIT H E Z A R F N'.split()

def tekduze(k):  # y-tekdüze mi? çevrede y yönü en çok iki kez değişmeli
    y = k[1::2]; d = [b - a for a, b in zip(y, y[1:] + y[:1]) if b != a]
    return sum((a > 0) != (b > 0) for a, b in zip(d, d[1:] + d[:1])) <= 2

def kodla(rakam, sekil, ad=''):
    s = ''
    for n, t, k in sekil:
        assert n > 60 or tekduze(k), (ad, 'tekdüze değil', k)
        assert all(-30 <= v <= 60 for v in k), (ad, k)
        s += rakam(n) + rakam(t) + ''.join(rakam(v + 30) for v in k)
    return s
