# levha.py çıktı sütun ölçek dosyalar…: ekran görüntülerini yan yana dizer
import sys
from PIL import Image
ad, sut, olcek = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
im=[Image.open(f).convert('L') for f in sys.argv[4:]]
w=max(i.size[0] for i in im); h=max(i.size[1] for i in im)
sat=(len(im)+sut-1)//sut
W=Image.new('L',(sut*(w+8)-8,sat*(h+8)-8),150)
for i,x in enumerate(im): W.paste(x,((i%sut)*(w+8),(i//sut)*(h+8)))
if olcek>1: W=W.resize((W.width*olcek,W.height*olcek),0)
W.save(ad)
