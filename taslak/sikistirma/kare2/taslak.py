from PIL import Image
import numpy as np
T=open('../ayar/yazi.bin','rb').read()[1766:]
def serit(bas,n,aralik,en=48,harf8=True):
    # her satır yeni bir (çift) sıradan başlar; harf = 1 bayt
    out=bytearray(aralik*48*4000); u=0; row=aralik*48
    for d in T[bas:bas+n]:
        if d>32: out[u]=d
        u+=1
        if d==10: u=(u//row+1)*row
    return bytes(out[:u//48*48])
def goster(b,k=0):
    b=b[-24576-k*48:] if k==0 else b[-24576-k*48:-k*48]; b=b'\0'*(24576-len(b))+b
    a=np.unpackbits(np.frombuffer(b,np.uint8),bitorder='little').reshape(512,384)[:,:360]; return Image.fromarray((1-a).astype(np.uint8)*255)
def bitler(bas,n,px,aralik,kol,kolen):
    # kolonlar: harf px nokta, satır aralik sıra; kol sütun
    a=np.zeros((512,384),np.uint8); x=0;y=0;c=0
    for d in T[bas:bas+n]:
        if d>32 and x<kolen: a[y,c*kolen+x:c*kolen+x+px]=1
        x+=px
        if d==10:
            x=0;y+=aralik
            if y>=512: y=0;c+=1
            if c>=kol: c=0;a[:]=0
    return Image.fromarray((1-a[:,:360]).astype(np.uint8)*255)
ims=[goster(serit(60000,16000,2)),goster(serit(60000,16000,1)),bitler(60000,20000,1,2,3,120),bitler(60000,16000,2,2,2,180),bitler(60000,20000,3,2,1,360)]
W=Image.new('L',(5*372,524),128)
for i,m in enumerate(ims): W.paste(m,(i*372+6,6))
W.save('taslak.png')
