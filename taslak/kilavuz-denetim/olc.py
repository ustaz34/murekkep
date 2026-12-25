# iş iş karakter dökümü
import sys,re
t=open(sys.argv[1],encoding='utf8').read()
bl=re.split(r'\n\n(?=\S)',t)
for b in bl:
    code=re.sub(r'#.*','',b) if not b.startswith('hurufat') else b
    lines=[l for l in b.split('\n')]
    ad=next((l for l in lines if l and not l.startswith('#')),lines[0])[:40]
    com=sum(len(re.sub(r'\s*$','',l)[l.find('#'):]) for l in lines if '#' in l and '"#' not in l and "'#'" not in l)
    print(f'{len(b)+2:6} harf, açıklama {com:5}, {len(lines):3} satır  {ad}')
print(len(t))
