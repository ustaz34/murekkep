#!/usr/bin/env python3
"""İstanbul verisini üretir: veri/istanbul/dunya.mjs

Girdi : NASA SRTMGL1 (1 yay saniyesi, kamu malı) yükseklik karoları
        N40E028, N40E029, N41E028, N41E029 (.hgt); klasörü ilk bağımsız değişkendir.
        Örn. https://step.esa.int/auxdata/dem/SRTMGL1/N41E028.SRTMGL1.hgt.zip
Çıktı : dunya.mjs (yalnız metin dizileri; hepsi yaklaşık 3 KB)
Gerek : numpy, scipy, pillow (yalnız geliştirirken)

Yer    : başlangıç noktası Galata Kulesi (41.02565 K, 28.97417 D); x doğu, y kuzey, metre.
Yapılar: enlem/boylamlar Wikidata'dan (CC0), ölçüler genel bilinen yapı ölçüleri.
"""
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from kiyi import SURICI, GALATA, USKUDAR

LAT0, LON0 = 41.025650, 28.974170
MX, MY = 111320 * math.cos(math.radians(41.02)), 111062
S = 20.0                                     # ara harita çözünürlüğü (m)
X0, X1, Y0, Y1 = -16000, 16000, -15700, 16000

# ---------------------------------------------------------------- 1. SRTM'yi yerel ızgaraya al
def srtm(klasor):
    A = np.zeros((7201, 7201), np.int32)
    for ad, r, c in (('N41E028', 0, 0), ('N41E029', 0, 3600), ('N40E028', 3600, 0), ('N40E029', 3600, 3600)):
        A[r:r + 3601, c:c + 3601] = np.fromfile(os.path.join(klasor, ad + '.hgt'), dtype='>i2').reshape(3601, 3601)
    return A

def ham(klasor):
    A = srtm(klasor)
    xs = np.arange(X0, X1 + 1, S); ys = np.arange(Y0, Y1 + 1, S)
    X, Y = np.meshgrid(xs, ys)
    r = (42 - (LAT0 + Y / MY)) * 3600; c = (LON0 + X / MX - 28) * 3600
    H = nd.map_coordinates(A.astype(np.float32), [r, c], order=1)
    # su: SRTM'de 0'a düzleştirilmiş büyük alanlar; merkezde elle çizilmiş 1632 kıyısı
    lab, n = nd.label(H <= 0.6); boy = nd.sum(H <= 0.6, lab, range(1, n + 1))
    deniz = np.isin(lab, 1 + np.where(boy > 3000)[0])
    def cokgen(P):
        I = Image.new('1', (len(xs), len(ys)))
        ImageDraw.Draw(I).polygon([((x - X0) / S, (y - Y0) / S) for x, y in P], fill=1)
        return np.array(I)
    kara = cokgen(SURICI) | cokgen(GALATA) | cokgen(USKUDAR)
    merkez = (X > -4600) & (X < 5000) & (Y > -4000) & (Y < 2350) & ~((X > 4100) & (Y < -3300))
    su = np.where(merkez, ~kara, deniz)
    for deger, esik in ((False, 400), (True, 4000)):      # kırıntıları sil
        k, n = nd.label(su == deger); sz = nd.sum(su == deger, k, range(1, n + 1))
        su[np.isin(k, 1 + np.where(sz < esik)[0])] = not deger
    # zemin: SRTM çatıları da görür; kentte alçak yüzdelik + yumuşatma, ~4 m yapı payı düşülür
    P = nd.percentile_filter(np.where(su, 999, np.maximum(H, 1)), 25, size=7); P[P > 900] = 1
    w = (~su).astype(np.float32)
    Z = nd.gaussian_filter(P * w, 3.5) / np.maximum(nd.gaussian_filter(w, 3.5), 1e-3) - 4
    Z = np.maximum(Z, 1.5)
    yuksek = nd.gaussian_filter(H, 2.0)                    # kır tepelerinde (Çamlıca) doruğu koru
    t = np.clip((yuksek - 110) / 40, 0, 1)
    return su, Z * (1 - t) + (yuksek + 8) * t

