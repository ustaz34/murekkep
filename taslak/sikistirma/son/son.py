import ctypes as ct, numpy as np, sys, time, os, random, json
here=os.path.dirname(os.path.abspath(__file__)); L=ct.CDLL(here+'/libson.so'); L.kosu.restype=ct.c_double; L.basvuru.argtypes=[ct.c_int,ct.c_double]
DD='/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/'
class Ayar(ct.Structure): _fields_=[('uzman',ct.c_int),('hiz',ct.c_int),('agirlik',ct.c_int),('metne',ct.c_uint8*256),('koda',ct.c_uint8*256),('harfler',ct.c_uint8*56)]
def tr(s): return [ord(c) if ord(c)<128 else c.encode('cp1254')[0] for c in s]
def ayar(metne,koda,g,hiz=150,agirlik=0x1C0002):
    a=Ayar(); a.hiz=hiz; a.agirlik=agirlik; m=metne.split() if isinstance(metne,str) else metne; k=koda.split() if isinstance(koda,str) else koda
    a.uzman=max(len(m),len(k)); 
    for i,c in enumerate(tr(' '.join(m)+' ')): a.metne[i]=c
    for i,c in enumerate(tr(' '.join(k)+' ')): a.koda[i]=c
    a.harfler[0]=32
    for i,c in enumerate(tr(''.join(g[1:]))): a.harfler[8+i]=c
    return a
def yukle(ad): b=np.frombuffer(open(DD+ad,'rb').read() if isinstance(ad,str) else ad,np.uint8).copy(); L.derlem(b.ctypes.data_as(ct.c_void_p),len(b)); return b
def olc(a,ham=0): return L.kosu(ct.byref(a),ham,None)
ES={0:'a',1:'b',2:'c',8:'K',10:'1',11:'2',12:'3',13:'4',14:'5',15:'6',30:'J',31:'L',33:'I',40:'U',41:'V',55:'W',63:'Z',65:'E',77:'T',81:'P',86:'B',90:'O',95:'S'}
def cevir(s): return [''.join(ES[int(x)] for x in b.split('.')) for b in s.split(',')]
