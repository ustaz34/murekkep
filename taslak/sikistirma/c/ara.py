# python3 ara.py derlem kod(0/1) N saniye cikti [başlangıç] [izinli özellikler] [ceza]
from akis import *
import random
ad_,kod,NN,sure,cik=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
bas=sys.argv[6] if len(sys.argv)>6 and sys.argv[6] else None; izin=[int(x) for x in sys.argv[7].split('.')] if len(sys.argv)>7 and sys.argv[7] else (list(range(0,54)) if kod else list(range(0,60))+list(range(64,78)))
if kod: izin=[x for x in izin if x not in(28,29)]
else: izin=[x for x in izin if x not in (28,29)]
ceza=float(sys.argv[8]) if len(sys.argv)>8 else 0.
random.seed(int(sys.argv[9]) if len(sys.argv)>9 else 1)
d=Derlem(open(D+ad_,'rb').read(),kod,0 if kod else 1)
c1=d.oz(45 if kod else 0)[d.by]
ucuz=set(range(0,8))|set(range(0,24)) if kod else set(range(0,12))
def cezasi(ms): # kullanılan pahalı özellik başına ceza (bayt)
    u=0
    for m in ms:
        if m>0:u|=m
    return ceza*sum(1 for q in range(96) if u>>q&1 and q not in ucuz)
def sec():
    if kod: p=d.oz(0)[d.by]; return [d.no+256*p,(d.oz(1)[d.by]&31)*4+p,d.dolu*2+(d.dr&1)]
    return [d.no,c1,d.dolu*2+(d.dr&1)]
lr=0.006 if kod else 0.0046
def kos(s=1e18): return d.kos(sec(),lr=lr,w0=0.2 if not kod else 0.2,sinir=s)
if bas is None and os.path.exists(cik): bas=open(cik).readline().strip()
if not bas: bas=',0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,12,12.13,0.16,e' if not kod else '0,0.1,0.1.2,0.1.2.3,0.45,0.45.46,0.4,0.1.4,e'
ms=mks(bas); d.kur(ms); en=kos()+cezasi(ms); print('T',d.T,'başlangıç',len(ms),round(en,1)); t0=time.time(); say=0
def yaz():
    open(cik,'w').write(adlar(ms)+'\n%.1f\n'%en); print('%5d %6d n=%d %.1f %s'%(time.time()-t0,say,len(ms),en,adlar(ms)),flush=True)
def rasgele():
    m=random.choice([x for x in ms if x>=0]) if random.random()<.8 else (1 if kod else 0)
    for _ in range(random.choice([1,1,2,3])): m^=1<<random.choice(izin)
    return m
son=0
while time.time()-t0<sure:
    if len(ms)<NN:
        # birkaç adaydan en iyisini ekle
        eniyi=None
        for _ in range(24):
            y=rasgele()
            if y in ms: continue
            d.ekle(y); r=kos()+cezasi(ms:=d.ms); say+=1; d.cikar(len(d.ms)-1); ms=d.ms
            if eniyi is None or r<eniyi[0]: eniyi=(r,y)
        d.ekle(eniyi[1]); ms=d.ms; en=eniyi[0]; yaz(); continue
    j=random.randrange(len(ms)); eski=ms[j]
    if eski<0: continue
    u=random.random()
    if u<.45: y=eski^(1<<random.choice(izin))
    elif u<.75:
        a=[q for q in range(96) if eski>>q&1]
        if not a: continue
        y=eski^(1<<random.choice(a))^(1<<random.choice(izin))
    else: y=rasgele()
    if y in ms or bin(y).count('1')>8: continue
    d.degis(j,y); ms=d.ms; r=kos(en)+cezasi(ms); say+=1
    if r<en-0.01: en=r; yaz()
    else: d.degis(j,eski); ms=d.ms
print('son',say); yaz()
