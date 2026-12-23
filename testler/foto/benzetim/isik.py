"""Işık: alan kaynaklar, dolgu ışığı, yumuşak gölgeler, düzgün yansıma (parlama).

Bir kaynak, üzerine serpilmiş örnek noktalarıyla temsil edilir; yumuşak gölge ve yarı gölge
kendiliğinden çıkar. Kâğıt bir yükseklik haritasıdır; hem masaya hem kendi üstüne gölge düşürür.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np

from .araclar import F, karaisim_rengi, örnekle, yumuşak_basamak


@dataclass
class IşıkAyarı:
    yön: float = 120.0            # derece; ışığın geldiği yan (0 sağ, 90 kâğıdın üstü)
    yükseklik: float = 55.0       # derece; ufuktan
    uzaklık: float = 1600.0       # mm
    boy: float = 260.0            # mm; kaynağın yarıçapı (ampul 30, avize 200, pencere 600)
    kelvin: float = 3600.0
    dolgu: float = 0.55           # dolgu ışığının ana ışığa oranı
    dolgu_kelvin: float = 4600.0
    dolgu_eğim: float = 0.18      # dolgunun kâğıt boyunca değişimi
    dolgu_yön: float = 200.0
    telefon_gölgesi: bool = False
    el_gölgesi: bool = False
    merkez: tuple = (0.0, 0.0, 0.0)    # ışığın dönük olduğu nokta; aydınlanma burada 1'dir


@dataclass
class Engel:
    """Belirli bir yükseklikte, yatay duran karaltı (telefon, el, pencere kayıtı, yaprak)."""

    z: float
    maske: np.ndarray             # 0..1 örtme
    adım: float                   # mm / piksel
    x0: float                     # sol üst köşesi (dünya X, Y)
    y0: float

    def geçirme(self, P, L):
        """P noktalarından L ışık noktasına giden ışının geçirilme oranı."""
        t = (self.z - P[..., 2]) / np.maximum(L[2] - P[..., 2], 1e-3)
        x = P[..., 0] + (L[0] - P[..., 0]) * t
        y = P[..., 1] + (L[1] - P[..., 1]) * t
        m = örnekle(self.maske, (x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5,
                    dış=cv2.BORDER_CONSTANT)
        return 1 - m


def disk_örnekleri(n):
    """Birim daireye altın açıyla dağılmış n nokta."""
    i = np.arange(n) + 0.5
    r, a = np.sqrt(i / n), i * 2.399963
    return np.stack([r * np.cos(a), r * np.sin(a)], 1)


def kaynak_noktaları(ayar, n):
    """Ana ışığın örnek noktaları; kaynak dairesi ışığın merkezine dönüktür."""
    a, e = np.deg2rad(ayar.yön), np.deg2rad(ayar.yükseklik)
    d = np.array([np.cos(e) * np.cos(a), np.cos(e) * np.sin(a), np.sin(e)])
    sağ = np.array([-np.sin(a), np.cos(a), 0.0])
    üst = np.cross(d, sağ)
    s = disk_örnekleri(n) * ayar.boy
    return np.asarray(ayar.merkez, float) + d * ayar.uzaklık + s[:, :1] * sağ + s[:, 1:] * üst


def ışık_ölçeği(ayar, L):
    """Işığın merkezindeki yatay düzlemde toplam aydınlanma 1 olsun diye bölünecek sayı."""
    d = L - np.asarray(ayar.merkez, float)
    return float(np.mean(d[:, 2] / np.linalg.norm(d, axis=1) ** 3))


def gök_yönleri(n):
    """Kosinüs ağırlıklı yarım küre yönleri."""
    s = disk_örnekleri(n) * 0.97
    return np.concatenate([s, np.sqrt(1 - (s ** 2).sum(1, keepdims=True))], 1)


class Kabartı:
    """Masanın üstündeki kâğıdın yükseklik haritası: ışın izleme ve gölge için."""

    def __init__(self, yüzey, maske=None, adım=1.0):
        pay = 14.0
        self.adım = adım
        self.yüzey = yüzey
        P = yüzey.P
        i = int((yüzey.pay - pay) / yüzey.g)
        iç = P[i:yüzey.gh - i, i:yüzey.gw - i]
        self.x0, self.y0 = float(iç[..., 0].min()) + 2, float(iç[..., 1].max()) - 2
        en, boy = float(iç[..., 0].max()) - 2 - self.x0, self.y0 - float(iç[..., 1].min()) - 2
        z, u, v = yüzey.yükseklik_haritası(self.x0, self.y0, en, boy, adım)
        self.z = z.astype(F)
        h, w = z.shape
        X = self.x0 + (np.arange(w, dtype=F) + 0.5) * adım
        Y = self.y0 - (np.arange(h, dtype=F) + 0.5) * adım
        self.du = (u - X[None] - yüzey.en / 2).astype(F)          # u'nun düz kâğıttan farkı
        self.dv = (v - yüzey.boy / 2 + Y[:, None]).astype(F)
        self.z_en, self.z_dip = float(self.z.max()), float(self.z.min())
        içeride = np.minimum(np.minimum(u, yüzey.en - u), np.minimum(v, yüzey.boy - v))
        if maske is not None:
            from .kagit import ADIM
            m = örnekle(maske, u / ADIM - 0.5, v / ADIM - 0.5)
            içeride = np.minimum(içeride, m)
        self.iç = içeride.astype(F)                                # kâğıt kenarına uzaklık, mm; >0 içeride
        self.z_iç = np.where(self.iç > 0, self.z, -50.0).astype(F)

    def oku(self, harita, x, y, dış=0.0):
        return örnekle(harita, (x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5,
                       dış=cv2.BORDER_CONSTANT, değer=dış)

    def uv(self, x, y):
        i, j = (x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5
        return x + self.yüzey.en / 2 + örnekle(self.du, i, j), self.yüzey.boy / 2 - y + örnekle(self.dv, i, j)

    def gölge_haritası(self, d):
        """d yönündeki ışığa kâğıdın kendi gölgesi, haritanın her noktasında 0..1.

        Her nokta için, ışığa doğru giden doğrunun üstünde kalan en yüksek yer aranır:
        S(x) = en büyük z(x + s·d) - s·tan(yükseklik). Aranan uzaklık her adımda ikiye katlanır.
        """
        yatay = np.hypot(d[0], d[1])
        if yatay < 1e-3 or self.z_en - self.z_dip < 0.05:
            return None
        eğim = d[2] / yatay * self.adım
        dx, dy = d[0] / yatay, -d[1] / yatay
        h, w = self.z.shape

        def kaydır(m, k):
            M = np.array([[1, 0, dx * k], [0, 1, dy * k]])
            return cv2.warpAffine(m, M, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                                  borderMode=cv2.BORDER_CONSTANT, borderValue=-50.0) - F(k * eğim)

        S = kaydır(self.z_iç, 1)
        k, menzil = 1, min((self.z_en - self.z_dip) / max(eğim, 1e-3), np.hypot(h, w))
        while k < menzil:
            S = np.maximum(S, kaydır(S, k))
            k *= 2
        return yumuşak_basamak(0.02, 0.35, S - self.z)

    def örtülü(self, P, d):
        """P noktalarında d yönündeki ışığın ne kadarı kâğıtça kesiliyor (0..1)?"""
        g = self.gölge_haritası(d)
        return 0.0 if g is None else self.oku(g, P[..., 0], P[..., 1])


class KâğıtGölgesi:
    """Kâğıdın masaya düşen gölgesi: yüzeyin karaltısı her kaynak noktasından masaya izdüşürülür.

    Işın adımlamanın bıraktığı tarak izleri olmaz; kenar, kâğıdın gerçek kenar çizgisidir.
    """

    def __init__(self, kabartı, göz=6):
        k = kabartı
        iç = cv2.copyMakeBorder((k.iç > 0).astype(np.uint8), 1, 1, 1, 1, cv2.BORDER_CONSTANT)
        çizgiler, _ = cv2.findContours(iç, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)

        def uzayda(i, j):
            i, j = np.asarray(i, float), np.asarray(j, float)
            z = örnekle(k.z, i, j)
            return np.stack([k.x0 + (i + 0.5) * k.adım, k.y0 - (j + 0.5) * k.adım, z], -1)

        self.kenarlar = [uzayda(c[:, 0, 0] - 1.0, c[:, 0, 1] - 1.0) for c in çizgiler if len(c) > 8]
        # iç bölge: kubbe gibi kabaran kâğıtta gölge kenar çizgisinin dışına taşabilir
        self.dörtgen = np.zeros((0, 4, 3))
        if k.z_en > 1.5:
            j, i = np.mgrid[0:k.z.shape[0] - göz:göz, 0:k.z.shape[1] - göz:göz]
            k4 = np.stack([uzayda((i + a).ravel(), (j + b).ravel()) for a, b in ((0, 0), (göz, 0), (göz, göz), (0, göz))], 1)
            var = np.stack([k.iç[(j + b).ravel(), (i + a).ravel()] > 0 for a, b in ((0, 0), (göz, 0), (göz, göz), (0, göz))], 1).all(1)
            self.dörtgen = k4[var]

    def maske(self, l, x0, y0, adım, w, h):
        """l noktasındaki ışığın masada bıraktığı gölge, 0/1 (h, w)."""
        def düşür(p):
            t = l[2] / np.maximum(l[2] - p[..., 2], 1e-3)
            x, y = l[0] + (p[..., 0] - l[0]) * t, l[1] + (p[..., 1] - l[1]) * t
            return np.rint(np.stack([(x - x0) / adım - 0.5, (y0 - y) / adım - 0.5], -1) * 16).clip(-2 ** 20, 2 ** 20).astype(np.int32)

        m = np.zeros((h, w), np.uint8)
        for k in self.kenarlar:
            cv2.fillPoly(m, [düşür(k)], 1, cv2.LINE_8, 4)
        for q in düşür(self.dörtgen):
            cv2.fillConvexPoly(m, q, 1, cv2.LINE_8, 4)
        return m


def ggx(N, V, L, α):
    """Mikro yüzeyli düzgün yansıma: D·G/(4·n·v) (n·l içinde). F ayrıca çarpılır."""
    H = V + L
    H /= np.linalg.norm(H, axis=-1, keepdims=True)
    nh = np.clip((N * H).sum(-1), 0, 1)
    nv = np.clip((N * V).sum(-1), 0.05, 1)
    nl = np.clip((N * L).sum(-1), 0, 1)
    vh = np.clip((V * H).sum(-1), 0, 1)
    a2 = α * α
    D = a2 / (np.pi * (nh * nh * (a2 - 1) + 1) ** 2)
    k = α / 2
    G = nv / (nv * (1 - k) + k) * nl / (nl * (1 - k) + k)
    return D * G / (4 * nv), vh


def ışık_topla(p, ayar, engeller=(), kabartı=None, n=24, gök=0, gölge=None):
    """p (…, 3) noktalarına gelen ışık: G, ana ışığın vektör aydınlanması; A, dolgunun ölçeği.

    G öyle ölçeklenir ki düz kâğıdın ortasında, gölgesiz, G·z = 1 olur. gölge(l) verilirse l kaynak
    noktasından görülmeyen yerlerin 0/1 haritasını döndürmelidir (masadaki kâğıt gölgesi). kabartı
    verilirse kâğıdın kendi üstüne düşen gölgesi de hesaplanır.
    """
    L = kaynak_noktaları(ayar, n)
    ref = ışık_ölçeği(ayar, L)
    G = np.zeros(p.shape, F)
    for l in L:
        d = l.astype(F) - p
        r = np.linalg.norm(d, axis=-1)
        g = 1.0 / (r * r * r) / ref / n
        for e in engeller:
            g = g * e.geçirme(p, l)
        if kabartı is not None:
            g = g * (1 - kabartı.örtülü(p, l / np.linalg.norm(l)))
        if gölge is not None:
            g = g * (1 - gölge(l))
        G += g[..., None].astype(F) * d
    # dolgu: yarım küre; kâğıdın ve telefonun kapattığı kadar azalır
    a = np.deg2rad(ayar.dolgu_yön)
    A = ayar.dolgu * np.clip(1 + ayar.dolgu_eğim * (p[..., 0] * np.cos(a) + p[..., 1] * np.sin(a)) / 150.0, 0.1, None)
    if gök > 0:
        açık = np.zeros(p.shape[:-1], F)
        for d in gök_yönleri(gök):
            q = 1.0
            for e in engeller:
                q = q * e.geçirme(p, d * 4000)
            if kabartı is not None:
                q = q * (1 - kabartı.örtülü(p, d))
            if gölge is not None:
                q = q * (1 - gölge(d * 1e5))
            açık += q / gök
        A = A * açık
    return G, A.astype(F)


def aydınlat(P, N, C, ayar, engeller=(), kabartı=None, n=24, parlaklar=(), gök=0, seyrek=1, parlak_seyrek=1,
             parlak_n=None):
    """P noktalarındaki aydınlanma ve parlama. P ve N (h, w, 3) haritalardır.

    Döner: E (h, w, 3) yaygın aydınlanma (düz kâğıdın ortasında ana ışık 1), ve her (F0, α) çifti için
    aynı birimde düzgün yansıma. kabartı verilirse kâğıdın kendi gölgesi de hesaba katılır.

    Hız: ışığın kendisi yumuşaktır, normaller değildir. Bu yüzden ışık "vektör aydınlanma" olarak
    G = Σ g·l seyrek noktalarda (her `seyrek` pikselde bir) toplanır, E = N·G ince ızgarada alınır;
    her kaynak noktası yüzeyi önden gördüğü sürece bu tam sonuçtur.
    """
    P, N = np.asarray(P, F), np.asarray(N, F)
    H, W = P.shape[:2]
    ana, dol = karaisim_rengi(ayar.kelvin), karaisim_rengi(ayar.dolgu_kelvin)
    a = np.deg2rad(ayar.dolgu_yön)
    L = kaynak_noktaları(ayar, n)
    ref = ışık_ölçeği(ayar, L)

    def seyrelt(h, k):
        return h[k // 2::k, k // 2::k]

    def sıklaştır(h, k):
        if k == 1:
            return h
        M = np.array([[1 / k, 0, (0.5 - k // 2 - 0.5) / k], [0, 1 / k, (0.5 - k // 2 - 0.5) / k]])
        return cv2.warpAffine(h, M, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)

    G, A = ışık_topla(seyrelt(P, seyrek), ayar, engeller, kabartı, n, gök)
    G, A = sıklaştır(G, seyrek), sıklaştır(A, seyrek)
    E = np.clip((N * G).sum(-1), 0, None)
    A = A * (0.72 + 0.28 * N[..., 2]) * (1 + 0.22 * (N[..., 0] * np.cos(a) + N[..., 1] * np.sin(a)))
    renk_E = E[..., None] * ana + A[..., None] * dol

    renk_S = []
    if parlaklar:
        k = parlak_seyrek
        p, m, Ak = seyrelt(P, k), seyrelt(N, k), seyrelt(A, k)
        V = np.asarray(C, F) - p
        V /= np.linalg.norm(V, axis=-1, keepdims=True)
        L2 = kaynak_noktaları(ayar, parlak_n or n)
        S = [np.zeros(p.shape[:-1], F) for _ in parlaklar]
        for l in L2:
            d = l.astype(F) - p
            r = np.linalg.norm(d, axis=-1)
            d /= r[..., None]
            g = 1.0 / (r * r) / ref / len(L2)
            for e in engeller:
                g = g * e.geçirme(p, l)
            for i, (f0, α) in enumerate(parlaklar):
                s, vh = ggx(m, V, d, α)
                S[i] += np.pi * g * s * (f0 + (1 - f0) * (1 - vh) ** 5)
        for i, (f0, α) in enumerate(parlaklar):
            çev = f0 * 0.8 * Ak                                     # ortamın yansıması
            renk_S.append(sıklaştır((S[i][..., None] * ana + çev[..., None] * dol).astype(F), k))
    return renk_E.astype(F), renk_S


def telefon_karaltısı(kamera, el=True, rng=None):
    """Fotoğrafı çeken telefon ve elin, ışığın önündeki karaltısı."""
    a = 2.0
    n = 420
    m = np.zeros((n, n), np.uint8)
    C, R = kamera.C, kamera.R
    x0, y0 = C[0] - n * a / 2, C[1] + n * a / 2

    def p(gx, gy):
        """Görüntü eksenlerinde mm (sağ, aşağı) -> maske pikseli (1/16)."""
        w = C + R[0] * gx + R[1] * gy
        return [int((w[0] - x0) / a * 16), int((y0 - w[1]) / a * 16)]

    dikey = kamera.dikey
    # objektif telefonun üst köşesindedir; gövde aşağı (dikey) ya da yana (yatay) uzanır
    if dikey:
        kut = [(-22, -18), (54, -18), (54, 142), (-22, 142)]
        el_yeri = [((64, 150), 34, 62), ((110, 260), 40, 160), ((-26, 92), 13, 30)]
    else:
        kut = [(-18, -54), (142, -54), (142, 22), (-18, 22)]
        el_yeri = [((156, 14), 30, 44), ((210, 120), 40, 140), ((-28, 14), 26, 40), ((-90, 120), 40, 140)]
    cv2.fillConvexPoly(m, np.array([p(*k) for k in kut], np.int32), 255, cv2.LINE_AA, 4)
    if el:
        for (ex, ey), ea, eb in el_yeri:
            t = np.linspace(0, 2 * np.pi, 40)
            cv2.fillConvexPoly(m, np.array([p(ex + ea * np.cos(q), ey + eb * np.sin(q)) for q in t], np.int32), 255, cv2.LINE_AA, 4)
    return Engel(float(C[2]), cv2.GaussianBlur(m, (0, 0), 1.0).astype(F) / 255, a, x0, y0)
