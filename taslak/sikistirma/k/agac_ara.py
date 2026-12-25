# Simge tablosu araması: iki simgeyi değiştir, küçülürse tut. agac_ara.py bağlamdosyası sn çıktı tohum [derlem]
from kesin3 import *
L.ref_al.argtypes=[ct.c_int,ct.c_double]
ms=open(sys.argv[1]).readline().strip(); B=oku(ms); sure=float(sys.argv[2]); cik=sys.argv[3]; random.seed(int(sys.argv[4])); ad=sys.argv[5] if len(sys.argv)>5 else 'gercek.bin'
g=json.load(open(cik)) if os.path.exists(cik) else list(G3)
aday=[c for c in 'vchf79_KAEDTxj\'/<]{}!%&|?ŞIiBMSRTPLHGYÜÖĞÇ' if c not in ''.join(g)]
def d(g):
    yukle(ad,0,g); return olc(par(B,g))
en=d(g); L.ref_al(1,en*.001); t0=time.time(); say=0; print(round(en),g,flush=True)
while time.time()-t0<sure:
    h=[list(x) for x in g]; u=random.random()
    if u<.2: # dışarıdan bir simge al
        a=random.randrange(1,7); i=random.randrange(8); c=random.choice(aday); eski=h[a][i]; h[a][i]=c; degisen=(eski,c)
    elif u<.6: # aynı satırda iki yeri değiştir
        a=random.randrange(1,7); i,j=random.sample(range(8),2); h[a][i],h[a][j]=h[a][j],h[a][i]; degisen=None
    else:
        a,b=random.sample(range(1,7),2); i,j=random.randrange(8),random.randrange(8); h[a][i],h[b][j]=h[b][j],h[a][i]; degisen=None
    y=[''.join(x) for x in h]; r=d(y); say+=1
    if r<en-.5:
        g=y; en=r; L.ref_al(1,en*.001)
        if degisen: aday.remove(degisen[1]); aday.append(degisen[0])
        json.dump(g,open(cik,'w'),ensure_ascii=False); print(int(time.time()-t0),say,round(en),g,flush=True)
print('son',say,round(en),g)
