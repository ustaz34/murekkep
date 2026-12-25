# Benim dosyalarımdaki genel adlar başka dosyalarda da yazılıyor mu? (bütün sistem kopyasında)
import re, glob, os
K='/tmp/claude-0/s/919849602988/scratchpad/sazende/agac/kaynak/'
def adlar(y):
    s=open(y,encoding='utf-8').read(); s=re.sub(r'"(?:[^"\\]|\\.)*"','""',s); s=re.sub(r'#.*','',s)
    B='A-ZÇĞİÖŞÜÂÎÛ'; H='A-Za-zÇĞİÖŞÜçğıöşüâîûÂÎÛ0-9_'
    yaz=set(re.findall(rf'(?<![{H}])([{B}][{H}]*)\s*(?:[-+*/%&|^]|<<|>>|\*\.)?=(?!=)',s))
    sab=set(re.findall(rf'(?<![{H}])([{B}][{H}]*)\s*=',' '.join(re.findall(r'sabit (.*)',s))))
    iş=set(re.findall(rf'^iş ([{H}]+)',s,re.M)); 
    return yaz|iş|sab
ben={a:adlar(K+a+'.kalem') for a in ('saz','sazende')}
for y in sorted(glob.glob(K+'*.kalem')+[K+'../veri/gravur/gravur.kalem']):
    a=os.path.basename(y)[:-6]
    if a in ben: continue
    o=adlar(y)
    for b in ben:
        k=ben[b]&o
        if k: print(b,'<->',a,sorted(k))
print('saz & sazende', sorted(ben['saz']&ben['sazende']))
