from PIL import Image
import numpy as np
T=open('../ayar/yazi.bin','rb').read()[1766:]
def ham(son,row,kes,bosluk=True):
    L=T[:son].split(b'\n')[:-1][-(24576//row):]
    b=b''
    for l in L:
        l=(l+b'\n')[:kes]
        if not bosluk: l=l.replace(b' ',b'\0')
        b+=l+b'\0'*(row-len(l))
    b=b[:24576]
    a=np.unpackbits(np.frombuffer(b,np.uint8),bitorder='little').reshape(512,384)[:,:360]; return Image.fromarray((1-a).astype(np.uint8)*255)
ims=[ham(76000,96,96),ham(76000,96,48),ham(176000,96,96),ham(276000,96,48),ham(76000,48,48)]
W=Image.new('L',(5*372,524),128)
for i,m in enumerate(ims): W.paste(m,(i*372+6,6))
W.save('taslak4.png')
ims[0].resize((720,1024),Image.NEAREST).save('taslak4b.png')
