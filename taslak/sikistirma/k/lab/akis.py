import ctypes as C, numpy as np, time, os, sys
L=C.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libakis.so'))
L.karistir.restype=C.c_double
P=lambda a:a.ctypes.data_as(C.c_void_p)
D='/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/'
class Derlem:   # kitaplık tek bir derlemi bellekte tutar; süreç başına bir Derlem
    def __init__(s,veri,kod=0,agac=1,adim=2):
        s.b=np.frombuffer(veri,dtype=np.uint8).copy(); s.n=len(s.b); s.kod=kod; s.adim=adim
        s.T=L.kur(P(s.b),s.n,kod,agac); s.on={}; s.X=np.zeros((s.T,32),dtype=np.int16); s._karar(); s.smlim=255.; s.dlt=0.4
    def _karar(s):
        s.bit=np.zeros(s.T,np.uint8); s.dr=np.zeros(s.T,np.uint8); s.no=np.zeros(s.T,np.uint16); s.by=np.zeros(s.T,np.int32)
        L.karar_al(P(s.bit),P(s.dr),P(s.no),P(s.by)); s.f={}
    def oz(s,k):
        if k not in s.f: a=np.zeros(s.n,np.uint32); L.ozellik_al(k,P(a)); s.f[k]=a
        return s.f[k]
    def akis(s,m):
        if m not in s.on:
            o=np.zeros(s.T,np.int16); v=np.zeros(s.T,np.uint8)
            if m<0: L.akis_eslesme(*[int(x) for x in {-1:(28,29),-2:(60,61),-3:(62,63)}[m]],C.c_float(s.smlim),P(o),P(v))
            else:
                fl=np.array([q for q in range(128) if m>>q&1],dtype=np.int32); L.akis(P(fl),len(fl),C.c_float(s.smlim),C.c_float(s.dlt),P(o),P(v),s.adim)
            if len(s.on)>400: s.on.pop(next(iter(s.on)))
            s.on[m]=(o,v)
        return s.on[m]
    def kur(s,ms):   # sütunları doldur
        s.ms=list(ms); s.dolu=np.zeros(s.T,np.uint8)
        for j,m in enumerate(s.ms): o,v=s.akis(m); s.X[:,j]=o; s.dolu+=v if m>=0 else 0
    def degis(s,j,m):
        o,v=s.akis(s.ms[j]); 
        if s.ms[j]>=0: s.dolu-=v
        o,v=s.akis(m); s.X[:,j]=o; s.ms[j]=m
        if m>=0: s.dolu+=v
    def ekle(s,m): o,v=s.akis(m); s.X[:,len(s.ms)]=o; s.ms.append(m); s.dolu+=v if m>=0 else 0
    def cikar(s,j):
        o,v=s.akis(s.ms[j]); 
        if s.ms[j]>=0: s.dolu-=v
        s.ms.pop(j); s.X[:,j:31]=s.X[:,j+1:32].copy(); 
    def kos(s,sel,lr=0.006,w0=0.2,esik=0.0078,apm=0,apmr=1/64,as0=None,as1=None,bayt=None,sinir=1e18,lrson=0,lrT=0):
        sel=[np.ascontiguousarray(x,dtype=np.uint16) for x in sel]; ptr=(C.c_void_p*len(sel))(*[x.ctypes.data for x in sel])
        a0=np.ascontiguousarray(as0,dtype=np.uint16) if as0 is not None else None; a1=np.ascontiguousarray(as1,dtype=np.uint16) if as1 is not None else None
        return L.karistir(P(s.X),len(s.ms),len(sel),ptr,C.c_float(lr),C.c_float(w0),C.c_float(esik),apm,C.c_float(apmr),P(a0) if a0 is not None else None,P(a1) if a1 is not None else None,P(bayt) if bayt is not None else None,C.c_double(sinir),C.c_float(lrson),C.c_float(lrT))
def mk(s): # "0.1.2" -> maske
    if s=='e': return -1
    if s=='e8': return -2
    if s=='e3': return -3
    m=0
    for x in s.replace('-','.').split('.'):
        if x!='' : m|=1<<int(x)
    return m
def mks(s): return [mk(x) for x in s.split(',')]
def ad(m): return {-1:'e',-2:'e8',-3:'e3'}[m] if m<0 else '.'.join(str(q) for q in range(128) if m>>q&1)
def adlar(ms): return ','.join(ad(m) for m in ms)
