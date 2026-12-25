# python3 sec.py motor.kalem sayfa.kalem değişiklikler.txt : her değişikliğin (### ayracıyla, --- eski/yeni) kâğıttaki farkı
import sys
sys.argv, a = [sys.argv[0]], sys.argv[1:]
from pahali import oku, koy, B
M=[(y,oku(y)) for y in a[:2]]
tam=B.boy(koy(M)); print('şimdi', tam)
for blok in open(a[2]).read().split('\n###\n'):
    ad, _, gövde = blok.strip('\n').partition('\n')
    m=[list(x) for x in M]
    for ç in gövde.split('\n+++\n'):
        e,_,y=(ç+'\n').partition('\n---\n'); y=y[:-1] if y.endswith('\n') else y; e=e if y else e+'\n'
        n=0
        for x in m:
            if e in x[1]: n+=x[1].count(e); x[1]=x[1].replace(e,y)
        if not n: print('BULUNAMADI', repr(e[:60]))
    print(f'{B.boy(koy([tuple(x) for x in m]))-tam:+5}  {ad}')
