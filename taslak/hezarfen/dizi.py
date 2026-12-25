# dizi.py çıktı.png dizin ad,ad… ölçek
import sys
from PIL import Image
o,d,a,k=sys.argv[1],sys.argv[2],sys.argv[3].split(','),int(sys.argv[4])
W=Image.new('L',(len(a)*(360*k+8),512*k),128)
for i,n in enumerate(a): W.paste(Image.open(f'{d}/{n}.png').convert('L').resize((360*k,512*k),0),(i*(360*k+8),0))
W.save(o)
