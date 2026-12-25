from PIL import Image
import glob,sys
fs=sorted(glob.glob('k*.png')); print(len(fs),[f[1:4] for f in fs])
ims=[Image.open(f).convert('L').resize((360,512),Image.BOX) for f in fs[:12]]
W=Image.new('L',(6*372,2*524),128)
for i,m in enumerate(ims): W.paste(m,((i%6)*372+6,(i//6)*524+6))
W.save('hepsi.png')
