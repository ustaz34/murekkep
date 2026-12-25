from PIL import Image
import numpy as np
T=open('../ayar/yazi.bin','rb').read()[1766:]
def bayt(son,row,f):
    out=bytearray(48*60000); u=0
    for d in T[max(0,son-40000):son]:
        v=f(d)
        if v is not None: out[u]=v
        u+=1
        if d==10: u=(u//row+1)*row
    b=bytes(out[:u//row*row])[-24576:]; a=np.unpackbits(np.frombuffer(b,np.uint8),bitorder='little').reshape(512,384)[:,:360]; return Image.fromarray((1-a).astype(np.uint8)*255)
ims=[bayt(76000,96,lambda d:127 if d>32 else None),bayt(76000,144,lambda d:127 if d>32 else None),bayt(76000,96,lambda d:d if d>32 else None),bayt(76000,96,lambda d:d|85 if d>32 else None),bayt(76000,48,lambda d:127 if d>32 else None)]
W=Image.new('L',(5*372,524),128)
for i,m in enumerate(ims): W.paste(m,(i*372+6,6))
W.save('taslak3.png')
