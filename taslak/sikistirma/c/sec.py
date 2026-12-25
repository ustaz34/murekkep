from akis import *
import itertools
d=Derlem(open(D+'metin100.bin','rb').read(),0,1)
ms=mks(open('g_mt12.txt').readline().strip()); d.kur(ms)
f=lambda k:d.oz(k)[d.by].astype(int); no=d.no.astype(int); dr=d.dr.astype(int)
c1,c2=f(0),f(1); el=f(29); hit=(el>0).astype(int)
el2=np.minimum(el,15)
sinif=f(37)
S={'no':no,'c1':c1,'dolu':d.dolu*2+(dr&1),'dolu1':d.dolu,'kip':f(30),'kip.no':no*4+f(30),'kip.dolu':d.dolu.astype(int)*4+f(30),'s1':sinif,'s2':f(40),'s3':f(41),'no.s1':no*8+sinif,'c2':c2,'el':el,'el2.dr':el2*8+np.minimum(dr,7),'dr.dolu':d.dolu.astype(int)*8+np.minimum(dr,7),'skel':f(70),'p1':f(25),'ind':np.minimum(f(22),40),'pd':np.minimum(f(32),7),'soz':np.minimum(f(34),15),'dr':dr,'sabit':no*0,'s1.dr':sinif*16+dr,'wl':np.minimum(f(49),15),'kip.s1':sinif*4+f(30),'ilk':f(24),'no.hit':no*2+hit,'hit.dolu':d.dolu.astype(int)*2+hit}
def ev(ad,lr): return d.kos([S[a] for a in ad],lr=lr,w0=0.2)
print('n',len(ms))
for a in S: print('%-9s'%a, *(round(ev([a],lr)) for lr in (0.005,0.01,0.02)))
iyi=['no','dolu','kip.no','no.s1','c1','kip.dolu']
res=[]
for a,b in itertools.combinations(S,2):
    res.append((ev([a,b],0.006),a,b))
res.sort(); print('ikili'); 
for r in res[:14]: print(round(r[0]),r[1:])
res3=[]
for r in res[:8]:
    for c in S:
        if c not in r[1:]: res3.append((ev([*r[1:],c],0.0045),*r[1:],c))
res3.sort(); print('üçlü')
gor=set()
for r in res3:
    k=frozenset(r[1:]); 
    if k in gor: continue
    gor.add(k); print(round(r[0]),r[1:])
    if len(gor)>12: break
