# Metin bağlam araması: k/ozellik.h özellikleriyle, grup maliyetli. ara3.py derlem N sn cikti başlangıç|- tohum cc
import sys; sys.path.insert(0,'..')
import kesin as KS
from akis import *
import random
import json; G3=json.load(open('../agac1.json')); ad_,NN,sure,cik,bas,toh,cc=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]),sys.argv[4],sys.argv[5],int(sys.argv[6]),float(sys.argv[7]); random.seed(toh)
veri=open(D+ad_,'rb').read(); KS.yukle(ad_,0,G3)
boy=np.zeros(256,np.int32); kod=np.zeros(256,np.uint32)
for v in range(256): boy[v]=11; kod[v]=7<<8|v
for k,x in enumerate(G3):
    t=KS.tr(x); e={1:0,8:3,4:2,16:4}[len(t)]
    for j,c in enumerate(t): boy[c]=3+e; kod[c]=k<<e|j
d=Derlem(veri,0,0,3); L.agac_ver(P(boy),P(kod)); d.T=L.karar_sayisi(); d.X=np.zeros((d.T,32),np.int16); d._karar()
a=np.array([(k+1)>>1 for k in range(16)],np.int32); L.durum_kur(P(a),15)
for k in range(103):
    o=np.zeros(d.n,np.uint32); KS.L.ozellik(k,P(o)); L.ozellik_koy(k,P(o))
d.f={}
s1=(d.oz(7)&7)[d.by].astype(int); s3=(d.oz(7)&511)[d.by].astype(int); kip=d.oz(8)[d.by].astype(int); no=d.no.astype(int)
S1=(no*8+s1).astype(np.uint16); S3=s3.astype(np.uint16)
GR={}  # özellik -> (grup, ek bayt)
GB={'dizi':0,'toplu':20,'im':32,'nok':16,'H':32,'F':36,'w':20,'fw':28,'st':8,'ilk':44,'ilksoz':36,'sh':20,'u5':68,'u7':68,'eb':68,'T1':44,'T2':52,'cagri':56,'cag2':44,'derin':64,'der2':64,'yigin':90,'arg':20,'soz':16,'esit':14,'kb':24,'x':0}
def g(ks,gr,e): 
    for k in ks: GR[k]=(gr,e)
g(range(6),'x',0); g([8],'x',0); g([10],'dizi',4); g(range(11,17),'dizi',12); g([17],'dizi',0); g(range(20,26),'toplu',12); g([26],'toplu',0); g([30,31,32],'im',12); g([33],'im',0); g([35,36,37],'nok',12); g([40],'H',0); g([41,42,43],'H',24); g([44],'F',0); g([45,46,47],'F',24); g([50,51,52],'w',10); g([95,96],'fw',10); g([97],'der2',0); g([98],'cag2',0); g([101],'T2',0); g([102],'T1',0); g([55,56],'st',12); g([63],'st',32); g([57],'st',4); g([58],'ilk',0); g([59,60],'ilk',8); g([61],'ilksoz',0); g([62],'sh',0); g([65],'u5',0); g([66,67],'u5',10); g([71],'u5',20); g([68],'u7',0); g([69],'u7',10); g([70],'eb',0); g([75,76],'T1',4); g([77,78],'T2',4); g([80],'cagri',0); g([81],'derin',0); g([82],'yigin',0); g([83],'arg',0); g([84],'soz',0); g([85],'esit',0); g([86],'kb',0); g([90,91,92,93,94],'x',8)
izin=sorted(GR)
def cezasi(ms):
    u=set(); 
    for m in ms: u|={q for q in range(128) if m>>q&1}
    grs={GR[q][0] for q in u}
    return cc*(sum(GB[x] for x in grs)+sum(GR[q][1] for q in u)+sum(bin(m).count('1')+1 for m in ms))
def kos(s=1e18): return d.kos([S1,(d.dolu.astype(np.uint16)*4+kip).astype(np.uint16),S3],lr=0.0046,w0=2.2/len(d.ms),esik=.0078,sinir=s)
if os.path.exists(cik): bas=open(cik).readline().strip()
ms=mks(bas); d.kur(ms); en=kos()+cezasi(ms); L.ref_ver(1,C.c_double(en*.0012)); print('T',d.T,'başlangıç',len(ms),round(en,1),flush=True); t0=time.time(); say=0
def yaz():
    open(cik,'w').write(adlar(d.ms)+'\n%.1f\n'%en); print('%5d %6d n=%d %.1f (%.1f) %s'%(time.time()-t0,say,len(d.ms),en,en-cezasi(d.ms),adlar(d.ms)),flush=True)
def rasgele():
    m=random.choice(d.ms) if random.random()<.8 else 0
    for _ in range(random.choice([1,1,2,3])): m^=1<<random.choice(izin)
    return m
def kullanilan():
    u=0
    for m in d.ms:u|=m
    return [q for q in range(128) if u>>q&1]
while time.time()-t0<sure:
    if len(d.ms)<NN:
        L.ref_ver(0,C.c_double(0)); ey=None
        for _ in range(16):
            y=rasgele()
            if y in d.ms or not y: continue
            d.ekle(y); r=kos()+cezasi(d.ms); say+=1; d.cikar(len(d.ms)-1)
            if ey is None or r<ey[0]: ey=(r,y)
        d.ekle(ey[1]); en=kos()+cezasi(d.ms); L.ref_ver(1,C.c_double(en*.0012)); yaz(); continue
    u=random.random()
    if u<.1:
        q=random.choice(kullanilan()); r2=random.choice([None]+izin); yeni=[]
        for m in d.ms:
            if m>>q&1:
                m^=1<<q
                if r2 is not None: m|=1<<r2
            yeni.append(m)
        if len(set(yeni))<len(yeni) or 0 in yeni: continue
        eski=list(d.ms); d.kur(yeni); ce=cezasi(yeni); r=kos(en-ce)+ce; say+=1
        if r>=en-1e-6: d.kur(eski); continue
    else:
        j=random.randrange(len(d.ms)); eski=d.ms[j]
        if u<.45: y=eski^(1<<random.choice(izin))
        elif u<.75:
            a=[q for q in range(128) if eski>>q&1]
            y=eski^(1<<random.choice(a))^(1<<random.choice(izin))
        else: y=rasgele()
        if y in d.ms or not y or bin(y).count('1')>7: continue
        d.degis(j,y); ce=cezasi(d.ms); r=kos(en-ce)+ce; say+=1
        if r>=en-1e-6: d.degis(j,eski); continue
    en=r; L.ref_ver(1,C.c_double(en*.0012)); yaz()
print('son',say); yaz()
