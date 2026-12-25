from akis import *
import time
d=Derlem(open(D+'metin100.bin','rb').read(),0,1)
t=time.time(); 
for k in range(10): d.on={}; d.akis(mk('0.1.%d'%(2+k)))
print('akış %.4f'%((time.time()-t)/10)); d.kur(mks(',0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,12,12.13,0.18,e')); c1=d.oz(0)[d.by]
t=time.time(); 
for k in range(10): r=d.kos([d.no,c1,d.dolu*2+(d.dr&1)],lr=0.0046)
print('koşu %.4f'%((time.time()-t)/10),r)
