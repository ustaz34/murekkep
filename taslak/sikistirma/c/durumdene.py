from agacdene import *
d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); print('taban',olc(d,ms))
for sl in (30,60,127,500,1000): d.smlim=float(sl); print('smlim',sl,olc(d,ms))
d.smlim=255.
def dk(gt,enust=15): a=np.array(gt,np.int32); L.durum_kur(P(a),enust); return olc(d,ms)
print('g(k)=k>2?(k+3)/2..',dk([0,1,2,3,3,4,4,5,5,6,6,7,7,8,8,9]))
print('en çok 2',dk([min(k,2) for k in range(16)])); print('en çok 3',dk([min(k,3) for k in range(16)])); print('en çok 1',dk([min(k,1) for k in range(16)])); print('k/2',dk([k//2 for k in range(16)])); print('(k+1)/2',dk([(k+1)//2 for k in range(16)])); print('hiç azalmaz',dk(list(range(16)))); 
print('log+1',dk([0,1,2,2,3,3,3,3,4,4,4,4,4,4,4,4])); print('log',dk([0,1,1,2,2,2,2,3,3,3,3,3,3,3,3,3])); print('k-1..',dk([0,1,2,2,3,4,5,6,7,8,9,10,11,12,13,14]))
print('sıfırla',dk([0]*16))
for en in (7,10,12): print('en üst',en,dk([0,1,2,3,3,4,4,5,5,6,6,7,7,8,8,9],en))
