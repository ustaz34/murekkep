import sys, json
from PIL import Image, ImageDraw
K='/tmp/claude-0/s/919849602988/scratchpad/foto-benzetim/cikti/'
for ad in sys.argv[1:]:
    im=Image.open(K+ad+'.jpg').convert('RGB'); s=1000/max(im.size); im2=im.resize((int(im.width*s),int(im.height*s))); d=ImageDraw.Draw(im2); j=json.load(open(f'g_{ad}.json'))
    for a in j['elenen']:
        r=3.5*a['u']*s; d.ellipse([a['x']*s-r,a['y']*s-r,a['x']*s+r,a['y']*s+r],outline=(255,160,0) if a['kenar']<62 else (0,200,0))
    for g in j['gozler']:
        r=5*g['u']*s; d.ellipse([g['x']*s-r,g['y']*s-r,g['x']*s+r,g['y']*s+r],outline=(255,0,0),width=2)
    im2.save(f'g_{ad}.png')
