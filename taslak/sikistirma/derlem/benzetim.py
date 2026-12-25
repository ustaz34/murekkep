# ~200 KB'lik son hâl benzetimi: gerçek kaynak + Kalem'e çevrilmiş örnek motorlar + düzyazı + sıkı veri
import random, re
def oku(ad): return open(ad,encoding='utf-8').read()
def b(s):
    s=s.replace('\t','    ')
    return s.encode('cp1254','ignore')
gercek=open('metin.bin','rb').read()
# gerçek metnin sonundaki "0, (dolap) , 0" bölümünü ayır
sis,_,son=gercek.partition(b'\0')
yap=oku('/home/user/murekkep/kaynak/yaprak.kalem') if b'#: yaprak' not in sis else ''
R=random.Random(5)
alf='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ()'
def sikiveri(n):   # ağ ağırlığı gibi: 6 bitlik düzgün dağılım
    return ''.join(R.choice(alf) for _ in range(n))
def tepeli(n):     # tepeli dağılım (harita, nicemlenmiş ağırlık)
    return ''.join(alf[max(0,min(63,int(R.gauss(20,5))))] for _ in range(n))
belge=oku('/home/user/murekkep/belgeler/defter.md')
parca=[sis.decode('cp1254'),
 ('#: yaprak\n'+yap) if yap else '',
 oku('kalemce_motor.txt'), oku('kalemce_dunya.txt'), oku('kalemce_saz.txt'), oku('kalemce_makamlar.txt'),
 oku('kalemce_hat.txt'), oku('kalemce_gravur.txt'), oku('kalemce_yaprak-oku.txt')[:22000],
 '\n#: şair\nAğ = "'+sikiveri(4000)+'"\nAğ2 = "'+tepeli(2500)+'"\n']
s='\n'.join(p for p in parca if p)
out=b(s)+b'\0'+b('#: kılavuz\n'+belge)+b'\0'
open('metin200.bin','wb').write(out)
print(len(out))