# ---------------------------------------------------------------- 2. ızgara: karada yükseklik, suda kıyıya uzaklık
XL = [-15500, -11000, -7600, -5800, -4700, -4000, -3500, -3100, -2750, -2400, -2100, -1800, -1500, -1250, -1000, -750, -500, -250, 0, 250,
      500, 750, 950, 1150, 1400, 1700, 2000, 2350, 2650, 2900, 3150, 3400, 3650, 3950, 4250, 4600, 5000, 5400, 5900, 6500, 7100, 7700, 8300, 9200, 11000, 15500]
YL = [-15500, -11000, -7600, -6300, -5800, -5300, -4800, -4300, -3800, -3400, -3000, -2700, -2450, -2200, -1950, -1700, -1450, -1200, -950, -750,
      -500, -250, 0, 250, 500, 750, 1050, 1400, 1750, 2100, 2500, 3000, 3600, 4400, 5400, 6600, 8200, 11000, 15500]
# 8 su + 36 kara basamağı; açıktan koyuya, böylece kaynaktaki harita bir kabartma resmi gibi okunur
ALFABE = " .,'`:;~" + "-_^!i1l|/)rtjvcxsunzoea2wk5S6hbdpqm8"

def kod(h):  return max(1, min(36, round(h / 4) if h <= 96 else round(24 + (h - 96) / 16)))
def coz(k):  return k * 4 if k <= 24 else 96 + (k - 24) * 16

def izgara(su, Z):
    def ix(x, y): return np.clip(np.rint((np.asarray(y) - Y0) / S).astype(int), 0, su.shape[0] - 1), np.clip(np.rint((np.asarray(x) - X0) / S).astype(int), 0, su.shape[1] - 1)
    def kesis(xa, ya, xb, yb):
        t = np.arange(1, 65) / 64; k = ~su[ix(xa + (xb - xa) * t, ya + (yb - ya) * t)]
        return t[np.argmax(k)] if k.any() else None
    nx, ny = len(XL), len(YL)
    K = np.array([[not su[ix(x, y)] for x in XL] for y in YL])
    satirlar = []
    for j in range(ny - 1, -1, -1):
        s = ''
        for i in range(nx):
            if K[j, i]: s += ALFABE[7 + kod(Z[ix(XL[i], YL[j])])]; continue
            f = []
            for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1)):
                a, b = j + dj, i + di
                if 0 <= a < ny and 0 <= b < nx and K[a, b]:
                    t = kesis(XL[i], YL[j], XL[b], YL[a])
                    if t: f.append(t)
            s += ALFABE[max(1, min(7, round(8 * sum(f) / len(f))))] if f else ' '
        satirlar.append(s)
    return satirlar

# ---------------------------------------------------------------- 3. yapılar
def rakam(v):                                # 0..90 -> '#'..'~', ters bölü atlanır
    v = int(round(v)); assert 0 <= v < 91, v
    return chr(35 + v + (v >= 57))
