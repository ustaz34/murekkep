# Kod bağlamları: kesin modelle tepe tırmanışı. ara_kod.py N sn çıktı başlangıç tohum [ek özellikler]
from kesin3 import *
NN,sure,cik,bas,toh=int(sys.argv[1]),float(sys.argv[2]),sys.argv[3],sys.argv[4],int(sys.argv[5]); random.seed(toh)
izin=list(range(1,20))+[28,29]+[int(x) for x in (sys.argv[6].split('.') if len(sys.argv)>6 and sys.argv[6] else [])]
SECS=[int(x) for x in os.environ.get('SEC','3').split(',')]
yukle('kod.bin',1)
def kos(bag,sec):
    p=par([sorted(b) for b in bag],None,ham=1,ser={3:sec}); return olc(p)+sum(len(b)+1 for b in bag)
if os.path.exists(cik): bas=open(cik).readline().strip()
bag=[frozenset(b)-{0} for b in oku(bas)]; bag=[b or frozenset([1]) for b in bag]; bag=list(dict.fromkeys(bag)); t0=time.time(); say=0
rs=[(kos(bag,s),s) for s in SECS]; print(rs); en,sec=min(rs)
def yaz():
    s=','.join('.'.join(map(str,sorted(b))) for b in bag); open(cik,'w').write(s+'\n%.1f sec %d\n'%(en,sec)); print('%5d %6d n=%d %.1f sec %d %s'%(time.time()-t0,say,len(bag),en,sec,s),flush=True)
def rasgele():
    m=set(random.choice(bag)) if random.random()<.7 else set()
    for _ in range(random.choice([1,1,2,3])): m^={random.choice(izin)}
    return frozenset(m)
while time.time()-t0<sure:
    if len(bag)<NN:
        ad=[]
        for _ in range(12):
            y=rasgele()
            if y and y not in bag: ad.append((kos(bag+[y],sec),y)); say+=1
        en,y=min(ad,key=lambda z:z[0]); bag.append(y); yaz(); continue
    yeni=list(bag); s2=sec; u=random.random(); j=random.randrange(len(bag))
    if u<.04 and len(SECS)>1: s2=random.choice(SECS)
    elif u<.5: yeni[j]=bag[j]^{random.choice(izin)}
    elif u<.8: yeni[j]=bag[j]^{random.choice(sorted(bag[j]))}^{random.choice(izin)}
    else: yeni[j]=rasgele()
    if not yeni[j] or len(yeni[j])>7 or len(set(yeni))<len(yeni): continue
    if yeni==bag and s2==sec: continue
    r=kos(yeni,s2); say+=1
    if r<en-1e-6: bag=yeni; en=r; sec=s2; yaz()
yaz()
