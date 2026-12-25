from kesin import *
B=oku('0,44,0.1.2,0.1.60.36,40.14,8.13.31.70,35.81.13,0.59.62,76.70,70.86,81,31.43')
yukle('gercek.bin',0,G3)
def d(**k): p=par(B,G3,**k); r=olc(p); return round(r), round(p.serbest[7]/p.serbest[6],2)
print('taban',d())
for k,v in dict(A=(200,240,320,360),W0=(600000,800000,1100000,1300000),esik=(0,1,2,8,16,32),enust=(60,127,500,1000),smc=(1,2,5),karma=(0,2),son=(2,4,8,16,32),stbit=(12,14),denet=(0,),boy=(1<<18,1<<19,1<<20,7<<17,1<<21,1<<22)).items():
    print(k,[(x,)+d(**{k:x}) for x in v],flush=True)
