from akis import *
d=Derlem(open(D+'metin.bin','rb').read(),0,1); print('T',d.T,d.T/d.n)
ms=mks(',0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,12,12.13,0.16,e')
t=time.time(); d.kur(ms); print('akış',time.time()-t)
c1=d.oz(0)[d.by]
for lr in (0.003,0.0046,0.006,0.009):
    t=time.time(); S=[d.no,c1,d.dolu*2+(d.dr&1)]; r=d.kos(S,lr=lr,w0=0.2); t1=time.time()-t; r2=d.kos(S,lr=lr,w0=0.2,apm=1,as0=d.no,as1=(d.no.astype(int)*256+c1)&0xffff); print(lr,round(r),round(r2),'%.4f s'%t1)
print(round(d.kos([d.no,c1])),round(d.kos([d.no,c1,d.dolu*2+(d.dr&1),d.oz(29)[d.by]])))
