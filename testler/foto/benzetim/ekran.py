"""Ekrandan çekim: bir monitörün ya da telefonun gösterdiği yaprağı fotoğraflamak.

Yaprak ekranda 1 göze = `ölçek` x `ölçek` ekran pikselidir. Ekran pikselleri kırmızı, yeşil, mavi
alt piksellerden oluşur; bunların ızgarasıyla kameranın renk süzgeci arasındaki vuruş (moiré)
ayrıca çizilmez, örneklemenin kendisinden çıkar.
"""

from dataclasses import asdict, dataclass, field

import cv2
import numpy as np

from . import algilayici
from .algilayici import ISPAyarı
from .araclar import F, bulut, karaisim_rengi, sarmalı_bulanık, üreteç, ızgara_aç
from .kahin import ölç
from .kamera import TELEFONLAR, Kamera, titreme_çekirdeği
from .sahne import Fotoğraf, _çevir, değişken_bulanıklaştır
from .yazici import damla_döşe

EKRANLAR = {
    # ad: piksel aralığı mm, en, boy (piksel), alt piksel düzeni, çerçeve mm, köşe yarıçapı mm, parlak cam mı
    "monitor_1080": dict(aralık=0.2745, en=1920, boy=1080, düzen="rgb", çerçeve=13, köşe=0, cam=False),
    "monitor_1440": dict(aralık=0.2331, en=2560, boy=1440, düzen="rgb", çerçeve=9, köşe=0, cam=False),
    "monitor_4k": dict(aralık=0.1554, en=3840, boy=2160, düzen="rgb", çerçeve=8, köşe=0, cam=False),
    "dizustu": dict(aralık=0.1611, en=1920, boy=1080, düzen="rgb", çerçeve=7, köşe=0, cam=False),
    "dizustu_ince": dict(aralık=0.1180, en=2880, boy=1800, düzen="rgb", çerçeve=5, köşe=2, cam=True),
    "telefon": dict(aralık=0.0635, en=1080, boy=2400, düzen="elmas", çerçeve=2.2, köşe=9, cam=True),
}


@dataclass
class EkranAyarı:
    ekran: str = "monitor_1440"
    ölçek: int = 3
    biçim: str = "goze"               # goze: her göze dolu kare (Mürekkep ekranı); damla: yumuşatılmış daireler
    yaprak: int = 0
    ters: bool = False                # koyu görünüm: siyah üstüne beyaz
    parlaklık_eğimi: float = 2.4      # bakış açısıyla kararma: cos^n
    düzensizlik: float = 0.05         # arka ışık dalgası
    yansıma: float = 0.02             # camdan yansıyan ortam (beyaza oranla)
    sis: float = 0.012                # mat yüzeyin saçtığı ortam ışığı + siyah sızıntısı
    ortam_kelvin: float = 4000.0
    beyaz_kelvin: float = 6500.0
    telefon: str = "12mp"
    dikey: bool = True
    çevirme: int = 0
    eğim: float = 6.0
    eğim_yönü: float = 270.0
    dönme: float = 0.0
    doluluk: float = 0.9
    kaçıklık: tuple = (0.0, 0.0)
    k1: float = 0.0
    k2: float = 0.0
    odak_kayması: float = 0.0
    titreme: float = 0.3
    mercek_kiri: float = 0.0
    isp: ISPAyarı = field(default_factory=ISPAyarı)

    def sözlük(self):
        d = asdict(self)
        return {k: (list(v) if isinstance(v, tuple) else v) for k, v in d.items()}


def göze_bitlemi(y, damlalar):
    """Yaprağın göze başına bir piksellik siyah-beyaz görüntüsü (1 = siyah), damlaların kendisinden."""
    d = damlalar.astype(np.float64)
    p = np.stack([(d[:, 0] - y.x0) / y.adım, (d[:, 1] - y.y0) / y.adım, d[:, 2] / y.adım], 1)
    m = (p[:, 0] > -8) & (p[:, 1] > -8) & (p[:, 0] < y.S + 8) & (p[:, 1] < y.T + 8)
    return damla_döşe(p[m], y.T, y.S, "merkez")


