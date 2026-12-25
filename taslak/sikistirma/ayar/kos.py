import subprocess,sys,json
# kos.py derlem kip saniye tohum cikti [uzmanlar harfler hiz agirlik ceza]
def tr(s): return b''.join(c.encode('latin1') if ord(c)<128 else c.encode('cp1254') for c in s)
a=sys.argv; ad,kip,sn,toh,cik=a[1:6]
try: son=open(a[6],'rb').read().strip(b'\n').split(b'\t')
except Exception: son=None
u,h,hiz,ag=(son[2],None,None,None) if son else (tr(a[6]),tr(a[7]),b'150',b'1835010')
if son:
    alan=open(a[6],'rb').read().rstrip(b'\n').split(b'\t'); u=alan[2]; ag=alan[-1]; hiz=alan[-2]; h=b'\t'.join(alan[3:-2])
ceza=(a[-1] if a[-1].startswith('c') else 'c2')[1:]
r=subprocess.run([b'./ara',ad.encode(),kip.encode(),sn.encode(),toh.encode(),hiz,ag,u,h,ceza.encode()],stdout=subprocess.PIPE,stderr=open(cik+'.log','wb'))
open(cik,'wb').write(r.stdout)
