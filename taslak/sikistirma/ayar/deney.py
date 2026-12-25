# deney.py: ayar.c'nin degistirilmis kopyalarini derleyip ayni ayarla tartar
import subprocess,re,sys,os,hashlib
KAY=open('ayar.c').read(); OZ=open('ozellikler.h').read(); ARA=open('ara.c').read()
def kur(ad,deg=(),oz=()):
    a,o=KAY,OZ
    for x,y in deg:
        assert x in a,(ad,x); a=a.replace(x,y)
    for x,y in oz:
        assert x in o,(ad,x); o=o.replace(x,y)
    a=a.replace('#include "ozellikler.h"',o)
    s=ARA.replace('#include "ayar.c"',a); f='/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/d_'+hashlib.md5(s.encode()).hexdigest()[:8]
    if not os.path.exists(f):
        open(f+'.c','w').write(s); subprocess.check_call(['gcc','-O3','-march=native','-w','-I.','-o',f,f+'.c','-lm'])
    return f
def son(f):
    b=open(f,'rb').read(); m=re.findall(rb'harf\)  ([^\t]*)\t(.{48})\t(-?\d+)\t(-?\d+)\n',b,re.S); return m[-1]
def olc(prog,ayar,ad='yazi.bin',kip='0'):
    u,h,hz,ag=ayar; r=subprocess.run([prog,ad,kip,'0','1',hz,ag,u,h],capture_output=True); return float(r.stdout.split(b'\t')[0])