def alt_piksel_karosu(düzen, n=48):
    """Bir ekran pikselinin (elmas düzende 2 x 2 pikselin) RGB ışıma örtüsü; her kanalın ortalaması 1."""
    if düzen == "rgb":
        k = np.zeros((n, n, 3), F)
        y = (np.arange(n) + 0.5) / n
        x = (np.arange(n) + 0.5) / n
        for c in range(3):
            sx = np.abs(x - (c + 0.5) / 3) < 0.128
            sy = np.abs(y - 0.5) < 0.43
            k[..., c] = sy[:, None] * sx[None]
        # transistörün köşesi: alt pikselin bir ucunda karanlık çentik
        k[int(n * 0.80):int(n * 0.93)] *= (np.abs(((x * 3) % 1) - 0.5) < 0.22)[None, :, None]
    else:
        N = 2 * n
        k = np.zeros((N, N, 3), F)
        g = (np.arange(N) + 0.5) / n
        X, Y = np.meshgrid(g, g)

        def uzak(cx, cy, s):
            """2 x 2 piksellik karoda sarmalı uzaklık."""
            dx = (X - cx + 1) % 2 - 1
            dy = (Y - cy + 1) % 2 - 1
            return dx * s[0] + dy * s[1], dx * -s[1] + dy * s[0]

        c = np.sqrt(0.5)
        for i in range(2):
            for j in range(2):
                a, b = uzak(i + 0.5, j + 0.5, (c, c if (i + j) % 2 else -c))
                k[..., 1] += (a / 0.155) ** 2 + (b / 0.235) ** 2 < 1
                a, b = uzak(i, j, (c, c))
                kanal = 0 if (i + j) % 2 == 0 else 2
                r = 0.225 if kanal == 0 else 0.265
                k[..., kanal] += (np.abs(a) ** 2.6 + np.abs(b) ** 2.6) < r ** 2.6
    k = np.dstack([sarmalı_bulanık(np.minimum(k[..., i], 1), n * 0.02) for i in range(3)])
    return (k / k.mean((0, 1), keepdims=True)).astype(F)


def _sayfa(ayar, bit, rng, E):
    """Ekranda görünen her şey: yaprak ve çevresi. Doğrusal ışık, ekran pikseli başına bir değer (gri)."""
    s = ayar.ölçek
    T, S = bit.shape
    H, W = E["boy"], E["en"]
    if ayar.biçim == "goze":
        k = np.kron(bit, np.ones((s, s), np.uint8)).astype(F)
    else:
        a = 8
        b = np.zeros((T * s, S * s), F)
        kar = np.hypot(*np.meshgrid(*(2 * [(np.arange(s * a) + 0.5) / a - s / 2]))) < 0.5 * s * 0.94
        kar = kar.reshape(s, a, s, a).mean((1, 3)).astype(F)
        b = np.kron(bit.astype(F), kar)
        k = np.clip(b, 0, 1)
        # göz ve pul düz siyah kalsın
        for p in range(0, T, 28):
            for q in range(0, S, 28):
                k[p * s:(p + 5) * s, q * s:(q + 5) * s] = np.kron(bit[p:p + 5, q:q + 5], np.ones((s, s)))
        for p in (slice(0, 16), slice(T - 16, T)):
            for q in (slice(0, 16), slice(S - 16, S)):
                k[p.start * s:p.stop * s, q.start * s:q.stop * s] = np.kron(bit[p, q], np.ones((s, s)))
    h, w = k.shape
    if h + 8 * s > H or w + 8 * s > W:
        raise ValueError(f"{s} kat büyütülmüş yaprak ({w} x {h}) bu ekrana ({W} x {H}) sığmıyor")
    çevre = float(rng.choice([1.0, 0.86, 0.72, 0.035]))              # sayfanın yaprak dışındaki rengi (doğrusal)
    g = np.full((H, W), çevre, F)
    y0, x0 = (H - h) // 2 + int(rng.integers(-3, 4)), (W - w) // 2 + int(rng.integers(-3, 4))
    p = 6 * s
    g[max(0, y0 - p):y0 + h + p, max(0, x0 - p):x0 + w + p] = 1.0
    iç = 1 - k
    g[y0:y0 + h, x0:x0 + w] = iç ** 2.2 if ayar.biçim == "damla" else iç
    if ayar.ters:
        g = 1 - g
    # pencere şeridi: üstte koyu bir çubuk
    if E["boy"] < E["en"] and rng.random() < 0.6:
        c = int(rng.integers(28, 60))
        if y0 - p > c:
            g[:c] = 0.03
    return g, x0, y0


