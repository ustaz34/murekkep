#!/usr/bin/env python3
# pahali.py dosya…  [-s]: her satırın kâğıtta tuttuğu yer (bayt), dosya sistemin içindeyken
import sys, runpy, ctypes as ct, numpy as np, os, re
B='/tmp/claude-0/s/919849602988/scratchpad/butce/'
g=runpy.run_path(B+'boy.py',run_name='mod')
args=[a for a in sys.argv[1:] if not a.startswith('-')]; satir='-s' in sys.argv
l=g['ekle'](g['parça'],args)
buf=b''.join(p for _,p in l)
b=np.frombuffer(buf,np.uint8).copy(); s=np.full(256,7,np.uint8)
for i,x in enumerate(g['G']):
    for c in g['tr'](x): s[c]=i
L=g['L']; L.kosu.argtypes=[ct.c_void_p,ct.c_void_p]
L.derlem(b.ctypes.data_as(ct.c_void_p),len(b),0,s.ctypes.data_as(ct.c_void_p))
m=np.zeros(len(b)+64,np.float32)
P=g['par'](); t=L.kosu(ct.byref(P),m.ctypes.data_as(ct.c_void_p))
top=float(m.sum())
olcek=t/top if top else 1
off=0; hepsi=0
for ad,p in l:
    n=len(p); c=m[off:off+n]*olcek; off+=n
    for y in args:
        a=os.path.splitext(os.path.basename(y))[0]
        if ad.translate(g['ASCII']).replace('_yazisi','')==a:
            print(f'=== {ad}: {n} harf, {c.sum():.0f} bayt'); hepsi+=c.sum()
            if satir:
                i=0
                for ln in p.split(b'\n'):
                    k=len(ln)+1
                    print(f'{c[i:i+k].sum():6.1f}  {ln.decode("cp1254")}'); i+=k
print(f'toplam {hepsi:.0f} bayt; bütün sistem {t:.0f}')
