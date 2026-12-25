import sys, json
from PIL import Image
import numpy as np
# kullanım: jpg2bin.py cikti_dizini dosyalar...  -> ad.y.bin (parlaklık), ad.m.bin (en parlak kanal), ad.json
hedef = sys.argv[1]
for yol in sys.argv[2:]:
    ad = yol.split('/')[-1].rsplit('.', 1)[0]
    im = Image.open(yol)
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    y = (a[..., 0] * 77 + a[..., 1] * 150 + a[..., 2] * 29 + 128) >> 8
    y.astype(np.uint8).tofile(f'{hedef}/{ad}.y.bin')
    a.max(axis=2).astype(np.uint8).tofile(f'{hedef}/{ad}.m.bin')
    json.dump({'en': im.width, 'boy': im.height}, open(f'{hedef}/{ad}.json', 'w'))
    print(ad, im.size)
