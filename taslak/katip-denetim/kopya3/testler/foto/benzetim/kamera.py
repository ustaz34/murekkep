"""Kamera: poz, iğne deliği izdüşümü, mercek bozulması, netsizlik, el titremesi.

Piksel düzeni: sol üst pikselin sol üst köşesi (0, 0), ortası (0,5, 0,5)'tir.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np

from .araclar import F, disk_çekirdek


@dataclass
class Telefon:
    """Bir telefon kamerası sınıfı. Sayılar yaygın algılayıcı sınıflarının yuvarlak değerleridir."""

    ad: str
    en: int                       # çıktı, yatay tutuşta piksel
    boy: int
    odak: float                   # gerçek odak uzaklığı, mm
    açıklık: float                # f sayısı
    piksel: float                 # çıktı pikselinin algılayıcıdaki boyu, mikron
    kuyu: float                   # çıktı pikselinin doyma yükü, elektron (taban ISO'da)
    okuma: float = 1.6            # okuma gürültüsü, elektron
    taban_iso: float = 50.0
    σ_mercek: float = 0.58        # merceğin (kırınım + sapınç) Gauss ölçünü, piksel
    köşe: float = 0.45            # köşede σ'nın görece artışı
    kararma: float = 0.55         # köşede ham ışık kaybı (ISP bunu kazançla düzeltir, gürültüyü büyütür)
    video: bool = False
    en_yakın: float = 100.0       # mm; netleyebildiği en kısa uzaklık (iri algılayıcılarda uzar)

    @property
    def fpx(self):
        """Piksel cinsinden odak uzaklığı."""
        return self.odak * 1000 / self.piksel

    @property
    def mercek_çapı(self):
        """Etkin açıklık, mm; netsizlik bununla orantılıdır."""
        return self.odak / self.açıklık


TELEFONLAR = {
    # ad                    en    boy   f     N     µm    e-
    "8mp":   Telefon("8mp", 3264, 2448, 4.15, 2.2, 1.50, 9000, 2.6, 32, 0.74, 0.5, 0.60, False, 90),
    "12mp":  Telefon("12mp", 4032, 3024, 4.25, 1.8, 1.40, 9000, 1.9, 32, 0.74, 0.4, 0.58, False, 100),
    "12mp_buyuk": Telefon("12mp_buyuk", 4032, 3024, 6.86, 1.78, 2.44, 28000, 1.6, 50, 0.68, 0.4, 0.50, False, 180),
    "24mp":  Telefon("24mp", 5712, 4284, 6.86, 1.78, 1.722, 14000, 1.8, 50, 0.92, 0.4, 0.50, False, 180),
    "1080p": Telefon("1080p", 1920, 1080, 5.60, 1.8, 3.80, 40000, 3.0, 50, 0.62, 0.35, 0.45, True, 120),
    "4k":    Telefon("4k", 3840, 2160, 5.60, 1.8, 1.90, 18000, 2.0, 50, 0.78, 0.4, 0.45, True, 120),
}


def _birim(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


@dataclass
class Kamera:
    telefon: Telefon
    dikey: bool = True            # portre tutuş: görüntü boyu eninden uzun
    eğim: float = 8.0             # derece; optik eksenin kâğıt normalinden sapması
    yön: float = 270.0            # derece; kameranın kaydığı yan (0 sağ, 90 üst, 270 alt)
    dönme: float = 0.0            # derece; kâğıdın karedeki dönmesi
    doluluk: float = 0.94         # hedefin kareyi doldurma oranı
    kaçıklık: tuple = (0.0, 0.0)  # hedefin kare ortasından kayması (kare oranında)
    k1: float = 0.0               # artık mercek bozulması (köşegen yarısı = 1)
    k2: float = 0.0
    odak_kayması: float = 0.0     # odak uzaklığının bağıl hatası
    odak_yeri: tuple = (0.5, 0.5)  # netleme noktası (karede oran)
    uzaklık: float = field(default=0.0)      # mm; kur() doldurur
    C: np.ndarray = field(default=None, repr=False)
    R: np.ndarray = field(default=None, repr=False)

    def __post_init__(self):
        t = self.telefon
        self.w, self.h = (t.boy, t.en) if self.dikey else (t.en, t.boy)
        self.f = t.fpx
        self.yarı_köşegen = np.hypot(self.w, self.h) / 2

    # ---- kurulum

    def yerleştir(self, hedef, uzaklık):
        e, y = np.deg2rad(self.eğim), np.deg2rad(self.yön)
        yön = np.array([np.sin(e) * np.cos(y), np.sin(e) * np.sin(y), np.cos(e)])
        self.C = np.asarray(hedef, float) + uzaklık * yön
        ileri = -yön
        d = np.deg2rad(self.dönme)
        yukarı = np.array([-np.sin(d), np.cos(d), 0.0])       # kâğıdın üstü karede bu yöne bakar
        sağ = _birim(np.cross(ileri, yukarı))
        aşağı = np.cross(ileri, sağ)
        self.R = np.stack([sağ, aşağı, ileri])
        self.uzaklık = float(uzaklık)
        self.hedef = np.asarray(hedef, float)

    def çerçevele(self, noktalar):
        """Verilen dünya noktaları kareyi `doluluk` oranında dolduracak biçimde yaklaşır ve ortalar.

        Telefonun netleyebildiği en kısa uzaklıktan daha yakına girmez; küçük bir hedef o zaman
        kareyi dolduramaz (iri algılayıcılı telefonlarda tek yaprak çekerken olan budur)."""
        P = np.asarray(noktalar, float).reshape(-1, 3)
        hedef, d = P.mean(0), 300.0
        for _ in range(40):
            self.yerleştir(hedef, d)
            p, z = self.izdüşür(P, bozulmasız=True)
            a, b = p.min(0), p.max(0)
            oran = max((b[0] - a[0]) / self.w, (b[1] - a[1]) / self.h) / self.doluluk
            kay = (a + b) / 2 - np.array([self.w * (0.5 + self.kaçıklık[0]), self.h * (0.5 + self.kaçıklık[1])])
            hareket = (self.R[0] * kay[0] + self.R[1] * kay[1]) * d / self.f
            hedef = hedef + hareket * 0.9
            hedef = hedef + (P[:, 2].mean() - hedef[2]) / max(self.R[2][2], -1e9) * self.R[2] if abs(self.R[2][2]) > 0.2 else hedef
            d = max(d * oran ** 0.9, self.telefon.en_yakın)     # daha yakına girilirse netlenemez
        self.yerleştir(hedef, d)

    # ---- izdüşüm

    def _boz(self, x, y):
        k = (self.f / self.yarı_köşegen) ** 2
        r2 = (x * x + y * y) * k
        c = 1 + self.k1 * r2 + self.k2 * r2 * r2
        return x * c, y * c

    def izdüşür(self, P, bozulmasız=False):
        """Dünya noktaları -> piksel (…, 2) ve optik eksen boyunca derinlik."""
        q = (np.asarray(P, float) - self.C) @ self.R.T
        z = q[..., 2]
        x, y = q[..., 0] / z, q[..., 1] / z
        if not bozulmasız:
            x, y = self._boz(x, y)
        return np.stack([x * self.f + self.w / 2, y * self.f + self.h / 2], -1), z

    def ışınlar(self, px, py):
        """Piksel -> dünya yönü (normlanmamış; optik eksen bileşeni 1)."""
        xd, yd = (np.asarray(px, float) - self.w / 2) / self.f, (np.asarray(py, float) - self.h / 2) / self.f
        x, y = xd, yd
        k = (self.f / self.yarı_köşegen) ** 2
        for _ in range(8):
            r2 = (x * x + y * y) * k
            c = 1 + self.k1 * r2 + self.k2 * r2 * r2
            x, y = xd / c, yd / c
        return x[..., None] * self.R[0] + y[..., None] * self.R[1] + self.R[2]

    # ---- netsizlik

    def netlik_kur(self, sahne_derinliği):
        """sahne_derinliği(px, py) -> z; netleme noktasındaki derinliğe odaklanır."""
        z = float(sahne_derinliği(np.array([self.odak_yeri[0] * self.w]), np.array([self.odak_yeri[1] * self.h]))[0])
        self.odak_uzaklığı = z * (1 + self.odak_kayması)

    def bulanıklık_yarıçapı(self, z):
        """Netsizlik dairesinin yarıçapı, piksel: c = A·f/(d0-f)·|z-d0|/z."""
        t = self.telefon
        A = t.odak / t.açıklık
        d0 = self.odak_uzaklığı
        c = A * t.odak / (d0 - t.odak) * np.abs(z - d0) / z
        return c * 1000 / t.piksel / 2


def titreme_çekirdeği(rng, uzunluk, kıvrım=0.5):
    """El titremesi: `uzunluk` piksel boyunda, hafif kıvrık, eşit olmayan hızla kat edilen iz."""
    if uzunluk < 0.05:
        return np.ones((1, 1), F)
    n = 240
    açı = rng.uniform(0, 2 * np.pi) + np.cumsum(rng.normal(0, kıvrım / np.sqrt(n), n))
    hız = np.clip(1 + 0.6 * np.sin(np.linspace(0, rng.uniform(2, 6), n) + rng.uniform(0, 6)), 0.15, None)
    p = np.stack([np.cumsum(hız * np.cos(açı)), np.cumsum(hız * np.sin(açı))], 1)
    p *= uzunluk / max(np.hypot(*(p.max(0) - p.min(0))), 1e-6)
    p -= p.mean(0)
    r = int(np.ceil(np.abs(p).max() + 1))
    ç = np.zeros((2 * r + 1, 2 * r + 1), np.float64)
    x, y = p[:, 0] + r, p[:, 1] + r
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    a, b = x - i, y - j
    for dj, di, w in ((0, 0, (1 - a) * (1 - b)), (0, 1, a * (1 - b)), (1, 0, (1 - a) * b), (1, 1, a * b)):
        np.add.at(ç, (np.minimum(j + dj, 2 * r), np.minimum(i + di, 2 * r)), w)
    return (ç / ç.sum()).astype(F)


