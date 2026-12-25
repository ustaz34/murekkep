import ctypes as ct, numpy as np, sys, time, os, random
here=os.path.dirname(os.path.abspath(__file__)); L=ct.CDLL(here+'/libkesin2.so'); DD='/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/'
class Par(ct.Structure): _fields_=[('n',ct.c_int),('uz',ct.c_int*20),('oz',(ct.c_uint8*8)*20),('A',ct.c_int),('W0',ct.c_int),('esik',ct.c_int),('enust',ct.c_int),('sev',ct.c_int),('boy',ct.c_int),('denet',ct.c_int),('karma',ct.c_int),('son',ct.c_int),('apm',ct.c_int),('apmh',ct.c_int),('secim',ct.c_int*3),('stbit',ct.c_int),('ek',ct.c_int*8),('agac',ct.c_uint8*128),('smc',ct.c_int),('ham',ct.c_int),('serbest',ct.c_int*8)]
L.kosu.restype=ct.c_double
def tr(s): return [ord(c) if ord(c)<128 else c.encode('cp1254')[0] for c in s]
G3=[' ','\n=,().:;','-+*"#>[]','aeıioöuü','rnlykdtm','sbğgpzşç','01234568']
G4=[' ','\n=,(',')[]+-*:;".#<>\'/{','aeıiuüoö','nrldkytm','sbşzpğçvghcf79_x','01234568']
def par(bag,g=G4,**k):
    p=Par(); p.n=len(bag)
    for i,b in enumerate(bag):
        p.uz[i]=len(b)
        for j,x in enumerate(b): p.oz[i][j]=x
    d=dict(A=277,W0=0,esik=4,enust=1000,sev=3,boy=3<<18,denet=1,karma=1,son=1,apm=0,apmh=6,stbit=16,smc=3,ham=0); d.update(k)
    if not d['W0']: d['W0']=int(2.2*15460000/3/len(bag))
    ser=d.pop('ser',{}); [L.ser(i,ser.get(i,0)) for i in range(32)]; sb=d.pop('sb',(3,2,1))
    for a,b in d.items(): setattr(p,a,b)
    p.serbest[0],p.serbest[1],p.serbest[2]=sb
    if g:
        off=0
        for i,x in enumerate(g[1:],1):
            t=tr(x); e=0
            while 1<<e<len(t): e+=1
            assert 1<<e==len(t),(x,len(t)); p.ek[i]=e
            for j,c in enumerate(t): p.agac[off+j]=c
            off+=1<<e
        p.ek[7]=8
    return p
def siniflar(g=G4):
    s=np.full(256,7,np.uint8)
    for i,x in enumerate(g):
        for c in tr(x): s[c]=i
    return s
def yukle(ad,kod=0,g=G4):
    b=np.frombuffer(open(DD+ad,'rb').read() if isinstance(ad,str) else ad,np.uint8).copy(); s=siniflar(g); L.derlem(b.ctypes.data_as(ct.c_void_p),len(b),kod,s.ctypes.data_as(ct.c_void_p)); return b
def olc(p): return L.kosu(ct.byref(p),None)
def oku(s): return [[int(x) for x in b.split('.')] for b in s.split(',')]
