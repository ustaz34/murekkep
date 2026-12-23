"""Kâhin okuyucu: geometriyi benzetimden bilen, yalnızca parlaklığa bakan ölçüm aracı.

Gerçek bir okuyucunun hizalama sorunu yoktur; bir fotoğrafın *bilgi olarak* okunur olup olmadığını
söyler. Kâhin okuyor, asıl okuyucu okuyamıyorsa kabahat okuyucudadır; kâhin de okuyamıyorsa bilgi
fotoğrafa hiç geçmemiştir.

Üç ölçüm verilir:
  ham    her gözenin ortası, çevresindeki iki öbeğin (koyu/açık) ortalamasıyla karşılaştırılır
  denk   önce 5 x 5 gözelik doğrusal bir süzgeç komşu sızmasını düzeltir
  tam    fotoğraftaki bilginin sınırına yakın okuyucu: gözenin yarım göze aralıklı çevresine, bunların
         ikili çarpımlarına ve komşu gözeler için verilmiş ilk kararlara birlikte bakar
Süzgeçlerin ağırlıkları gerçek bitlerle, fotoğrafın kendisinden bulunur (tam'da bölge bölge). Gerçek
bir okuyucu bunu yapamaz; tam bu yüzden bir ölçüttür, okuyucu değildir.
"""

import cv2
import numpy as np

from .araclar import F, örnekle
from .baski import VERİ


def yerler(y, sütun, satır, doku, yüzey, kamera):
    """Yaprağın verilen göze konumlarının (tam sayı + 0,5 gözenin ortası) pikseldeki yeri."""
    c, r = np.meshgrid(sütun, satır)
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
    """Yanlış okunan göze dizisi -> Reed-Solomon öbeklerindeki bayt hatası, künyedeki bayt hatası, onarım baytı."""
    tür = y.türler()
    dizi = yanlış[tür == VERİ]
    gerçek = y.bitler[tür == VERİ]
    N = len(dizi)
    q = N // 512
    künye = np.zeros(N, bool)
    künye[np.arange(512) * q] = True
    kb = np.packbits(gerçek[künye][:128], bitorder="little")
    p = int(kb[7]) if kb[0] == 0x4D and kb[1] == 0xDC else 56
    g = dizi[~künye]
    B = ((N - 512) // 8) // 255
    bayt = g[:255 * B * 8].reshape(-1, 8).any(1)
    öbek = bayt.reshape(255, B).sum(0)
    return öbek, int(dizi[künye].reshape(64, 8).any(1).sum()), p


def _ağırlıkla(X, h):
    """En küçük karelerle h'ye en yakın doğrusal birleşim; X'in satırlarındaki tahmini döndürür."""
    X = X.astype(np.float64)
    return X @ np.linalg.solve(X.T @ X + 1e-3 * np.eye(X.shape[1]), X.T @ h)


KARE5 = [(dy, dx) for dy in range(-2, 3) for dx in range(-2, 3)]
HALKA = [(2 * dy, 2 * dx) for dy, dx in KARE5 if max(abs(dy), abs(dx)) == 2]
KARE3 = [(dy, dx) for dy, dx in KARE5 if max(abs(dy), abs(dx)) <= 1]


def _tam_oku(Z2, b, veri):
    """Z2: yarım göze aralıklı, ölçeklenmiş örnekler; (r, c) gözesinin ortası Z2[2r + 4, 2c + 4]."""
    T, S = b.shape
    h = np.where(b, -1.0, 1.0)
    bölge = [(slice(T * i // ni, T * (i + 1) // ni), slice(S * j // nj, S * (j + 1) // nj))
             for ni, nj in [(max(1, round(T / 150)), max(1, round(S / 140)))] for i in range(ni) for j in range(nj)]

    def özellikler(rr, cc):
        i, j = 2 * rr + 4, 2 * cc + 4
        x = [np.ones(len(rr), F)] + [Z2[i + dy, j + dx] for dy, dx in KARE5 + HALKA]
        y = [Z2[i + dy, j + dx] for dy, dx in KARE3]
        return x + [y[a] * y[c] for a in range(9) for c in range(a, 9)]

    ilk = np.zeros((T + 4, S + 4), F)                                # komşular için verilmiş ilk kararlar, -1..1
    parçalar = []
    for sat, süt in bölge:
        rr, cc = np.nonzero(veri[sat, süt])
        rr, cc = rr + sat.start, cc + süt.start
        parçalar.append((rr, cc))
        if len(rr):
            ilk[rr + 2, cc + 2] = np.tanh(1.5 * _ağırlıkla(np.stack(özellikler(rr, cc), 1), h[rr, cc]))
    yanlış = np.zeros((T, S), bool)
    for rr, cc in parçalar:
        if len(rr):
            k = [ilk[rr + 2 + dy, cc + 2 + dx] for dy, dx in KARE5]
            orta = Z2[2 * rr + 4, 2 * cc + 4]
            X = np.stack(özellikler(rr, cc) + k + [k[KARE5.index(q)] * orta for q in KARE3], 1)
            yanlış[rr, cc] = (_ağırlıkla(X, h[rr, cc]) < 0) != b[rr, cc]
    return yanlış


def ölç(rgb, baskı, doku, yüzey, kamera, bakılacak=None):
    """Her yaprak için bit hata oranı, en kötü öbek ve onarım sınırıyla karşılaştırma.

    bakılacak: yaprak başına doğru/yanlış; kadraja girmeyen yapraklar atlanır."""
    Y = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(F)
    sonuç = []
    for no, y in enumerate(baskı.yapraklar):
        if bakılacak is not None and not bakılacak[no]:
            continue
        p = yerler(y, np.arange(2 * y.S + 8) / 2 - 1.5, np.arange(2 * y.T + 8) / 2 - 1.5, doku, yüzey, kamera)
        V2 = örnekle(Y, p[..., 0] - 0.5, p[..., 1] - 0.5)
        V = V2[4:-4:2, 4:-4:2]
        veri = y.türler() == VERİ
        b = y.bitler.astype(bool)
        t, fark = _ikiye_ayır(V)
        yanlışlar = {"ham": (V < t) != b}
        ölçek = np.maximum(fark, 4.0)

        def sık(a):
            return cv2.copyMakeBorder(cv2.resize(a, (2 * y.S, 2 * y.T)), 4, 4, 4, 4, cv2.BORDER_REPLICATE)

        Z2 = np.clip((V2 - sık(t)) / sık(ölçek), -2, 2)
        rr, cc = np.nonzero(veri)
        X = np.stack([np.ones(len(rr), F)] + [Z2[2 * rr + 4 + 2 * dy, 2 * cc + 4 + 2 * dx] for dy, dx in KARE5], 1)
        denk = np.zeros_like(b)
        denk[rr, cc] = (_ağırlıkla(X, np.where(b[rr, cc], -1.0, 1.0)) < 0) != b[rr, cc]
        yanlışlar["denk"] = denk
        yanlışlar["tam"] = _tam_oku(Z2, b, veri)
        s = dict(no=no, karşıtlık=round(float(np.median(fark)), 1))
        for ad, yan in yanlışlar.items():
            öb, kü, onarım = öbek_hataları(y, yan)
            s[ad] = dict(bit_hatası=round(float(yan[veri].mean()), 5), en_kötü_öbek=int(öb.max()),
                         künye_hatası=kü, okunur=bool(öb.max() <= onarım // 2 and kü <= 24))
        sonuç.append(s)
    return sonuç
