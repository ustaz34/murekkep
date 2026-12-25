from deney import son
import subprocess,numpy as np
u,h,hz,ag=son('y1.txt.log'); r=subprocess.run(['./pay','yazi.bin','0',hz,ag,u,h],capture_output=True); f=np.frombuffer(r.stdout,np.float32); B=open('yazi.bin','rb').read(); print(r.stderr.decode())
kat={}
bas=True; n=0; prevs=0
def ekle(k,c): a=kat.setdefault(k,[0,0]); a[0]+=1; a[1]+=c
word=set(range(48,58))|set(range(65,91))|set(range(97,123))|{95}|{x for x in range(192,256) if x not in(215,247)}
once=10
for i,x in enumerate(B):
    c=float(f[i])
    if bas and x==32: ekle('girinti boşluğu',c); n+=1
    else:
        if bas: ekle('satırın ilk harfi (girinti bitişi)',c)
        elif x==32: ekle('boşluk',c)
        elif x==10: ekle('satır sonu',c)
        elif x in range(48,58) and once not in word: ekle('sayının ilk rakamı',c)
        elif x in range(48,58): ekle('sonraki rakam',c)
        elif x in word and once not in word: ekle('sözcüğün ilk harfi',c)
        elif x in word: ekle('sözcüğün devamı',c)
        else: ekle('noktalama',c)
        bas=False
    if x==10: bas=True
    once=x
for k,(a,c) in sorted(kat.items(),key=lambda z:-z[1][1]): print('%-36s %7d  %8.0f bayt  %.2f bit'%(k,a,c/8,c/a))