class _EkranDüzlemi:
    """Kâhin ve gerçekler için: baskı milimetresi -> ekran düzlemi (dünya)."""

    def __init__(self, y, x0, y0, ölçek, E):
        self.y, self.x0, self.y0, self.k, self.E = y, x0, y0, ölçek, E

    def kâğıda(self, x, y):
        a = self.E["aralık"]
        c, r = (np.asarray(x) * 100 - self.y.x0) / self.y.adım, (np.asarray(y) * 100 - self.y.y0) / self.y.adım
        return (self.x0 + c * self.k) * a, (self.y0 + r * self.k) * a

    def yer(self, u, v):
        a = self.E["aralık"]
        u, v = np.asarray(u, float), np.asarray(v, float)
        return np.stack([u - self.E["en"] * a / 2, self.E["boy"] * a / 2 - v, np.zeros_like(u)], -1)


def ekran_çek(baskı, ayar, tohum=0, K=3, kâhin=True):
    """Ekranda gösterilen yaprağın fotoğrafı."""
    if not baskı.yapraklar:
        raise ValueError("baskıda yaprak bulunamadı")
    E = EKRANLAR[ayar.ekran]
    a = E["aralık"]
    rng = üreteç(tohum, "ekran")
    no = ayar.yaprak % len(baskı.yapraklar)
    y = baskı.yapraklar[no]
    içerik, x0, y0 = _sayfa(ayar, göze_bitlemi(y, baskı.damlalar), rng, E)
    düzlem = _EkranDüzlemi(y, x0, y0, ayar.ölçek, E)
    karo = alt_piksel_karosu(E["düzen"])
    kn = karo.shape[0]
    karo_px = 1 if E["düzen"] == "rgb" else 2
    if E["düzen"] != "rgb":                                    # kırmızı ve mavi, piksel köşelerindedir
        köşe = cv2.boxFilter(np.pad(içerik, ((1, 0), (1, 0)), mode="edge"), -1, (2, 2), anchor=(0, 0))

    telefon = TELEFONLAR[ayar.telefon]
    kam = Kamera(telefon, ayar.dikey, ayar.eğim, ayar.eğim_yönü, ayar.dönme, ayar.doluluk, tuple(ayar.kaçıklık), ayar.k1, ayar.k2, ayar.odak_kayması)
    kam.çerçevele(düzlem.yer(*düzlem.kâğıda(*y.köşeler().T)))
    w, h = kam.w, kam.h

    # kaba ızgarada düzlem kesişimi
    adım = 16
    nx, ny = w // adım + 5, h // adım + 5
    PX, PY = np.meshgrid((np.arange(nx) - 2 + 0.5) * adım, (np.arange(ny) - 2 + 0.5) * adım)
    D = kam.ışınlar(PX, PY)
    t = -kam.C[2] / np.minimum(D[..., 2], -1e-3)
    X, Y = kam.C[0] + D[..., 0] * t, kam.C[1] + D[..., 1] * t
    sx, sy = X / a + E["en"] / 2, E["boy"] / 2 - Y / a            # ekran pikseli
    kam.netlik_kur(lambda px, py: np.array([np.median(t)]))
    cosθ = np.abs(D[..., 2]) / np.linalg.norm(D, axis=-1)
    parlak = cosθ ** ayar.parlaklık_eğimi * (1 + ayar.düzensizlik * bulut(rng, ny, nx, nx / 1.6, 2))
    # yansıma: odak dışında kalmış bir pencere ve ortamın geneli
    yan = np.zeros((ny, nx), np.uint8)
    cx, cy = rng.uniform(0.1, 0.9) * nx, rng.uniform(0.05, 0.8) * ny
    ew, eh = rng.uniform(0.08, 0.22) * nx, rng.uniform(0.10, 0.28) * ny
    açı = np.deg2rad(rng.normal(0, 12))
    kut = np.array([[-ew, -eh], [ew, -eh], [ew, eh], [-ew, eh]]) @ np.array([[np.cos(açı), np.sin(açı)], [-np.sin(açı), np.cos(açı)]])
    cv2.fillConvexPoly(yan, np.rint((kut + [cx, cy]) * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
    yan = cv2.GaussianBlur(yan.astype(F) / 255, (0, 0), nx * (0.012 if E["cam"] else 0.05))
    yan = ayar.yansıma * (0.25 + 1.6 * yan) + ayar.sis
    renk_b, renk_o = karaisim_rengi(ayar.beyaz_kelvin), karaisim_rengi(ayar.ortam_kelvin)

    def aç(harita, r0, r1, k):
        return ızgara_aç(harita.astype(F), adım * k, 2, r0 * k, r1 * k, w * k)

    # alt örnek ayak izine göre karoyu ön süz
    ayak = float(np.median(np.abs(np.diff(sx, axis=1)))) / adım / K
    σk = 0.5 * ayak * kn / karo_px
    if σk > 0.5:
        karo = np.dstack([sarmalı_bulanık(karo[..., i], σk) for i in range(3)])
    kar = np.pad(karo, ((1, 1), (1, 1), (0, 0)), mode="wrap")
    σ0 = telefon.σ_mercek * (1 + 0.8 * ayar.mercek_kiri)
    σ_ince = float(np.sqrt(max((σ0 * K) ** 2 - 1 / 6, 0.09)))      # karonun ön süzgeci düşülür
    pad = int(np.ceil(4 * σ0)) + 1
    çıktı = np.empty((h, w, 3), F)
    ce, kö = E["çerçeve"] / a, E["köşe"] / a
    arka = _oda(rng)
    boy = 192
    for r0 in range(0, h, boy):
        r1 = min(h, r0 + boy)
        a0, a1 = r0 - pad, r1 + pad
        u, v = aç(sx, a0, a1, K), aç(sy, a0, a1, K)
        içi = cv2.remap(içerik, np.floor(u), np.floor(v), cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        m = cv2.remap(kar, np.mod(u, karo_px) * F(kn / karo_px) + F(0.5), np.mod(v, karo_px) * F(kn / karo_px) + F(0.5), cv2.INTER_LINEAR)
        g = np.empty(u.shape + (3,), F)
        g[..., 1] = içi * m[..., 1]
        if E["düzen"] == "rgb":
            g[..., 0], g[..., 2] = içi * m[..., 0], içi * m[..., 2]
        else:
            iç2 = cv2.remap(köşe, np.rint(u), np.rint(v), cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
            g[..., 0], g[..., 2] = iç2 * m[..., 0], iç2 * m[..., 2]
        g *= aç(parlak, a0, a1, K)[..., None] * renk_b
        # çerçeve: ekranın dışı
        dx = np.maximum(np.maximum(-u, u - E["en"]), 0)
        dy = np.maximum(np.maximum(-v, v - E["boy"]), 0)
        if dx.max() > 0 or dy.max() > 0:
            dış = np.hypot(dx, dy)
            ar = _arka_aç(arka, a0, a1, K, w, h)
            çer = np.array([0.018, 0.018, 0.020], F) * (1 + 0.6 * np.exp(-((dış - ce * 0.93) / (ce * 0.05)) ** 2))[..., None]
            q = np.clip((ce - dış) + 0.5, 0, 1)[..., None]
            çer = çer * q + ar * (1 - q)
            q = np.clip(dış, 0, 1)[..., None]
            g = g * (1 - q) + çer * q
        g += aç(yan, a0, a1, K)[..., None] * renk_o
        g = cv2.GaussianBlur(g, (0, 0), σ_ince, borderType=cv2.BORDER_REFLECT)[pad * K:-pad * K]
        çıktı[r0:r1] = cv2.resize(g, (w, r1 - r0), interpolation=cv2.INTER_AREA)
    r2 = ((PX - w / 2) ** 2 + (PY - h / 2) ** 2) / kam.yarı_köşegen ** 2
    r_net = np.sqrt(kam.bulanıklık_yarıçapı(t) ** 2 + 4 * σ0 ** 2 * ((1 + telefon.köşe * r2) ** 2 - 1))
    tit = titreme_çekirdeği(üreteç(tohum, "titreme"), ayar.titreme)
    çıktı = değişken_bulanıklaştır(çıktı, aç(np.minimum(r_net, 17), 0, h, 1), tit)

    beyaz = float(np.percentile(çıktı[::16, ::16] @ np.array([0.2126, 0.7152, 0.0722], F), 85))
    rgb, ölçü = algilayici.algıla(çıktı, telefon, ayar.isp, tohum, renk_b, beyaz)

    k = düzlem.yer(*düzlem.kâğıda(*y.köşeler().T))
    g = düzlem.yer(*düzlem.kâğıda(*y.gözler().T))
    pul = y.pullar()
    var = ~np.isnan(pul[..., 0])
    p = np.full(pul.shape, np.nan)
    p[var] = kam.izdüşür(düzlem.yer(*düzlem.kâğıda(pul[var][:, 0], pul[var][:, 1])))[0]
    kp, gp = kam.izdüşür(k)[0], kam.izdüşür(g)[0]
    içeride = (p[var] > 0).all(1) & (p[var][:, 0] < w) & (p[var][:, 1] < h)
    kenar = np.hypot(*(np.roll(kp, -1, 0) - kp).T)
    gözler_içeride = ((gp > 0).all(1) & (gp[:, 0] < w) & (gp[:, 1] < h)).tolist()
    bilgi = dict(en=w, boy=h, kâğıt_köşeleri=None, uzaklık_mm=round(kam.uzaklık, 1), yükseklik_mm=0.0,
                 netsizlik_px=[round(float(q), 2) for q in np.percentile(kam.bulanıklık_yarıçapı(t), [2, 50, 98])],
                 ekran=dict(ad=ayar.ekran, ölçek=ayar.ölçek, piksel_px=round(float(kenar.sum() / (2 * (y.S + y.T)) / ayar.ölçek), 3)),
                 yapraklar=[dict(no=no, m=y.m, n=y.n, köşeler=np.round(kp, 2).tolist(), gözler=np.round(gp, 2).tolist(),
                                 göz_görünür=gözler_içeride, pullar=np.where(np.isnan(p), None, np.round(p, 2)).tolist(),
                                 pul_görünür=int(içeride.sum()), pul_sayısı=int(var.sum()), görünen=round(float(içeride.mean()), 3),
                                 göze_px=[round(float(min(kenar[0] / y.S, kenar[2] / y.S, kenar[1] / y.T, kenar[3] / y.T)), 2),
                                          round(float(max(kenar[0] / y.S, kenar[2] / y.S, kenar[1] / y.T, kenar[3] / y.T)), 2)])],
                 algılayıcı=ölçü, hasarlar=[])
    if kâhin:
        tek = type(baskı)(baskı.en, baskı.boy, baskı.damlalar, [y], baskı.ad)
        q = ölç(255 - rgb if ayar.ters else rgb, tek, düzlem, düzlem, kam)
        q[0]["no"] = no
        bilgi["kâhin"] = q
    if ayar.çevirme % 4:
        rgb, bilgi = _çevir(rgb, bilgi, ayar.çevirme % 4)
    return Fotoğraf(rgb, bilgi, kam, düzlem, düzlem)


def _oda(rng):
    """Ekranın arkasında kalan oda: tümüyle odak dışı renk lekeleri."""
    H, W = 48, 36
    g = np.full((H, W, 3), 0.10, F)
    for _ in range(9):
        x, y, a, b = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(3, 14), rng.uniform(3, 16)
        r = np.clip(rng.uniform(0.02, 0.45) * np.array([1 + rng.normal(0, 0.2), 1, 1 + rng.normal(0, 0.25)]), 0, 1)
        cv2.rectangle(g, (int(x - a), int(y - b)), (int(x + a), int(y + b)), tuple(float(q) for q in r), -1)
    return cv2.GaussianBlur(g, (0, 0), 3.2)


def _arka_aç(arka, a0, a1, K, w, h):
    """Arka plan haritasını şeride büyütür (kare oranına yayılır)."""
    H, W = arka.shape[:2]
    M = np.array([[W / (w * K), 0, 0.5 * W / (w * K) - 0.5], [0, H / (h * K), (a0 * K + 0.5) * H / (h * K) - 0.5]])
    return cv2.warpAffine(arka, M, (w * K, (a1 - a0) * K), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def ekran_ayarı_çek(tohum, yaprak=None):
    """'ekran' ön ayarı: tohumdan bir ekran çekimi. Yaprak, seçilen ekrana sığdığı kadar büyütülür
    (en az 2, en çok 8 kat); verilmezse ekranda gösterilen boydaki (6 x 8) yaprak varsayılır."""
    r = üreteç(tohum, "ön ayar", "ekran")
    S, T = (yaprak.S, yaprak.T) if yaprak is not None else (173, 229)
    ağırlık = {"monitor_1080": 3, "monitor_1440": 3, "monitor_4k": 2, "dizustu": 2, "dizustu_ince": 2, "telefon": 4}
    kat = {ad: min(E["en"] // (S + 8), E["boy"] // (T + 8), 8) for ad, E in EKRANLAR.items()}
    ad = [k for k in EKRANLAR if kat[k] >= 2]
    if not ad:
        raise ValueError(f"{S} x {T} gözelik yaprak hiçbir ekrana iki kat büyütülerek sığmıyor")
    w = np.array([ağırlık[k] for k in ad], float)
    e = ad[int(r.choice(len(ad), p=w / w.sum()))]
    k = int(r.integers(2, kat[e] + 1))
    cam = EKRANLAR[e]["cam"]
    a = EkranAyarı(ekran=e, ölçek=k, biçim="goze" if r.random() < 0.75 else "damla", yaprak=int(r.integers(0, 4)))
    a.telefon = str(r.choice(["12mp", "12mp", "12mp_buyuk", "24mp", "8mp", "4k"]))
    a.parlaklık_eğimi, a.düzensizlik = r.uniform(1.5, 4.0), r.uniform(0.01, 0.07)
    a.yansıma, a.sis = r.uniform(0.0, 0.05 if cam else 0.02), r.uniform(0.004, 0.02)
    a.ortam_kelvin, a.beyaz_kelvin = r.uniform(2800, 6500), r.uniform(6000, 7800)
    a.eğim, a.eğim_yönü, a.dönme = r.uniform(0, 14), r.uniform(0, 360), r.normal(0, 4)
    a.doluluk = r.uniform(0.78, 0.95)
    a.k1, a.k2 = r.normal(0, 0.006), r.normal(0, 0.002)
    a.odak_kayması, a.titreme = r.normal(0, 0.008), r.uniform(0, 1.0)
    a.çevirme = int(r.integers(0, 4)) if r.random() < 0.2 else 0
    a.isp = ISPAyarı(iso=float(np.exp(r.uniform(np.log(50), np.log(400)))), kare=r.uniform(1, 4), poz=r.uniform(0.5, 0.8),
                     beyaz_ayarı=r.uniform(0.6, 0.98), giderme=r.uniform(0.4, 0.9), keskin=r.uniform(0.4, 1.0), keskin_σ=r.uniform(0.9, 1.4),
                     ton=r.uniform(0.15, 0.5), yerel_ton=r.uniform(0.05, 0.25), parlama_sisi=r.uniform(0.008, 0.025),
                     şerit=r.uniform(0.0, 0.12) if r.random() < 0.5 else 0.0, kalite=int(r.uniform(80, 94)))
    return a
