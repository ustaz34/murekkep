from akis import *
import collections, random
def tr(s): return [ord(c) if ord(c)<128 else c.encode('cp1254')[0] for c in s]
EK=(0,2,3,3,3,4,4)
def sinifli(gruplar,ekler):
    boy=np.zeros(256,np.int32); kod=np.zeros(256,np.uint32); var=set()
    for k,(g,e) in enumerate(zip(gruplar,ekler)):
        assert len(g)<=1<<e,(k,len(g))
        for i,c in enumerate(g): boy[c]=3+e; kod[c]=(k<<e)|i; var.add(c)
    for c in range(256):
        if c not in var: boy[c]=11; kod[c]=(7<<8)|c
    return boy,kod
def snf(b,k,harfsinif):
    s=np.zeros(256,np.uint8); h=np.zeros(256,np.uint8)
    for c in range(256): s[c]=k[c]>>(b[c]-3); h[c]=s[c] in harfsinif
    return s,h
G0=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcf79_x'),tr(')[]+-*:;".#<>\'/{')]
HS=(2,3,4,5,7)
def kurulum(veri,g=G0,ek=EK,hs=HS):
    b,k=sinifli(g,ek); s,h=snf(b,k,hs); L.sinif_ver(P(s),P(h))
    d=Derlem(veri,0,0); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d.X=np.zeros((d.T,32),np.int16); d._karar()
    a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15); return d
def agac_degis(d,g,ek=EK,hs=HS):
    b,k=sinifli(g,ek); s,h=snf(b,k,hs); L.sinif_ver(P(s),P(h)); L.agac_ver(P(b),P(k)); L.yeniden(); d.T=L.karar_sayisi(); d.X=np.zeros((d.T,32),np.int16); d._karar(); d.on={}
def metinsec(d): f=lambda k:d.oz(k)[d.by].astype(int); return [d.no.astype(int)*8+f(37),d.dolu.astype(int)*4+f(30),f(41)]
