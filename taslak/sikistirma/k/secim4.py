from kesin3s import *
g=json.load(open('agac1.json')); ms=open('lab/d12.txt').readline().strip(); print(ms); B=oku(ms); yukle('gercek.bin',0,g)
def d(ser={},**k): return round(olc(par(B,g,ser=ser,**k)))
t=d(); print('taban',t)
print('w3',[(i,d({11:i})-t) for i in range(9,19)],flush=True)
print('w1 ile w3=8',[(i,d({12:i,11:8})-t) for i in (0,1,6,7,8)],flush=True)
print('w1',[(i,d({12:i})-t) for i in (6,8)],flush=True)
