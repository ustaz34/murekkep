from agacdene import *
def izleyen(d,ks,sira=0,bit=18): # ks özelliklerinin aynı olduğu son yerde ne geldi? (tablo çakışmalı: 2^bit)
    h=np.full(d.n,0x9E3779B1,np.uint64)
    for k in ks: h=((h+d.oz(k)+1)*0x2F0B4C47)&0xffffffff; h^=h>>np.uint64(15)
    h=(h*0x2F0B4C47)&0xffffffff; h=(h>>np.uint64(32-bit)).astype(np.int64)
    T=np.zeros(1<<bit,np.int64); o=np.zeros(d.n,np.uint32); b=d.b; hl=h.tolist(); T=[0]*(1<<bit); out=[0]*d.n; bl=b.tolist()
    for i in range(d.n):
        x=hl[i]; out[i]=T[x]; T[x]=((T[x]<<8)|bl[i])&0xffffff
    return np.array(out,np.uint32)
if __name__=='__main__':
    ms=mks(open('g_mt12.txt').readline().strip())
    d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
    g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
    b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar()
    a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15)
    i=ms.index(-1)
    def dg(m): x=list(ms); x[i]=m; return x
    print('E (eşleşme)',olc(d,dg(mk('28'))))
    for ad_,ks in (('o3',(0,1,2)),('o4',(0,1,2,3)),('o5',(0,1,2,3,4)),('o6',(0,1,2,3,4,5)),('o7',range(7)),('o8',range(8)),('HA',(15,)),('HB',(16,)),('HC',(17,)),('HD',(72,)),('satır',(69,)),('w1w0',(12,13)),('w2w1w0',(12,13,14))):
        f=izleyen(d,ks); r=[]
        for m in (255,65535): L.ozellik_koy(90,P(np.ascontiguousarray(f&m))); r.append(olc(d,dg(mk('90'))))
        r.append(olc(d,dg(mk('0.90')))); print(ad_,r,flush=True)
