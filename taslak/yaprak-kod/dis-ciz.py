import sys
from PIL import Image
K='/tmp/claude-0/s/919849602988/scratchpad/foto-benzetim/cikti/'
for ad in sys.argv[1:]:
    im = Image.open(K+ad+'.jpg').convert('RGB'); im.thumbnail((1000,1000)); im.save(f'd_{ad}.png')
