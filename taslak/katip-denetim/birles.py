# birden çok ekran görüntüsünü yan yana, küçülterek koyar (yalnız bakmak için)
import sys, zlib, struct
from subprocess import run
try:
    from PIL import Image
except ImportError:
    sys.exit('PIL yok')
çıkan, *ad = sys.argv[1:]
r = [Image.open(a).convert('L') for a in ad]
h = min(1000, max(i.height for i in r))
r = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in r]
w = sum(i.width for i in r) + 12 * (len(r) - 1)
ç = Image.new('L', (w, h), 120); x = 0
for i in r: ç.paste(i, (x, 0)); x += i.width + 12
ç.save(çıkan)
