from kesin import *
B=oku('0,44,0.1.2,0.1.60.36,40.14,8.13.31.70,35.81.13,0.59.62,76.70,70.86,81,31.43')
def d(yol=1,tur=0,**k):
    p=par(B,G3,**k); p.serbest[1]=yol|tur<<4 if yol>1 else 0; r=olc(p); return round(r)
yukle('gercek.bin',0,G3)
print('yol',[(y,d(y)) for y in (1,2,3,4,8)],flush=True)
print('öncelik türü (2 yol)',[(t,d(2,t)) for t in range(7)],flush=True)
print('öncelik türü (4 yol)',[(t,d(4,t)) for t in (0,1,2)],flush=True)
print('enust',[(e,d(2,enust=e)) for e in (127,255,500,1000)],flush=True)
print('A',[(e,d(2,A=e)) for e in (230,277,320)],flush=True)
