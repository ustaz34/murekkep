# yan yana: python3 yan.py çıktı.png ad,ad… [ölçek] [eski dizin] [yeni dizin]
import sys
from PIL import Image
c, adlar = sys.argv[1], sys.argv[2].split(',')
k = int(sys.argv[3]) if len(sys.argv) > 3 else 1
E = sys.argv[4] if len(sys.argv) > 4 else 'cek/eski/'; Y = sys.argv[5] if len(sys.argv) > 5 else 'cek/yeni/'
W = Image.new('L', (len(adlar) * (360 * k + 8), 2 * (512 * k + 8)), 128)
for i, a in enumerate(adlar):
    for j, d in enumerate((E, Y)):
        im = Image.open(d + a + '.png').convert('L').resize((360 * k, 512 * k), Image.NEAREST); W.paste(im, (i * (360 * k + 8), j * (512 * k + 8)))
W.save(c)
