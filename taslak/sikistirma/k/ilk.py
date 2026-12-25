from kesin import *
B=oku('0,44,0.1.2,0.1.60.36,40.14,8.13.31.70,35.81.13,0.59.62,76.70,70.86,81,31.43')
for ad in ('metin100.bin','gercek.bin'):
    for gad,g in (('G4',G4),('G3',G3)):
        yukle(ad,0,g)
        for sev in (3,2):
            p=par(B,g,sev=sev); t=time.time(); r=olc(p); print(ad,gad,'sev',sev,round(r),'karar',p.serbest[6],'atlanan %.2f'%(p.serbest[7]/p.serbest[6]),'%.2f sn'%(time.time()-t),flush=True)
