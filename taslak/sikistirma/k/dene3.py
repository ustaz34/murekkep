from kesin2 import *
ms=open('lab/c12.txt').readline().strip(); print(ms); B=oku(ms)
yukle('gercek.bin',0,G3)
def d(**k): p=par(B,G3,**k); r=olc(p); return round(r)
print('taban',d(ser={1:1},sb=(2,1,0)),flush=True)
o=dict(ser={1:1},sb=(2,1,0))
print('W0',[(w,d(W0=w,**o)) for w in (0,300000,600000,940000,1300000)],flush=True)
print('apm',[(a,h,d(apm=a,apmh=h,secim=pay3,**o)) for a,h,pay3 in ((1,6,(2,0,0)),(2,6,(2,0,0)),(1,5,(1,0,0)),(2,5,(1,0,0)),(2,106,(2,0,0)),(40,6,(2,0,0)),(66,6,(2,0,0)),(11,6,(2,0,0)),(12,6,(2,0,0)))],flush=True)
