from kesin3s import *
g=json.load(open('agac1.json')); ms=open('lab/d12.txt').readline().strip(); B=oku(ms); yukle('gercek.bin',0,g)
def d(ser={},**k): return round(olc(par(B,g,ser=ser,**k)))
t=d(); print('taban',t)
print('w3',[(i,d({11:i})-t) for i in range(19,26)],flush=True)
