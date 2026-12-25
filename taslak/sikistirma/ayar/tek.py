import subprocess,sys
# tek.py program derlem kip ayardosyasi
p,ad,kip,f=sys.argv[1:5]
alan=[l for l in open(f,'rb').read().split(b'\n\n')][-1]
b=open(f,'rb').read()
if b.startswith(b'#'): pass
import re
# log satirinin sonundaki ayar: "... harf)  uzmanlar\tharfler\thiz\tagirlik"
m=re.findall(rb'harf\)  ([^\t]*)\t(.{48})\t(-?\d+)\t(-?\d+)\n',b,re.S)
u,h,hz,ag=m[-1]
r=subprocess.run(['./'+p,ad,kip,'0','1',hz,ag,u,h],capture_output=True); print(p,r.stdout.split(b'\t')[0].decode())
