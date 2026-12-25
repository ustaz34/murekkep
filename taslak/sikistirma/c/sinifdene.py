from agacdene import *
def snf(b,k,harfsinif,V=None):
    s=np.zeros(256,np.uint8); h=np.zeros(256,np.uint8)
    for c in range(256): s[c]=k[c]>>(b[c]-3); h[c]=s[c] in harfsinif
    return s,h
ek=(0,2,3,3,3,4,4)
d=Derlem(V,0,0)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); print('özgün sınıflarla',olc(d,ms))
for hs in ((2,3,4,5,7),(2,3,4,5)):
    s,h=snf(b,k,hs); L.sinif_ver(P(s),P(h)); L.yeniden(); d._karar(); print('ağacın sınıflarıyla',hs,olc(d,ms))
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234567'),tr('sbşzpğçvghcf89_x'),tr(')[]+-*:;"._#<>\'/')]
g[6]=tr(')[]+-*:;".#<>\'/{')
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); s,h=snf(b,k,(2,3,4,5,7)); L.sinif_ver(P(s),P(h)); L.yeniden(); d._karar(); print('yeni gruplar',d.T/d.n,olc(d,ms))
