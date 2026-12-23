"""Kâhin okuyucu: geometriyi benzetimden bilen, yalnızca parlaklığa bakan ölçüm aracı.

Gerçek bir okuyucunun hizalama sorunu yoktur; bir fotoğrafın *bilgi olarak* okunur olup olmadığını
söyler. Kâhin okuyor, asıl okuyucu okuyamıyorsa kabahat geometri ya da eşiktedir; kâhin de
okuyamıyorsa bilgi fotoğrafa hiç geçmemiştir.

İki ölçüm verilir:
  ham    her gözenin ortası, çevresindeki iki öbeğin (koyu/açık) ortalamasıyla karşılaştırılır
  denk   önce 5 x 5 gözelik, gerçek bitlerle eğitilmiş doğrusal bir süzgeç komşu sızmasını düzeltir
         (doğrusal bir okuyucunun varabileceği sınır)
"""

import cv2
import numpy as np

from .araclar import F, örnekle
from .baski import VERİ


def göze_yerleri(y, doku, yüzey, kamera):
    """Yaprağın bütün göze ortalarının pikseldeki yeri, (T, S, 2)."""
    c, r = np.meshgrid(np.arange(y.S) + 0.5, np.arange(y.T) + 0.5)
    u, v = doku.kâğıda(*y.yer(c, r))
    p, _ = kamera.izdüşür(yüzey.yer(u, v))
    return p


def _ikiye_ayır(V):
    """Yerel iki öbek eşiği: koyu ve açık gözelerin yerel ortalamalarının ortası."""
    t = cv2.blur(V, (15, 15), borderType=cv2.BORDER_REFLECT)
    for _ in range(4):
        k = (V < t).astype(F)
        n1 = cv2.blur(k, (15, 15), borderType=cv2.BORDER_REFLECT)
        m1 = cv2.blur(V * k, (15, 15), borderType=cv2.BORDER_REFLECT) / np.maximum(n1, 1e-3)
        m0 = cv2.blur(V * (1 - k), (15, 15), borderType=cv2.BORDER_REFLECT) / np.maximum(1 - n1, 1e-3)
        t = (m0 + m1) / 2
    return t, m0 - m1


def öbek_hataları(y, yanlış):
    """Yanlış okunan göze dizisi -> Reed-Solomon öbeklerindeki bayt hatası ve künye bayt hatası."""
    tür = y.türler()
    dizi = yanlış[tür == VERİ]
    gerçek = y.bitler[tür == VERİ]
    N = len(dizi)
    q = N // 512
    künye = np.zeros(N, bool)
    künye[np.arange(512) * q] = True
    kb = np.packbits(gerçek[künye][:128], bitorder="little")
    p = int(kb[7]) if kb[0] == 0x4D and kb[1] == 0xDC else 64
    g = dizi[~künye]
    B = ((N - 512) // 8) // 255
    bayt = g[:255 * B * 8].reshape(-1, 8).any(1)
    öbek = bayt.reshape(255, B).sum(0)
    return öbek, int(dizi[künye].reshape(64, 8).any(1).sum()), p


def ölç(rgb, baskı, doku, yüzey, kamera, bakılacak=None):
    """Her yaprak için bit hata oranı, en kötü öbek ve onarım sınırıyla karşılaştırma.

    bakılacak: yaprak başına doğru/yanlış; kadraja girmeyen yapraklar atlanır."""
    Y = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(F)
    sonuç = []
    for no, y in enumerate(baskı.yapraklar):
        if bakılacak is not None and not bakılacak[no]:
            continue
        p = göze_yerleri(y, doku, yüzey, kamera)
        V = örnekle(Y, p[..., 0] - 0.5, p[..., 1] - 0.5)
        veri = y.türler() == VERİ
        b = y.bitler.astype(bool)
        t, fark = _ikiye_ayır(V)
        ham = (V < t) != b
        # doğrusal denkleştirici: yerel ortalama ve karşıtlıkla ölçeklenmiş 5 x 5 komşuluk
        Z = (V - t) / np.maximum(fark, 4.0)
        kom = [np.roll(Z, (dy, dx), (0, 1)) for dy in range(-2, 3) for dx in range(-2, 3)]
        X = np.stack([k[veri] for k in kom] + [np.ones(int(veri.sum()), F)], 1).astype(np.float64)
        h = np.where(b[veri], -1.0, 1.0)
        g = np.linalg.solve(X.T @ X + 1e-3 * np.eye(X.shape[1]), X.T @ h)
        denk = np.zeros_like(b)
        denk[veri] = ((X @ g) < 0) != b[veri]
        s = dict(no=no, karşıtlık=round(float(np.median(fark)), 1))
        for ad, yan in (("ham", ham), ("denk", denk)):
            öb, kü, onarım = öbek_hataları(y, yan)
            s[ad] = dict(bit_hatası=round(float(yan[veri].mean()), 5), en_kötü_öbek=int(öb.max()),
                         künye_hatası=kü, okunur=bool(öb.max() <= onarım // 2 and kü <= 24))
        sonuç.append(s)
    return sonuç
