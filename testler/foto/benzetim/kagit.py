"""Kâğıt: rengi, bulutlanması, lifleri, arkasından geçen yazı.

Kâğıdın baskısız yansıtması 0,1 mm adımlı, doğrusal RGB bir haritadır. Hasarlar (kahve, kalem,
yırtık ...) bu haritaya, mürekkebin geçirme haritasına ve yüzeyin biçimine işlenir.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np

from .araclar import F, bulut, ince_gürültü, üreteç, yumuşak_basamak
from .yazici import lif_karosu

ADIM = 0.1   # mm / piksel

# Doğrusal sRGB yansıtmalar. Beyaz fotokopi kâğıdı L* 94 dolayındadır, optik ağartıcı yüzünden
# hafif mavidir; ev ışığında morötesi az olduğundan maviliği gün ışığındakinden zayıftır.
KÂĞITLAR = {
    "beyaz": dict(renk=(0.850, 0.860, 0.888), bulut=0.010, lif=0.010, benek=0.0, arka=0.045),
    "krem": dict(renk=(0.905, 0.825, 0.665), bulut=0.014, lif=0.016, benek=0.05, arka=0.035),
    "geri_donusum": dict(renk=(0.700, 0.665, 0.590), bulut=0.022, lif=0.030, benek=1.0, arka=0.055),
}


@dataclass
class Kâğıt:
    en: float                     # mm
    boy: float
    renk: np.ndarray              # (boy/ADIM, en/ADIM, 3) doğrusal yansıtma
    parlak: float = 0.04          # düzgün yansımanın payı (F0)
    pürüzlülük: float = 0.62      # yansıma lobunun genişliği (GGX α)
    maske: np.ndarray = None      # yırtık: kenara işaretli uzaklık, mm; >0 kâğıt var
    ıslaklık: np.ndarray = None   # 0..1; kahve değen yer (yüzey kabarır, mürekkep dağılır)
    notlar: list = field(default_factory=list)

    @property
    def biçim(self):
        return self.renk.shape[:2]


def ızgara_mm(biçim, adım=ADIM):
    """Harita piksellerinin kâğıttaki mm yerleri: (satır eksenli y, sütun eksenli x) yayınlanabilir."""
    y = ((np.arange(biçim[0], dtype=F) + 0.5) * adım)[:, None]
    x = ((np.arange(biçim[1], dtype=F) + 0.5) * adım)[None]
    return x, y


def yazı_deseni(rng, biçim, adım=ADIM):
    """Arka yüzdeki metnin kabataslağı: 0..1 mürekkep. Okunmaz ama yazı gibi durur."""
    H, W = biçim
    k = 4
    g = np.zeros((H, W), np.uint8)
    satır = 4.3 / adım
    y = 18 / adım
    sol, sağ = 20 / adım, W - 18 / adım
    while y < H - 18 / adım:
        if rng.random() < 0.10:
            y += satır * 0.9
            continue
        x = sol + (6 / adım if rng.random() < 0.15 else 0)
        bitiş = sağ if rng.random() > 0.12 else sağ * rng.uniform(0.4, 0.9)
        while x < bitiş:
            for _ in range(int(rng.integers(2, 11))):
                b = 1.9 / adım
                üst = y - (b * 1.45 if rng.random() < 0.28 else b)
                alt = y + (b * 0.4 if rng.random() < 0.12 else 0)
                en = b * rng.uniform(0.35, 0.75)
                tür = rng.integers(0, 4)
                p = lambda X, Y: (int(X * k), int(Y * k))
                kal = 2
                if tür == 0:
                    cv2.line(g, p(x, üst), p(x, alt), 255, kal, cv2.LINE_AA, 2)
                elif tür == 1:
                    cv2.ellipse(g, p(x + en / 2, y - b / 2), p(en / 2, b / 2), 0, 0, 360, 255, kal, cv2.LINE_AA, 2)
                elif tür == 2:
                    cv2.line(g, p(x, y - b), p(x, y), 255, kal, cv2.LINE_AA, 2)
                    cv2.line(g, p(x + en, y - b), p(x + en, y), 255, kal, cv2.LINE_AA, 2)
                    cv2.line(g, p(x, y - b), p(x + en, y - b), 200, 1, cv2.LINE_AA, 2)
                else:
                    cv2.ellipse(g, p(x + en / 2, y - b / 2), p(en / 2, b / 2), 0, 40, 330, 255, kal, cv2.LINE_AA, 2)
                x += en + b * 0.30
                if x > bitiş:
                    break
            x += 1.5 / adım
        y += satır
    return g.astype(F) / 255


def kâğıt_yap(en, boy, tür="beyaz", tohum=0, arka=True, arka_görüntü=None, ton=1.0):
    """Baskısız kâğıt haritası. arka_görüntü verilirse (gri, 0..1 mürekkep) arka yüz odur."""
    a = KÂĞITLAR[tür]
    rng = üreteç(tohum, "kâğıt")
    H, W = int(round(boy / ADIM)), int(round(en / ADIM))
    renk = np.array(a["renk"], F) * F(ton) * (1 + rng.normal(0, 0.006, 3).astype(F))
    # bulutlanma: lif yoğunluğunun 1-6 mm ölçekli dalgalanması; kalın yer daha az saydamdır
    doku = a["bulut"] * bulut(rng, H, W, 55, 4, 0.7)
    doku += a["lif"] * ince_gürültü(rng, H, W, 0.7)
    lif = lif_karosu(tohum + 3, sayı=5200, boy=14, kalınlık=1)
    ty, tx = -(-H // 2048), -(-W // 2048)
    doku += 0.5 * a["lif"] * np.tile(lif, (ty, tx))[:H, :W]
    g = 1 + doku
    if arka and a["arka"] > 0:
        if arka_görüntü is not None:
            m = cv2.resize(arka_görüntü.astype(F), (W, H), interpolation=cv2.INTER_AREA)
        else:
            m = yazı_deseni(rng, (H, W))
        m = cv2.GaussianBlur(m[:, ::-1], (0, 0), 0.32 / ADIM)
        g = g - a["arka"] * (1 + 4 * doku) * m
    harita = np.empty((H, W, 3), F)
    for k in range(3):
        harita[..., k] = renk[k] * g
    if a["benek"] > 0:
        _geri_dönüşüm_benekleri(harita, rng, a["benek"])
    return Kâğıt(en, boy, harita)


def _geri_dönüşüm_benekleri(h, rng, güç):
    """Koyu lif kırıntıları ve renkli noktacıklar."""
    H, W = h.shape[:2]
    adet = int(H * W * ADIM * ADIM * 0.035 * güç)
    katman = np.zeros((H, W), np.uint8)
    x, y = rng.uniform(0, W, adet), rng.uniform(0, H, adet)
    açı, uz = rng.uniform(0, np.pi, adet), rng.gamma(2, 3.0, adet)
    ton = rng.integers(40, 170, adet)
    for i in range(adet):
        p = (int(x[i] * 4), int(y[i] * 4))
        q = (int((x[i] + uz[i] * np.cos(açı[i])) * 4), int((y[i] + uz[i] * np.sin(açı[i])) * 4))
        cv2.line(katman, p, q, int(ton[i]), 1, cv2.LINE_AA, 2)
    m = cv2.GaussianBlur(katman, (0, 0), 0.6).astype(F) / 255
    h *= (1 - 0.8 * m)[..., None]
