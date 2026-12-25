from son import *
g=json.load(open('../k/agac1.json')); s=open('../k/lab/e12.txt').readline().strip(); print(s)
s=','.join('.'.join(x for x in b.split('.') if int(x) in ES) for b in s.split(',')); m=cevir(s); k=['a']*12
for ad in ('gercek.bin','son.bin'):
    yukle(ad); t=time.time(); r=olc(ayar(m,k,g)); print(ad,round(r),'%.2f sn'%(time.time()-t),' '.join(m))
yukle('gercek.bin'); m2=[b.replace('Z','W') for b in m]; print('W',round(olc(ayar(m2,k,g)))); m2=[b.replace('Z','Y') for b in m]; print('Y',round(olc(ayar(m2,k,g))))
