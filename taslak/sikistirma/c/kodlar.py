import collections, itertools
b=open('/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/metin200.bin','rb').read()
s=[c for _,c in collections.Counter(b).most_common()]; n=len(b)
cum=[0]
for c in s: cum.append(cum[-1]+c)
def ort(bs,ham=8): # m tekli önek, sonra bs[m] bit; sınıflar bitince ham bitler
    r=0; t=0
    for m,k in enumerate(bs):
        e=min(r+(1<<k),len(s)); t+=(cum[e]-cum[r])*(m+1+k); r=e
    t+=(cum[len(s)]-cum[r])*(len(bs)+ham); return t/n,r
R=[]
for L in range(3,8):
    for bs in itertools.product(range(0,6),repeat=L):
        o,r=ort(bs); 
        if r<=64: R.append((o,r,bs))
R.sort(); 
for x in R[:12]: print('%.3f'%x[0],x[1:])
print('EG2 60',ort((2,3,4,5)))
# iki düzeyli: ilk d karar bir sınıf seçer (2^d sınıf), her sınıfın kendi ek biti var (artan)
R=[]
for d in (2,3,4):
    for bs in itertools.combinations_with_replacement(range(0,6),(1<<d)-1):
        r=0;t=0
        for k in bs:
            e=min(r+(1<<k),len(s)); t+=(cum[e]-cum[r])*(d+k); r=e
        t+=(cum[len(s)]-cum[r])*(d+8)
        if r<=64: R.append((t/n,r,d,bs))
R.sort()
for x in R[:8]: print('%.3f'%x[0],x[1:])
