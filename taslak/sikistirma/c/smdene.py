from agacdene import *
d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar()
a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15)
print('taban',olc(d,ms))
f=lambda k:d.oz(k)[d.by].astype(int); dr=np.minimum(d.dr.astype(int),7)
for ad_,e in (('derinlik',dr),('kip',f(30)),('sınıf c1',f(37)),('bekl var',(f(29)>0)*1),('uzunluk',np.minimum(f(29),15)),('kip+der',f(30)*8+dr),('sınıf hedef',np.where(dr>=3,1+0*dr,0))):
    e8=np.ascontiguousarray(e.astype(np.uint8)); L.eks_ver(P(e8)); print(ad_,olc(d,ms))
L.eks_ver(None)
