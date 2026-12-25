from kesin2 import *
ms=open('lab/b12.txt').readline().strip(); print(ms); B=oku(ms)
yukle('gercek.bin',0,G3)
def d(**k): p=par(B,G3,**k); r=olc(p); return round(r)
t=time.time(); print('taban',d(),'%.1f sn'%(time.time()-t),flush=True)
print('sm ön bilgi: yok, 2^26, 2^27, işaret',[d(ser={1:i}) for i in (1,2,3,4)],flush=True)
print('kurban seçimi',[(i,d(ser={2:i})) for i in (1,2,3,4,5)],'üst 13 ve %15',d(ser={0:13,2:3}),'üst 14',d(ser={0:14}),flush=True)
print('sayaç (baş,artış,ölçek)',[(sb,d(sb=sb)) for sb in ((2,1,0),(3,1,1),(4,2,1),(3,1,0),(1,1,0))],flush=True)
print('A',[(a,d(A=a)) for a in (230,320)],'esik',[(a,d(esik=a)) for a in (1,2,8)],flush=True)
