#!/usr/bin/env python3
"""govde.kalem + veri -> istanbul.kalem"""
import re, sys, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import veri as V
eski = open('../eski/istanbul.kalem', encoding='utf-8').read()
def blok(ad): return re.search(r'^' + ad + r' = .*?(?=^\S)', eski, re.S | re.M)[0].rstrip('\n')
BİRİM = 80
def yer(x, y):
    a, b = round(x / BİRİM), round(y / BİRİM)
    assert -32 <= a <= 61 and -62 <= b <= 29, (x, y)
    if a == -31: a = -32
    if a == 27: a = 28 if x / BİRİM > 27 else 26
    if b == -5: b = -4 if y / BİRİM > -5 else -6
    return chr(65 + a) + chr(97 + b)
def cami(x, y, yarım, r, h, n, t, f): return yer(x, y) + chr(56 + yarım) + V.h(r * 4) + V.h(h) + V.h(n) + V.h(t) + V.h(f)
#          x, y, yarım kubbe (0 yok, 1 iki, 3 dört), kubbe r, minare boyu, şerefe, minare yerleri, avlu
CAMİ = [(-863,-1059,1,13.25,61,3,5,23), (223,-2251,3,11.75,58,3,7,27), (490,-1923,1,15.25,55,1,3,0), (-1427,-1317,3,9.5,50,2,1,18),
 (-747,-1707,1,8.5,48,1,1,18), (-2053,-658,1,13,48,1,1,18), (-1921,106,0,12.25,46,1,1,18), (3512,127,3,5.5,36,1,1,0), (4155,-745,1,6.25,38,1,1,12)]
KÜÇÜK = [(-455,-895), (568,80), (-537,-72), (1380,716), (3081,-111), (-304,-1880), (-187,-2324), (-1423,-658), (1085,499), (3380,-300), (-1118,-1000), (-120,-1400), (-1500,-1900), (3700,-1000)]
KULE = [(0,0,0), (3,2519,-504), (4,763,-1474), (2,1126,-1762), (2,554,-1010), (5,102,-2176), (1,-257,-1892), (4,-262,-146), (1,-2560,-1990)]
GEMİ = [(330,-640), (-140,-600), (760,-420), (-900,300), (1650,-900)]
KEMER = [(-1400,-1175)]
yapılar = ''.join(cami(*c) for c in CAMİ) + ''.join(cami(x, y, 0, 6, 32, 1, 0, 0) for x, y in KÜÇÜK) \
  + ''.join(yer(x, y) + chr(48 + k) for k, x, y in KULE) + ''.join(yer(x, y) + '6' for x, y in GEMİ) + ''.join(yer(x, y) + '7' for x, y in KEMER)
SEMT = [(800,-1450,560,1,9), (-30,-130,560,9,1), (-1300,-1100,1500,9,2), (-800,880,540,8,2), (0,-1700,900,9,2), (4200,-1750,900,0,9), (-2100,-1900,1400,6,4),
 (900,330,520,6,4), (1500,900,500,5,4), (2650,1800,480,6,4), (4100,2000,350,4,5), (3350,-150,620,8,3), (3300,-800,620,7,3), (4100,-700,600,6,4), (4270,1350,450,4,5), (4270,-3900,500,4,4), (0,0,1500,1,4)]
semt = ''.join(yer(x, y) + V.h(r / 25) + V.h(e) + V.h(a) for x, y, r, e, a in SEMT)
SICAK = [(450,290), (880,-1600), (-330,-1080), (1480,760), (3420,60)]
sıcak = ''.join(yer(x, y) for x, y in SICAK)
def liste(ad, adlar): return f'{ad} = [\n' + ',\n'.join('    "' + V.şekil(a) + '"' for a in adlar) + ']'
V.ŞEKİLLER['BURÇ'] = [(V.Y+V.D+3, 7,-2, 7,24), (V.K+4, -7,26, 7,26)]
satır = ['Harita = [\n' + ',\n'.join('    "' + l + '"' for l in open('harita.txt').read().rstrip('\n').split('\n')) + ']',
 f'Yapı_verisi = "{yapılar}"', f'Semtler = "{semt}"', f'Sıcaklar = "{sıcak}"',
 liste('Kuleler', ['GALATA', 'ÇEMBERLİ', 'KÖŞK', 'KIZ', 'ADALET', 'DİKİLİ']), liste('Minareler', ['MİNARE1', 'MİNARE1', 'MİNARE2', 'MİNARE3'])]
for a in ['KALYON', 'KEMER', 'KAYIK', 'İNSAN', 'SANCAK', 'SERVİ', 'AĞAÇ', 'MARTI', 'KUBBE', 'BURÇ', 'BEDEN', 'BAŞ']: satır.append(f'sabit {a} = "{V.şekil(a)}"')
v = '\n'.join(satır) + '\n'
g = open('govde.kalem', encoding='utf-8').read()
open('istanbul.kalem', 'w', encoding='utf-8').write(g.replace('@VERİ@\n', v + '\n'))
for i, l in enumerate(open('istanbul.kalem', encoding='utf-8').read().split('\n'), 1):
    if len(l) > 100: print('uzun satır', i, len(l), l[:60])
