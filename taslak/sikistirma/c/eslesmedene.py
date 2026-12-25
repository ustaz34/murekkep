from agacdene import *
ms=mks(open('g_mt12.txt').readline().strip())
d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar()
a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15)
print('taban',olc(d,ms))
i=ms.index(-1)
def dg(m): x=list(ms); x[i]=m; return x
f28=d.oz(28).copy(); f29=d.oz(29).copy()
print('eşleşmesiz',olc(d,ms[:i]+ms[i+1:]))
for ad_,sinir in (('uz 31',31),('uz 15',15),('uz 7',7)):
    u=np.minimum(f29,sinir).astype(np.uint32); L.ozellik_koy(90,P(np.ascontiguousarray(u))); L.ozellik_koy(91,P(np.ascontiguousarray(f28)))
    print(ad_,'bağlam olarak (E,U):',olc(d,dg(mk('90.91'))))
u=np.array([0,1,1,1,1,1,2,2,3,3,4,4,4,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,7],np.uint32)[f29]; L.ozellik_koy(90,P(np.ascontiguousarray(u)))
print('kovalı',olc(d,dg(mk('90.91'))), 'c1 ile', olc(d,dg(mk('0.90.91'))), 'yalnız E',olc(d,dg(mk('91'))))
for x,y in ((60,61),(62,63)):
    e=d.oz(x).copy(); u=np.minimum(d.oz(y),15).astype(np.uint32); L.ozellik_koy(90,P(np.ascontiguousarray(u))); L.ozellik_koy(91,P(np.ascontiguousarray(e))); print('en az',{60:8,62:3}[x],olc(d,dg(mk('90.91'))),'akış',olc(d,dg({60:-2,62:-3}[x])))
