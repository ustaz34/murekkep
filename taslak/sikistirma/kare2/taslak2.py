from PIL import Image
import numpy as np
T=open('../ayar/yazi.bin','rb').read()[1766:]
def kayan(son,px,dolu,aralik,sol=0):
    L=T[:son].split(b'\n')[-(512//aralik):]
    a=np.zeros((512,384),np.uint8)
    for i,l in enumerate(L):
        for x,d in enumerate(l):
            if d>32:
                k=sol+x*px
                if k+dolu<384: a[i*aralik,k:k+dolu]=1
                if aralik>=3 and k+dolu<384: a[i*aralik+1,k:k+dolu]=1
    return Image.fromarray((1-a[:,:360]).astype(np.uint8)*255)
ims=[kayan(76000,3,2,1),kayan(76000,3,2,2),kayan(76000,3,3,2),kayan(76000,4,3,2),kayan(76000,3,2,3)]
W=Image.new('L',(5*372,524),128)
for i,m in enumerate(ims): W.paste(m,(i*372+6,6))
W.save('taslak2.png')
