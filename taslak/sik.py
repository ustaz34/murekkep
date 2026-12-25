# Sıkıştırma denemesi: BWT + MTF + uyarlamalı ikili aritmetik kodlama, birkaç bağlam modeliyle (tahmini bit sayısı)
import sys, math, lzma, bz2, zlib, glob
import numpy as np
def bwt(b):
    n=len(b)+1
    s=np.frombuffer(b,dtype=np.uint8).astype(np.int64)+1
    s=np.append(s,0)
    r=s.copy(); k=1
    sa=np.argsort(r,kind='stable')
    while True:
        key=r*(n+300)+np.append(r[k:],np.zeros(k,dtype=np.int64)) if k<n else r
        sa=np.argsort(key,kind='stable'); ks=key[sa]
        nr=np.zeros(n,dtype=np.int64); nr[sa]=np.cumsum(np.append(0,(ks[1:]!=ks[:-1]).astype(np.int64)))
        r=nr
        if r.max()==n-1: break
        k*=2
    return [ (s[i-1]-1) if i>0 else -1 for i in sa]
class P:
    __slots__=('a','b')
    def __init__(s): s.a=0.5; s.b=0.5
    def c(s,bit,r1=1/16,r2=1/128):
        p=(s.a+s.b)/2; p=min(max(p,1/4096),1-1/4096)
        co=-math.log2(p if bit else 1-p)
        s.a+=(bit-s.a)*r1; s.b+=(bit-s.b)*r2
        return co
from collections import defaultdict
def mtfkod(L):
    tab=list(range(256)); out=[]
    for c in L:
        if c<0: continue
        i=tab.index(c); tab.pop(i); tab.insert(0,c); out.append(i)
    return out
def model(rs):
    m=defaultdict(P); top=0; a=b=0
    for r in rs:
        q=(min(a,3))*4+min(b,3)
        # 0 mı?
        bit=int(r==0); top+=m[('z',a.bit_length() if a<8 else 4,b.bit_length() if b<8 else 4)].c(bit)
        if not bit:
            v=r-1; n=(v+1).bit_length()-1
            ctx=min(a.bit_length(),4)
            for i in range(n): top+=m[('u',i,ctx)].c(1)
            if n<8: top+=m[('u',n,ctx)].c(0)
            node=1
            for i in range(n-1,-1,-1):
                bt=((v+1)>>i)&1; top+=m[('m',n,node)].c(bt); node=node*2+bt
        b=a; a=r
    return top/8
data=b''.join(open(f,'rb').read() for f in sys.argv[1:])
try: data=data.decode('utf-8').encode('cp1254','replace')
except: pass
print('ham',len(data),'gzip',len(zlib.compress(data,9)),'bz2',len(bz2.compress(data,9)),'xz',len(lzma.compress(data,format=lzma.FORMAT_RAW,filters=[{'id':lzma.FILTER_LZMA2,'preset':9|lzma.PRESET_EXTREME,'lc':3,'pb':0}])))
L=bwt(data); rs=mtfkod(L); print('bwt+mtf+ikili',round(model(rs)))
