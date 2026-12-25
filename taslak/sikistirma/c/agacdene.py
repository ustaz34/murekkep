from akis import *
import collections
V=open(D+'metin100.bin','rb').read()
def tr(s): return [ord(c) if ord(c)<128 else c.encode('cp1254')[0] for c in s]
def sinifli(gruplar,ekler): # gruplar: 7 liste; 8. sınıf ham
    boy=np.zeros(256,np.int32); kod=np.zeros(256,np.uint32); var=set()
    for k,(g,e) in enumerate(zip(gruplar,ekler)):
        assert len(g)<=1<<e,(k,len(g))
        for i,c in enumerate(g): boy[c]=3+e; kod[c]=(k<<e)|i; var.add(c)
    for c in range(256):
        if c not in var: boy[c]=11; kod[c]=(7<<8)|c
    return boy,kod
def olc(d,ms):
    d.on={}; d.X=np.zeros((d.T,32),np.int16); d.kur(ms); f=lambda k:d.oz(k)[d.by].astype(int); no=d.no.astype(int); dr=np.minimum(d.dr.astype(int),15)
    return round(d.kos([no*8+f(37),d.dolu.astype(int)*4+f(30),f(41)],lr=0.0045))
ms=mks(open('g_mt12.txt').readline().strip())
if __name__=='__main__':
    d=Derlem(V,0,0); print('düz 8 bit',d.T/d.n,olc(d,ms))
    d=Derlem(V,0,1); print('huffman',d.T/d.n,olc(d,ms))
    s=[c for c,_ in collections.Counter(V).most_common()]
    ek=(0,2,3,3,3,4,4); r=0; g=[]
    for e in ek: g.append(sorted(s[r:r+(1<<e)])); r+=1<<e
    b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); print('sınıflı sıklık',d.T/d.n,olc(d,ms))
    # anlamlı gruplar
    g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
    b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); print('sınıflı anlamlı',d.T/d.n,olc(d,ms))
    g=[tr(' '),tr('\n=,('),tr('01234567'),tr('aeıiuüoö'),tr('nrldkytm'),tr(')[]+-*:;"._#<>89'),tr('sbşzpğçvghcfAEKS')]
    b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar(); print('sınıflı anlamlı2',d.T/d.n,olc(d,ms))
