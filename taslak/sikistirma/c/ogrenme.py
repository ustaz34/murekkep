from agacdene import *
d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar()
a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15)
print('taban',olc(d,ms))
f=lambda k:d.oz(k)[d.by].astype(int); no=d.no.astype(int); dr=np.minimum(d.dr.astype(int),15); c1=f(0); c2=f(1)
S=[no*8+f(37),d.dolu.astype(int)*4+f(30),f(41)]
for lr in (.002,.003,.0045,.006): print('lr',lr,[round(d.kos(S,lr=lr,esik=e)) for e in (0,1/256,1/128,1/64,1/32)])
for l0,l1,T in ((.01,.003,30000),(.01,.002,100000),(.008,.0025,100000),(.008,.002,200000),(.015,.002,60000)): print('azalan',l0,l1,T,round(d.kos(S,lr=l0,lrson=l1,lrT=T)))
for w in (.1,.15,.25,.3): print('w0',w,round(d.kos(S,lr=.0045,w0=w)))
def h2(a,b,m): return ((a*0x9E3779B1+b*0x85EBCA6B)>>7)%m
for ad_,a0,a1 in (('no,no.c1',no,h2(no,c1,65536)),('no.c1,no.c1c2',h2(no,c1,65536),h2(no,c1*256+c2,65536)),('no.s3,no.c1',no*512+f(41),h2(no,c1,65536)),('no.uz,no.c1',no*32+f(29),h2(no,c1,65536)),('no.dolu,no.c1c2',no*16+np.minimum(d.dolu.astype(int),15),h2(no,c1*256+c2,65536)),('no.w0,no.c1c2',h2(no,f(12),65536),h2(no,c1*256+c2,65536)),('no.HA,no.c1',h2(no,f(15),65536),h2(no,c1,65536))):
    print('apm',ad_,[round(d.kos(S,lr=.0045,apm=1,apmr=r,as0=a0&0xffff,as1=a1&0xffff)) for r in (1/100,1/50,1/25)])
