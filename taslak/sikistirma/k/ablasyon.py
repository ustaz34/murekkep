# Her özelliği tek tek çıkarınca (yerine bir şey koymadan) kayıp
from kesin3 import *
g=json.load(open('agac1.json')); ms=open('lab/c12.txt').readline().strip(); B=oku(ms); yukle('gercek.bin',0,g)
def d(B): return round(olc(par(B,g)))
t=d(B); print('taban',t,ms)
for f in sorted({x for b in B for x in b}):
    C=[[x for x in b if x!=f] for b in B]; C=[b for i,b in enumerate(C) if b and b not in C[:i]]
    print(f,d(C)-t,'bağlam',len(C),flush=True)
