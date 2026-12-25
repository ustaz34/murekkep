#!/usr/bin/env python3
"""Her işin kâğıttaki payı: iş çıkarılınca bütün sistem kaç bayt küçülüyor?
   python3 fiyat.py istanbul.kalem hezarfen.kalem [--aciklama]"""
import sys, re, os
sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/butce'); sys.dont_write_bytecode = True
import boy as B
dosyalar = [a for a in sys.argv[1:] if not a.startswith('--')]
metinler = {y: open(y, encoding='utf-8').read() for y in dosyalar}
def toplam(m):
    l = list(B.parça)
    ascii_ad = lambda a: a.translate(B.ASCII).replace('_yazisi', '')
    for y, t in m.items():
        ad = os.path.splitext(os.path.basename(y))[0]; b = b'#: ' + ad.encode('cp1254') + b'\n' + t.encode('cp1254')
        k = [i for i, (a, _) in enumerate(l) if ascii_ad(a) == ad]
        if k: l[k[0]] = (l[k[0]][0], b)
        else: l.insert([i for i, (a, _) in enumerate(l) if a == 'içindekiler'][0], (ad, b))
    return B.boy(b''.join(p for _, p in l))
tam = toplam(metinler)
bos = toplam({y: '' for y in dosyalar})
print('tam', tam, 'boş', bos, 'pay', tam - bos)
def yalın(t):
    c = []
    for l in t.split('\n'):
        q = 0; k = None
        for i, h in enumerate(l):
            if h == '"' and (i == 0 or l[i-1] != '\\'): q ^= 1
            elif h == '#' and not q: k = i; break
        if k is None: c.append(l)
        else:
            l = l[:k].rstrip()
            if l: c.append(l)
    return '\n'.join(c)
print('açıklamasız', toplam({y: yalın(t) for y, t in metinler.items()}) - bos)
if '--aciklama' in sys.argv: sys.exit()
sonuç = []
for y, t in metinler.items():
    satır = t.split('\n')
    # bloklar: 0. sütunda başlayan her "iş" ya da öteki satır kümeleri
    blok = []; i = 0
    while i < len(satır):
        l = satır[i]
        j = i + 1
        if l.startswith('iş ') or (l and not l[0].isspace() and not l.startswith('#')):
            while j < len(satır) and satır[j][:1] == ' ': j += 1
        blok.append((i, j)); i = j
    for a, b in blok:
        ad = satır[a][:60]
        if not ad.strip() or ad.startswith('#'): continue
        m = dict(metinler); m[y] = '\n'.join(satır[:a] + satır[b:])
        sonuç.append((tam - toplam(m), b - a, ad))
sonuç.sort(reverse=True)
for p, n, ad in sonuç: print(f'{p:5} {n:4} satır  {ad}')
print('toplam', sum(p for p, _, _ in sonuç))