def konum(m):                                # 2 m çözünürlük, iki rakam
    v = int(round(m / 2)) + 4140
    return rakam(v // 91) + rakam(v % 91)
def yon(d): return rakam(round((d % 360) / 4) % 90)

#  cami türleri: kubbe yarıçapı*4, tepe yüksekliği, yarı boy (kıble ekseni), yarı en, minare açıklığı,
#  yarım kubbe maskesi (1 kıble, 2 karşısı, 4-8 yanlar), avlu boyu, minare maskesi
#  (1-2 avlu birleşimi, 4-8 kıble köşeleri, 16-32 avlu dış köşeleri), boy1, şerefe1, boy2, şerefe2
CAMILER = [
 ('Süleymaniye (1557)',        [53, 53, 30, 29, 30, 3, 46, 51, 76, 3, 56, 2]),
 ('Sultanahmet (1616)',        [47, 43, 30, 33, 34, 15, 60, 63, 64, 3, 55, 2]),
 ('Ayasofya (537; 4 minare 1576)', [62, 55, 38, 35, 37, 3, 0, 15, 60, 1, 0, 0]),
 ('Şehzade (1548)',            [38, 37, 20, 20, 21, 15, 40, 3, 55, 2, 0, 0]),
 ('Beyazıt (1506)',            [34, 36, 20, 20, 43, 3, 38, 3, 52, 1, 0, 0]),
 ('Fatih (1470; ilk yapı)',    [52, 44, 24, 24, 25, 1, 40, 3, 50, 1, 0, 0]),
 ('Yavuz Selim (1522)',        [49, 38, 14, 14, 15, 0, 40, 3, 48, 1, 0, 0]),
 ('Üsküdar Mihrimah (1548)',   [22, 24, 12, 13, 14, 13, 0, 3, 36, 1, 0, 0]),
 ('Atik Valide (1583)',        [25, 25, 12, 16, 17, 1, 26, 3, 38, 1, 0, 0]),
 ('tek kubbeli, tek minareli', [26, 22, 9, 10, 11, 0, 0, 1, 34, 1, 0, 0]),
 ('küçük mahalle camisi',      [16, 14, 6, 6, 7, 0, 0, 2, 26, 1, 0, 0]),
]
#  dönel gövdeler: (yarıçap*4, yükseklik+10, ton) dizisi
KULELER = [
 ('Galata Kulesi',   [36,4,0, 35,20,3, 34,30,27, 33,48,3, 37,51,4, 37,54,1, 32,54,0, 32,62,67, 38,62,5, 38,64,1, 3,81,5, 0,85,7]),
 ('Kız Kulesi',      [84,8,0, 66,13,5, 52,13,0, 50,18,51, 24,18,0, 22,30,27, 26,31,4, 26,33,1, 16,33,0, 16,37,2, 21,37,5, 2,46,5, 0,51,7]),
 ('Adalet Kulesi',   [18,8,0, 17,34,3, 14,34,0, 14,42,1, 20,42,5, 1,56,5, 0,60,7]),
 ('Dikilitaş',       [10,10,0, 10,13,3, 5,14,0, 3,34,3, 0,37,5]),
 ('Çemberlitaş',     [16,8,0, 12,16,3, 6,16,0, 6,44,4, 8,46,3]),
 ('Bâbüsselam burcu', [13,6,0, 13,26,3, 15,27,4, 15,29,1, 1,40,5, 0,43,7]),
 ('Kıyı köşkü',      [28,6,0, 28,19,3, 40,20,5, 24,23,3, 14,23,0, 14,25,2, 2,31,4, 0,34,7]),
]
#  gemiler: çokgenler. [köşe sayısı, tarama (yön/22,5° * 8 + ton)] + (boyuna u, yükseklik z) çiftleri;
#  köşe sayısı 50'den büyükse kırık çizgidir: [50 + nokta, desen 0 dolu 1 noktalı 2 kesik]
GEMILER = [
 ('Kalyon (üç direkli, demirli)', [
   (52,0, 0,6, 0,34), (52,0, 11,6, 11,28), (52,0, -12,8, -12,24), (52,0, 18,8, 29,14),
   (53,1, -9,6, 0,30, 8,6), (53,1, 5,6, 11,26, 28,14), (53,1, -17,10, -12,22, -7,6),
   (4,1, -8,27, 8,27, 7,25, -7,25), (4,1, -10,17, 10,17, 9,15, -9,15), (4,1, 5,23, 17,23, 16,21, 6,21), (4,1, 4,14, 18,14, 17,12, 5,12),
   (4,1, -17,18, -7,18, -8,16, -16,16),
   (6,1, -20,7, -17,1, -13,0, 13,0, 17,2, 20,7), (4,4, -21,14, -11,12, -10,6, -20,7), (4,4, 9,9, 21,10, 20,7, 10,6),
   (4,5, -18,2, 17,2, 13,0, -13,0), (53,0, -20,7, -10,4, 18,4), (52,2, -10,5, 16,5),
   (3,7, 0,34, -7,33, 0,31), (3,7, 11,28, 5,27, 11,26), (3,7, -12,24, -18,23, -12,22), (3,7, -21,20, -28,18, -21,16), (52,0, -21,14, -21,20)]),
 ('Kadırga (kürekli, latin yelkenli)', [
   (4,6,  -22,3, 22,3, 18,0, -18,0), (4,0, -21,3, 22,3, 21,2, -20,2), (4,28, -27,8, -18,5, -18,3, -23,3), (52,0, 21,3, 29,4),
   (52,0, 1,3, 1,22), (52,0, 14,3, 14,17), (3,33, -12,28, 10,4, -13,6), (3,33, 4,20, 21,4, 4,5),
   (3,7, 1,29, -8,28, 1,26)]
   + [(52,0, u,2, u-3,-1) for u in range(-15,18,3)]),
]
#  yerler (metre, Wikidata CC0'dan çevrildi)
YAPILAR = [  # tür, no, x, y, yön (kıble yönü)
 ('C',0,-863,-1059,143),('C',1,223,-2251,140),('C',2,490,-1923,123),('C',3,-1427,-1317,140),('C',4,-747,-1707,152),
 ('C',5,-2053,-658,140),('C',6,-1921,106,140),('C',7,3512,127,150),('C',8,4155,-745,150),
 ('C',9,-455,-895,150),   # Rüstem Paşa (1563)
 ('C',9,568,80,160),      # Kılıç Ali Paşa (1580)
 ('C',9,-537,-72,150),    # Azapkapı Sokollu (1577)
 ('C',9,1380,716,150),    # Fındıklı Molla Çelebi (1584)
 ('C',9,2694,1854,150),   # Beşiktaş Sinan Paşa (1555)
 ('C',9,3081,-111,150),   # Rum Mehmed Paşa (1471)
 ('C',9,-304,-1880,150),  # Atik Ali Paşa (1497)
 ('C',9,-187,-2324,140),  # Kadırga Sokollu (1571)
 ('C',9,-3220,391,150),   # Edirnekapı Mihrimah (1565)
 ('C',9,-187,-2540,130),  # Küçük Ayasofya
 ('C',9,-1423,-658,140),  # Zeyrek
 ('C',10,3124,33,150),    # Şemsi Paşa (1581)
 ('C',10,1085,499,150),   # Cihangir (1559)
 ('C',10,-300,-150,150),  # Arap Camii
 ('C',10,3380,-250,150),  # Gülfem Hatun
 ('C',10,-1118,-870,150),('C',10,-740,-1320,150),('C',10,-120,-1500,150),('C',10,-2300,-1500,150),('C',10,-60,-1950,150),
 ('K',0,0,0,0),('K',1,2519,-504,0),('K',2,763,-1474,0),('K',3,102,-2176,0),('K',4,-257,-1892,0),
 ('T',0,880,-1600,0),      # Topkapı mutfakları (bacalar)
 ('B',0,-1400,-1175,126),  # Bozdoğan Kemeri
 ('K',5,742,-1584,0),('K',5,790,-1584,0), # Bâbüsselam'ın iki burcu
 ('K',6,1100,-1754,0),     # Sinan Paşa (İncili) Köşkü, 1591
 ('K',6,554,-1010,0),      # Yalı Köşkü
 ('G',0,330,-640,70),('G',0,-120,-600,250),('G',0,760,-420,40),('G',1,1650,-900,200),('G',1,2050,250,30),('G',0,-900,300,150),('G',1,1500,-2700,60),
 ('D',0,3234,-749,0),      # Doğancılar Meydanı
]
#  Galata surları (1632'de ayaktaydı; 1864'te yıkıldı): bugünkü kalıntıların yerlerinden geçen çevrim
SURLAR = [(480,-60),(470,20),(428,93),(330,110),(213,15),(90,30),(20,22),(-20,-20),(-128,-60),(-240,30),(-345,68),(-480,62),(-505,0),(-516,-61),(-440,-150)]
#  ufkun ardı: (yön - 131,8 derece)/1,40625 ve yükseklik (nokta). Kınalı, Burgaz, Heybeli, Büyükada; Yalova sırtları, Uludağ
UFUK = [(8,0),(9,3),(10,5),(11,4),(12,1),(13,0),(14,0),(15,4),(16,3),(17,4),(18,0),
        (13,0),(15,7),(17,8),(19,12),(21,13),(23,17),(25,20),(27,22),(28,21),(30,17),(32,16),(34,12),(37,9),(40,8),(44,5),(48,4),(52,0)]
#  semtler: merkez x,y, yarıçap, ev yoğunluğu, ağaç yoğunluğu (0-9); ilk uyan geçerlidir
SEMTLER = [
 (800,-1450,560,1,9),      # Topkapı Sarayı bahçeleri
 (4350,-1750,900,0,9),     # Karacaahmet servileri
 (-720,-1420,230,1,7),     # Eski Saray
 (-30,-130,560,9,1),       # Galata (sur içi)
 (-100,-1700,900,9,2),(-1100,-1500,950,9,2),(-1900,-900,1100,9,2),(-2700,-1900,1200,6,4),(-2500,300,900,8,3),(-1500,-300,520,9,1),
 (900,330,520,6,4),(1500,900,500,5,4),(2650,1800,480,6,4),(4100,2250,350,4,5),
 (3350,-150,620,8,3),(3300,-800,620,7,3),(4100,-700,600,6,4),(4900,1350,450,4,5),(4300,-3900,500,4,4),
 (300,900,800,1,4),
]

def main():
    klasor = sys.argv[1]
    su, Z = ham(klasor)
    H = izgara(su, Z)
    L = []
    L.append('// Üretildi: uret/uret.py (elle düzenlemeyin). Kaynaklar: OKU.md')
    L.append('// Harita: her göze bir harf. Kara: yükseklik basamağı; kıyı suyu: karaya uzaklık (1/8 göze).')
    L.append('// Kuzey yukarıda; Galata Kulesi x=18. sütun, y=16. satır dolayında.')
    q = lambda s: "'" + s.replace("'", "\\'") + "'"
    L.append('export const ALFABE = ' + q(ALFABE) + ';')
    L.append('export const SUTUN = ' + q(''.join(rakam((b - a) / 50) for a, b in zip(XL, XL[1:]))) + ';')
    L.append('export const DIZEK = ' + q(''.join(rakam((b - a) / 50) for a, b in zip(YL, YL[1:]))) + ';')
    L.append('export const HARITA = [')
    for s in H: L.append('  ' + q(s) + ',')
    L.append('];')
    L.append('export const YAPILAR = ' + q(''.join(t + rakam(n) + konum(x) + konum(y) + yon(a) for t, n, x, y, a in YAPILAR)) + ';')
    L.append('export const CAMILER = ' + q(''.join(''.join(rakam(v) for v in p) for _, p in CAMILER)) + ';')
    L.append('export const KULELER = [' + ', '.join(q(''.join(rakam(v) for v in p)) for _, p in KULELER) + '];')
    def gemi(p):
        return ''.join(rakam(c[0]) + rakam(c[1]) + ''.join(rakam(v + 30) for v in c[2:]) for c in p)
    L.append('export const GEMILER = [' + ', '.join(q(gemi(p)) for _, p in GEMILER) + '];')
    L.append('export const SURLAR = ' + q(''.join(konum(x) + konum(y) for x, y in SURLAR)) + ';')
    L.append('export const UFUK = ' + q(''.join(rakam(a) + rakam(h) for a, h in UFUK)) + ';')
    L.append('export const SEMTLER = ' + q(''.join(konum(x) + konum(y) + rakam(r / 20) + rakam(e) + rakam(a) for x, y, r, e, a in SEMTLER)) + ';')
    yol = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dunya.mjs')
    m = '\n'.join(L) + '\n'
    open(yol, 'w', encoding='utf-8').write(m)
    print('\n'.join(H)); print('dunya.mjs', len(m.encode('cp1254')), 'bayt')

if __name__ == '__main__': main()
