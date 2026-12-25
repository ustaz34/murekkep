from kesin3 import *
ms=open('lab/c12.txt').readline().strip(); B=oku(ms)
yukle('gercek.bin',0,G3)
def d(**k): p=par(B,G3,**k); r=olc(p); return round(r),round(p.serbest[7]/p.serbest[6],2)
print('taban',d(),flush=True)
print('A',[(a,d(A=a)) for a in (130,170,190)],flush=True)
print('W0',[(a,d(W0=a*1024+2)) for a in (800,1200,1500,2200,3000)],flush=True)
print('n0',[(a,d(W0=0x1c0000+a)) for a in (1,3,4)],flush=True)
print('esik',[(a,d(esik=a)) for a in (1,4)],flush=True)
