from akis import *
d=Derlem(open(D+'metin100.bin','rb').read(),0,1)
c1=d.oz(0)[d.by]
def sec(): return [d.no,c1,d.dolu*2+(d.dr&1)]
for a in [',0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,12,12.13,0.16,e', ',0,0.1,0.1.2,0.1.2.3,0.1.2.3.4,0.1.2.3.4.5,12,12.13,0.12.13.14,0.16,e', open('f_mt12.txt').readline().strip()]:
    d.kur(mks(a)); print(len(d.ms), round(d.kos(sec(),lr=0.0046)), round(d.kos(sec(),lr=0.0046,apm=1,as0=d.no,as1=(d.no.astype(int)*256+c1)&0xffff)), a)
    base=d.kos(sec(),lr=0.0046)
    ms=list(d.ms)
    for j in range(len(ms)):
        m=ms[j]; d.cikar(j); r=d.kos(sec(),lr=0.0046); print('   -%-22s %+.0f'%(ad(m),r-base)); d.kur(ms)
