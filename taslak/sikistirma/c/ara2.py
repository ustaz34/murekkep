# metin bağlam araması, ağaç sınıflarıyla, özellik başına ceza ile: ara2.py derlem N sn cikti başlangıç tohum cezaçarpanı [seçici]
from ortak import *
ad_,NN,sure,cik,bas,toh,cc=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),sys.argv[4],sys.argv[5],int(sys.argv[6]),float(sys.argv[7])
random.seed(toh)
CEZA={12:28,13:20,14:8,58:8,59:8,15:36,16:24,17:16,72:16,18:28,19:12,20:12,21:12,22:28,50:16,92:12,93:52,23:24,24:16,25:24,26:28,27:28,55:28,30:44,31:70,32:40,33:30,34:16,35:20,36:20,37:4,38:8,39:8,40:8,41:8,42:8,43:8,44:8,94:4,45:20,46:24,47:24,48:28,49:14,51:44,75:20,52:24,53:16,54:8,55:8,56:8,57:8,64:40,65:40,66:40,67:40,70:36,71:36,68:44,69:14,73:12,74:8,77:20,80:36,81:36,82:36,83:32,84:28,85:20,86:20,88:20,89:20,90:20,91:20,95:16,87:56,28:80,29:20}
izin=[k for k in range(12)]+[k for k in CEZA if k not in (28,29,68,73,74,77,53,52,58,59,75)]
d=kurulum(open(D+ad_,'rb').read())
def cezasi(ms):
    u=0
    for m in ms: u|=m
    return cc*(sum(CEZA.get(q,0) for q in range(128) if u>>q&1)+sum(bin(m).count('1')+1 for m in ms))
def kos(s=1e18): return d.kos(metinsec(d),lr=0.0046,w0=2/len(d.ms),sinir=s)
if os.path.exists(cik): bas=open(cik).readline().strip()
ms=mks(bas); d.kur(ms); en=kos()+cezasi(ms); print('T',d.T,'başlangıç',len(ms),round(en,1)); t0=time.time(); say=0
def yaz():
    open(cik,'w').write(adlar(d.ms)+'\n%.1f\n'%en); print('%5d %6d n=%d %.1f (%.1f) %s'%(time.time()-t0,say,len(d.ms),en,en-cezasi(d.ms),adlar(d.ms)),flush=True)
def sirala(): return random.choice(izin)
def rasgele():
    m=random.choice(d.ms) if random.random()<.8 else 0
    for _ in range(random.choice([1,1,2,3])): m^=1<<sirala()
    return m
def kullanilan():
    u=0
    for m in d.ms:u|=m
    return [q for q in range(128) if u>>q&1]
T0=float(os.environ.get('ISI','0'))
simdi=en; eniyi=(en,list(d.ms))
while time.time()-t0<sure:
    if len(d.ms)<NN:
        ey=None
        for _ in range(16):
            y=rasgele()
            if y in d.ms: continue
            d.ekle(y); r=kos()+cezasi(d.ms); say+=1; d.cikar(len(d.ms)-1)
            if ey is None or r<ey[0]: ey=(r,y)
        d.ekle(ey[1]); en=simdi=ey[0]; eniyi=(en,list(d.ms)); yaz(); continue
    isi=T0*(1-(time.time()-t0)/sure)
    esik=simdi-(isi*np.log(random.random()+1e-9) if isi>0 else 0)
    u=random.random()
    if u<.06: # bir özelliği her yerden kaldır ya da başkasına çevir
        ku=[q for q in kullanilan() if q in CEZA]
        if not ku: continue
        q=random.choice(ku); r2=random.choice([None]+izin); yeni=[]
        for m in d.ms:
            if m>>q&1:
                m^=1<<q
                if r2 is not None: m|=1<<r2
            yeni.append(m)
        if len(set(yeni))<len(yeni): continue
        eski=list(d.ms); d.kur(yeni); r=kos(esik-cezasi(yeni))+cezasi(yeni); say+=1
        if r<esik: simdi=r
        else: d.kur(eski); continue
    else:
        j=random.randrange(len(d.ms)); eski=d.ms[j]
        if u<.45: y=eski^(1<<sirala())
        elif u<.75:
            a=[q for q in range(128) if eski>>q&1]
            if not a: continue
            y=eski^(1<<random.choice(a))^(1<<sirala())
        else: y=rasgele()
        if y in d.ms or bin(y).count('1')>7: continue
        d.degis(j,y); ce=cezasi(d.ms); r=kos(esik-ce)+ce; say+=1
        if r<esik-1e-6: simdi=r
        else: d.degis(j,eski); continue
    en=simdi
    if simdi<eniyi[0]-.01: eniyi=(simdi,list(d.ms)); yaz()
d.kur(eniyi[1]); en=eniyi[0]; print('son',say); yaz()
