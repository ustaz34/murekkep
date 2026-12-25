from kesin3s import *
g=json.load(open('agac1.json')); ms=open('lab/d12.txt').readline().strip(); print(ms); B=oku(ms); yukle('gercek.bin',0,g)
def d(ser={},**k): return round(olc(par(B,g,ser=ser,**k)))
t=d(); print('taban',t)
print('w2',[(i,d({10:i})-t) for i in range(1,7)],flush=True)
print('w3',[(i,d({11:i})-t) for i in range(1,9)],flush=True)
print('w1',[(i,d({12:i})-t) for i in (1,2,3,4)],flush=True)
print('w4 ekle',[(i,d({13:i},W0=0x150002)-t) for i in range(1,8)],flush=True)
