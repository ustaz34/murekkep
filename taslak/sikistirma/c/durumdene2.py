from agacdene import *
d=Derlem(V,0,0); ek=(0,2,3,3,3,4,4)
g=[tr(' '),tr('\n=,('),tr('aeıiuüoö'),tr('nrldkytm'),tr('01234568'),tr('sbşzpğçvghcfAEKS'),tr(')[]+-*:;"._#<>79')]
b,k=sinifli(g,ek); L.agac_ver(P(b),P(k)); d.T=L.karar_sayisi(); d._karar()
def dene(ad,kodla,coz,guncel): # durum <-> (n0,n1,h) ; guncel(n0,n1,h,b)
    nex=np.zeros(512,np.uint8); p0=np.zeros(256,np.float32)
    for s in range(256):
        n0,n1,h=coz(s); p0[s]=(n1+.4)/(n0+n1+.8)
        for bb in (0,1): nex[bb*256+s]=kodla(*guncel(n0,n1,h,bb))
    L.durum_ver(P(nex)); L.p0_ver(P(p0)); r=olc(d,ms); print(ad,r); return r
def gun(mx,geri):
    def f(n0,n1,h,b):
        if b: n1=min(n1+1,mx); n0=geri(n0)
        else: n0=min(n0+1,mx); n1=geri(n1)
        return n0,n1,(h*2+b)
    return f
yari=lambda k:(k+1)>>1
dene('4+4',lambda a,b,h:a<<4|b,lambda s:(s>>4,s&15,0),gun(15,yari))
dene('3+3+2',lambda a,b,h:a<<5|b<<2|h&3,lambda s:(s>>5,s>>2&7,s&3),gun(7,yari))
dene('3+3+1',lambda a,b,h:a<<5|b<<2|h&1,lambda s:(s>>5,s>>2&7,s&1),gun(7,yari))
dene('2+2+4',lambda a,b,h:a<<6|b<<4|h&15,lambda s:(s>>6,s>>4&3,s&15),gun(3,yari))
dene('3+3+2 geri log',lambda a,b,h:a<<5|b<<2|h&3,lambda s:(s>>5,s>>2&7,s&3),gun(7,lambda k:[0,1,2,2,3,3,3,3][k]))
# simetrik olmayan kodlama: toplam ve oran: n0+n1<=22 olan durumlar...
def cift(mx,geri,h1): # (n0,n1) çiftleri + son bit, 256'ya sığdığı kadar
    D={}; L_=[]
    def ek(x):
        if x not in D: D[x]=len(L_); L_.append(x)
        return D[x]
    ek((0,0,0)); i=0; 
    while i<len(L_):
        n0,n1,h=L_[i]
        for b in (0,1):
            y0,y1,yh=gun(mx,geri)(n0,n1,h,b); yh&=h1; ek((y0,y1,yh))
        i+=1
    return L_,D
for mx in (15,20,24,30,40,60):
    for h1 in (0,1,3):
        for adg,geri in (('yarı',yari),('log',lambda k:0 if k==0 else k.bit_length()),('kök',lambda k:int(np.ceil(k**.5)))):
            L_,Dd=cift(mx,geri,h1)
            if len(L_)>256: continue
            nex=np.zeros(512,np.uint8); p0=np.full(256,.5,np.float32)
            for s,(n0,n1,h) in enumerate(L_):
                p0[s]=(n1+.4)/(n0+n1+.8)
                for bb in (0,1): y0,y1,yh=gun(mx,geri)(n0,n1,h,bb); nex[bb*256+s]=Dd[(y0,y1,yh&h1)]
            L.durum_ver(P(nex)); L.p0_ver(P(p0)); print('mx',mx,'h',h1,adg,'durum',len(L_),olc(d,ms))
