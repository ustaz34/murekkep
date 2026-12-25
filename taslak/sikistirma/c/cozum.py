import numpy as np, sys
D='../derlem/'
b=open(sys.argv[1],'rb').read(); h=np.fromfile('hm.bin',dtype=np.float32)[:len(b)]
# dosyalara göre
import re
pos=[m.start() for m in re.finditer(rb'(?:^|\n|\0)#: ',b)]+[len(b)]
for i in range(len(pos)-1):
    s=b[pos[i]:pos[i+1]]; ad=s.split(b'#: ')[1].split(b'\n')[0].decode('cp1254')
    print('%-14s %6d harf %7.0f bayt  %.3f bit/harf'%(ad,len(s),h[pos[i]:pos[i+1]].sum()/8,h[pos[i]:pos[i+1]].mean()))
# türlere göre
def harf(c): return 97<=c<=122 or 65<=c<=90 or c>=192 or c==95
tur=[]; kip='kod'; prev=10; ind=True
for i,c in enumerate(b):
    if kip=='yorum' and c==10: kip='kod'
    elif kip=='kod' and c==35: kip='yorum'
    elif kip=='kod' and c==34: kip='metin'; tur.append('tirnak'); prev=c; continue
    elif kip=='metin' and c==34: kip='kod'; tur.append('tirnak'); prev=c; continue
    if c==10: t='satirsonu'; ind=True
    elif ind and c==32: t='girinti'
    else:
        ind=False
        if kip=='yorum': t='yorum'
        elif kip=='metin': t='metin'
        elif harf(c) : t='ad-ici' if (harf(prev) or 48<=prev<=57) else 'ad-basi'
        elif 48<=c<=57: t='rakam'
        elif c==32: t='bosluk'
        else: t='isaret'
    tur.append(t); prev=c
tur=np.array(tur)
for t in sorted(set(tur)): m=tur==t; print('%-10s %6d %7.0f bayt %.3f'%(t,m.sum(),h[m].sum()/8,h[m].mean()))
