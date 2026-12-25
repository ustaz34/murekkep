# yanyana.py çıktı.png ölçek a.png b.png …
import sys
from PIL import Image
o,k,*a=sys.argv[1:]; k=int(k)
W=Image.new('L',(len(a)*(360*k+8),512*k),128)
for i,n in enumerate(a): W.paste(Image.open(n).convert('L').resize((360*k,512*k),0),(i*(360*k+8),0))
W.save(o)
