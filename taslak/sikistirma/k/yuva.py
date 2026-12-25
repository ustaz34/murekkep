from kesin import *
B=oku('0,44,0.1.2,0.1.60.36,40.14,8.13.31.70,35.81.13,0.59.62,76.70,70.86,81,31.43')
def d(iki=0,**k):
    p=par(B,G3,**k); p.serbest[1]=iki; r=olc(p); return round(r)
for ad in ('gercek.bin','son.bin'):
    yukle(ad,0,G3); print(ad)
    for mb in (3,4,5,6): print(mb,'MB tek',d(boy=mb<<18),'iki yönlü (toplam)',d(1,boy=mb<<18),'(bayt)',d(2,boy=mb<<18),'sev2 tek',d(boy=mb<<18,sev=2),'sev2 iki',d(1,boy=mb<<18,sev=2),flush=True)
