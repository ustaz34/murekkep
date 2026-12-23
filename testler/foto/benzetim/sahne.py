"""Sahne: baskı + kâğıt + yüzey + ışık + kamera + algılayıcı = fotoğraf.

Her çıktı pikseli için ışın kâğıdın yüzeyiyle kesiştirilir, bulunan kâğıt konumunda mürekkep,
kâğıt ve ışık haritaları okunur. Piksel başına K x K örnek alınır; mercek ve netsizlik bulanıklığı
bu ince ızgarada, doğrusal ışıkta uygulanır, sonra piksel alanına ortalanır.
"""

import time
from dataclasses import asdict, dataclass, field

import cv2
import numpy as np

from . import algilayici, hasar, isik, kagit, yazici, zemin
from .algilayici import ISPAyarı
from .araclar import F, disk_çekirdek, karaisim_rengi, örnekle, üreteç
from .isik import IşıkAyarı, Kabartı, aydınlat, telefon_karaltısı
from .kagit import ADIM
from .kamera import TELEFONLAR, Kamera, titreme_çekirdeği
from .yazici import YazıcıAyarı
from .yuzey import Yüzey, YüzeyAyarı


@dataclass
class Ayar:
    """Bir fotoğrafın bütün ayarları. Ön ayarlar (onayar.py) bunları tohumdan çeker."""

    yazıcı: YazıcıAyarı = field(default_factory=YazıcıAyarı)
    kâğıt: str = "beyaz"
    kâğıt_parlaklığı: float = 0.0     # 0: mat fotokopi kâğıdı, 1: parlak kuşe
    hasarlar: list = field(default_factory=list)      # (ad, güç)
    yüzey: YüzeyAyarı = field(default_factory=YüzeyAyarı)
    ışık: IşıkAyarı = field(default_factory=IşıkAyarı)
    zemin: str = "mese"
    zemin_dönmesi: float = 0.0        # derece
    telefon: str = "12mp"
    dikey: bool = True
    çevirme: int = 0                  # fotoğrafın 90°'nin katı kadar dönük kaydedilmesi (0..3)
    kadraj: str = "sayfa"             # sayfa | yaprak0 .. yaprak3
    eğim: float = 6.0
    eğim_yönü: float = 270.0
    dönme: float = 0.0
    doluluk: float = 0.94
    kaçıklık: tuple = (0.0, 0.0)
    k1: float = 0.0
    k2: float = 0.0
    odak_kayması: float = 0.0
    titreme: float = 0.0              # piksel
    mercek_kiri: float = 0.0          # 0..1; parmak izi: sis ve hafif bulanıklık
    isp: ISPAyarı = field(default_factory=ISPAyarı)

    def sözlük(self):
        def düz(x):
            if isinstance(x, dict):
                return {k: düz(v) for k, v in x.items()}
            if isinstance(x, (list, tuple)):
                return [düz(v) for v in x]
            if isinstance(x, (float, np.floating)):
                return round(float(x), 5)
            if isinstance(x, np.integer):
                return int(x)
            return x
        return düz(asdict(self))


@dataclass
class Fotoğraf:
    rgb: np.ndarray
    bilgi: dict
    kamera: Kamera = None
    yüzey: Yüzey = None
    doku: object = None


class Işınlama:
    """Kaba piksel ızgarasında ışın-kâğıt kesişimi; aradaki pikseller doğrusal ara değerle bulunur."""

    def __init__(self, kamera, kabartı, adım=8):
        self.adım = adım
        self.nx, self.ny = kamera.w // adım + 7, kamera.h // adım + 7
        px = (np.arange(self.nx) - 3 + 0.5) * adım
        py = (np.arange(self.ny) - 3 + 0.5) * adım
        PX, PY = np.meshgrid(px, py)
        D = kamera.ışınlar(PX, PY)
        C = kamera.C
        self.masa = np.full(PX.shape + (2,), 1e5, F)
        aşağı = D[..., 2] < -1e-3
        t = np.where(aşağı, -C[2] / np.where(aşağı, D[..., 2], -1), 1e6)
        self.masa = np.clip(np.stack([C[0] + D[..., 0] * t, C[1] + D[..., 1] * t], -1), -5e3, 5e3).astype(F)
        # kâğıt: üstten alta doğru adımla, işaret değişince ikiye bölerek yaklaş
        üst, alt = kabartı.z_en + 0.5, min(kabartı.z_dip, 0.0) - 0.5
        t0 = (üst - C[2]) / np.where(aşağı, D[..., 2], -1)
        t1 = (alt - C[2]) / np.where(aşağı, D[..., 2], -1)
        yatay = np.hypot(D[..., 0], D[..., 1]) * (t1 - t0)
        n = int(np.clip(np.percentile(yatay, 98) / 1.5, 4, 60))

        def f(t):
            x, y = C[0] + D[..., 0] * t, C[1] + D[..., 1] * t
            return C[2] + D[..., 2] * t - kabartı.oku(kabartı.z, x, y, -1000.0)

        a, b = t0.copy(), t1.copy()
        buldu = np.zeros(PX.shape, bool)
        önce_t, önce_f = t0, f(t0)
        for k in range(1, n + 1):
            tk = t0 + (t1 - t0) * k / n
            fk = f(tk)
            yeni = ~buldu & (önce_f > 0) & (fk <= 0)
            a, b = np.where(yeni, önce_t, a), np.where(yeni, tk, b)
            buldu |= yeni
            önce_t, önce_f = tk, fk
        for _ in range(16):
            m = (a + b) / 2
            fm = f(m)
            a, b = np.where(fm > 0, m, a), np.where(fm > 0, b, m)
        t = (a + b) / 2
        x, y = C[0] + D[..., 0] * t, C[1] + D[..., 1] * t
        u, v = kabartı.uv(x.astype(F), y.astype(F))
        en, boy = kabartı.yüzey.en, kabartı.yüzey.boy
        # bulunamayan yerler: düz masadaki karşılığı (kâğıdın dışında kalır)
        u = np.where(buldu, u, self.masa[..., 0] + en / 2)
        v = np.where(buldu, v, boy / 2 - self.masa[..., 1])
        kaçak = ~buldu & (u > 0) & (u < en) & (v > 0) & (v < boy)
        u = np.where(kaçak, -200.0, u)
        self.uv = np.stack([u, v], -1).astype(F)
        self.z = np.where(buldu & aşağı, t, np.where(aşağı, -C[2] / np.where(aşağı, D[..., 2], -1), 5000.0)).astype(F)
        self.buldu = buldu

    def aç(self, h, y0, y1, w, K):
        """Kaba haritanın [y0, y1) çıktı satırlarına düşen bölümü, K x K ince örnekle."""
        s = self.adım * K
        M = np.array([[1 / s, 0, 0.5 / s + 3 - 0.5], [0, 1 / s, (y0 * K + 0.5) / s + 3 - 0.5]])
        return cv2.warpAffine(h, M, (w * K, (y1 - y0) * K), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                              borderMode=cv2.BORDER_REPLICATE)

    def oku(self, h, px, py):
        return örnekle(h, np.asarray(px) / self.adım + 3 - 0.5, np.asarray(py) / self.adım + 3 - 0.5)


def değişken_bulanıklaştır(g, r_harita, σ, K, titreme):
    """Titreme + mercek + yere göre değişen netsizlik. r_harita: netsizlik yarıçapı, çıktı pikseli."""
    if titreme is not None and titreme.shape[0] > 1:
        g = cv2.filter2D(g, -1, titreme, borderType=cv2.BORDER_REFLECT)
    g = cv2.GaussianBlur(g, (0, 0), σ * K, borderType=cv2.BORDER_REFLECT)
    en_az, en_çok = float(r_harita.min()), float(r_harita.max())
    if en_çok < 0.25:
        return g
    düzey = np.array([0, 0.7, 1.05, 1.5, 2.1, 3.0, 4.2, 6.0, 8.5, 12.0, 17.0])
    ilk = max(0, int(np.searchsorted(düzey, en_az, side="right")) - 1)
    son = min(len(düzey) - 1, int(np.searchsorted(düzey, en_çok)))
    if en_çok - en_az < 0.12:                                   # tek düzey yeter
        r = (en_az + en_çok) / 2
        return cv2.filter2D(g, -1, disk_çekirdek(r * K), borderType=cv2.BORDER_REFLECT)
    çıktı = np.zeros_like(g)
    v = r_harita ** 2
    for i in range(ilk, son + 1):
        w = np.zeros_like(v)
        if i > ilk:
            a, b = düzey[i - 1] ** 2, düzey[i] ** 2
            w = np.where((v >= a) & (v < b), (v - a) / (b - a), w)
        if i < son:
            a, b = düzey[i] ** 2, düzey[i + 1] ** 2
            w = np.where((v >= a) & (v < b), 1 - (v - a) / (b - a), w)
        if i == son:
            w = np.where(v >= düzey[i] ** 2, 1.0, w)
        if i == ilk:
            w = np.where(v < düzey[i] ** 2, 1.0, w)
        if w.max() <= 0:
            continue
        k = g if düzey[i] == 0 else cv2.filter2D(g, -1, disk_çekirdek(düzey[i] * K), borderType=cv2.BORDER_REFLECT)
        çıktı += k * w[..., None].astype(F)
    return çıktı


def _ön_süzgeç(geçirme, σ):
    return geçirme if σ < 0.42 else cv2.GaussianBlur(geçirme, (0, 0), σ, borderType=cv2.BORDER_REPLICATE)


_baskı_belleği = {}


def baskı_al(baskı, ayar, bölge, dpi, tohum):
    """Aynı baskıyı art arda çekilen fotoğraflar için saklar (en son iki tanesi)."""
    anahtar = (id(baskı), tuple(sorted((k, v) for k, v in asdict(ayar).items())), bölge, dpi, tohum)
    if anahtar not in _baskı_belleği:
        while len(_baskı_belleği) >= 2:
            _baskı_belleği.pop(next(iter(_baskı_belleği)))
        _baskı_belleği[anahtar] = yazici.bas(baskı, ayar, bölge, dpi, tohum)
    return _baskı_belleği[anahtar]


def hedef_noktalar(baskı, ayar, doku, yüzey):
    """Kadraja alınacak kâğıt noktaları (dünya konumu)."""
    if ayar.kadraj.startswith("yaprak") and baskı.yapraklar:
        y = baskı.yapraklar[int(ayar.kadraj[6:] or 0) % len(baskı.yapraklar)]
        k = y.köşeler()
        orta = k.mean(0)
        k = orta + (k - orta) * 1.02
        t = np.linspace(0, 1, 5)
        kenar = np.concatenate([k[i] + (k[(i + 1) % 4] - k[i]) * t[:-1, None] for i in range(4)])
        u, v = doku.kâğıda(kenar[:, 0], kenar[:, 1])
    else:
        t = np.linspace(0, 1, 7)
        en, boy = baskı.en_mm, baskı.boy_mm
        u = np.concatenate([t * en, t * en, 0 * t, 0 * t + en])
        v = np.concatenate([0 * t, 0 * t + boy, t * boy, t * boy])
    return yüzey.yer(u, v)


def çek(baskı, ayar, tohum=0, K=2, bölücü=None, ham=False, doku_değiştir=None):
    """Fotoğrafı çeker. ham=True ise algılayıcıya kadar gelen doğrusal ışığı döndürür.

    doku_değiştir(BasılıDoku) -> BasılıDoku: ölçüm hedefleri (doğrulama) için mürekkebi değiştirir.
    """
    süre = {}
    t0 = time.time()

    def bitti(ad):
        nonlocal t0
        süre[ad] = round(time.time() - t0, 2)
        t0 = time.time()

    telefon = TELEFONLAR[ayar.telefon]
    kamera = Kamera(telefon, ayar.dikey, ayar.eğim, ayar.eğim_yönü, ayar.dönme, ayar.doluluk, tuple(ayar.kaçıklık),
                    ayar.k1, ayar.k2, ayar.odak_kayması)
    # çalışma çözünürlüğü: yakın çekimde daha ince
    yaprak_mı = ayar.kadraj.startswith("yaprak") and len(baskı.yapraklar) > 0
    if yaprak_mı:
        y = baskı.yapraklar[int(ayar.kadraj[6:] or 0) % len(baskı.yapraklar)]
        hedef_boy = max(y.S, y.T) * y.adım / 100
    else:
        hedef_boy = max(baskı.boy_mm, baskı.en_mm)
    px_mm = max(telefon.en, telefon.boy) * ayar.doluluk / hedef_boy
    dpi, bölge = 1200, None
    if yaprak_mı:
        k = y.köşeler()
        pay = 0.42 * (k.max(0) - k.min(0)).max() * (1 / max(ayar.doluluk, 0.4)) * 0.6 + 12
        a, b = np.maximum(k.min(0) - pay, 0), np.minimum(k.max(0) + pay, [baskı.en_mm, baskı.boy_mm])
        bölge = tuple(float(q) for q in (a[0], a[1], b[0] - a[0], b[1] - a[1]))
        if px_mm > 21 and (b - a).prod() < 32000:
            dpi = 2400
    doku = baskı_al(baskı, ayar.yazıcı, bölge, dpi, tohum)
    if doku_değiştir is not None:
        doku = doku_değiştir(doku)
    bitti("baskı")

    kğt = kagit.kâğıt_yap(baskı.en_mm, baskı.boy_mm, ayar.kâğıt, tohum)
    kğt.pürüzlülük = 0.62 - 0.44 * ayar.kâğıt_parlaklığı
    yay = YüzeyAyarı(**{**asdict(ayar.yüzey), "katlar": list(ayar.yüzey.katlar), "kıvrımlar": list(ayar.yüzey.kıvrımlar)})
    dokunan = {"kahve", "kat", "yirtik", "ceyrek"}
    if any(h[0] in dokunan for h in ayar.hasarlar):
        doku = yazici.BasılıDoku(doku.geçirme.copy(), doku.x0, doku.y0, doku.adım, doku.ayar, doku.merkez, doku.tohum)
    parmak = 0.0
    for no, h in enumerate(ayar.hasarlar):
        ad, güç, ek = h[0], h[1], (h[2] if len(h) > 2 else {})
        if ad == "parmak":
            parmak = güç
            continue
        hasar.HASARLAR[ad](kğt, doku, yay, üreteç(tohum, "hasar", ad, no), güç, **ek)
    bitti("kâğıt")

    yüzey = Yüzey(baskı.en_mm, baskı.boy_mm, yay, tohum, kğt.ıslaklık)
    kamera.çerçevele(hedef_noktalar(baskı, ayar, doku, yüzey))
    kabartı = Kabartı(yüzey, kğt.maske, 1.0)
    kırık = bool(yay.katlar) or yay.buruşma > 0
    ışın = Işınlama(kamera, kabartı, 4 if kırık else 8)
    kamera.netlik_kur(lambda x, y: ışın.oku(ışın.z, x, y))
    bitti("yüzey")

    zem = zemin.zemin_yap(ayar.zemin, tohum)
    engeller = []
    if ayar.ışık.telefon_gölgesi:
        engeller.append(telefon_karaltısı(kamera, ayar.ışık.el_gölgesi))
    toner_α = 0.34 - 0.16 * ayar.kâğıt_parlaklığı
    E, (Sk, St) = aydınlat(yüzey.P, yüzey.N, kamera.C, ayar.ışık, engeller,
                           kabartı if yüzey.en_yüksek > 4 else None, 24,
                           ((kğt.parlak, kğt.pürüzlülük), (0.045, toner_α)), gölge_adımı=8 if yüzey.en_yüksek > 4 else 0)
    masa_ışık = MasaIşığı(zem, kamera, ayar.ışık, engeller, kabartı, ışın)
    bitti("ışık")

    from .parmak import Parmak
    prm = Parmak(kamera, yüzey, ayar.ışık, üreteç(tohum, "parmak"), parmak) if parmak > 0 else None

    ışık = _işle_şeritler(ayar, kamera, telefon, ışın, doku, kğt, yüzey, E, Sk, St, zem, masa_ışık, prm, tohum, K)
    bitti("çekim")

    # otomatik poz: kâğıdın görünen bölümünün beyazı
    içi = _kâğıt_maskesi(ışın, kğt, yüzey)
    küçük = cv2.resize(ışık, (ışın.nx * 2, ışın.ny * 2), interpolation=cv2.INTER_AREA) @ np.array([0.2126, 0.7152, 0.0722], F)
    iç2 = cv2.resize(içi.astype(np.uint8), (küçük.shape[1], küçük.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
    beyaz = float(np.percentile(küçük[iç2], 88)) if iç2.sum() > 50 else None
    renk = (karaisim_rengi(ayar.ışık.kelvin) + ayar.ışık.dolgu * karaisim_rengi(ayar.ışık.dolgu_kelvin)) / (1 + ayar.ışık.dolgu)
    if ham:
        return ışık, kamera, ışın
    rgb, ölçü = algilayici.algıla(ışık, telefon, ayar.isp, tohum, renk, beyaz)
    bitti("algılayıcı")

    bilgi = gerçekler(baskı, doku, kğt, yüzey, kamera, ışın, prm)
    bilgi["algılayıcı"] = ölçü
    bilgi["süre"] = süre
    bilgi["hasarlar"] = kğt.notlar + ([dict(hasar="parmak")] if prm else [])
    if ayar.çevirme % 4:
        rgb, bilgi = _çevir(rgb, bilgi, ayar.çevirme % 4)
    return Fotoğraf(rgb, bilgi, kamera, yüzey, doku)


class MasaIşığı:
    """Masanın aydınlanması: geniş alan için kaba, kâğıdın çevresi için ince (gölgeli) harita."""

    def __init__(self, zem, kamera, ayar, engeller, kabartı, ışın, n=16, gök=12):
        m = ışın.masa.reshape(-1, 2)
        a, b = np.clip(np.percentile(m, 0.5, 0) - 20, -900, 900), np.clip(np.percentile(m, 99.5, 0) + 20, -900, 900)
        self.kaba = self._kur(a[0], b[1], b[0] - a[0], b[1] - a[1], 5.0, zem, kamera, ayar, engeller, None, n, gök)
        en, boy = kabartı.yüzey.en, kabartı.yüzey.boy
        p = 34.0
        a, b = np.maximum(a, [-en / 2 - p, -boy / 2 - p]), np.minimum(b, [en / 2 + p, boy / 2 + p])
        self.ince = None
        if (b - a > 10).all():
            self.ince = self._kur(a[0], b[1], b[0] - a[0], b[1] - a[1], 0.75, zem, kamera, ayar, engeller, kabartı, n, gök)

    @staticmethod
    def _kur(x0, y0, en, boy, adım, zem, kamera, ayar, engeller, kabartı, n, gök):
        w, h = max(2, int(en / adım)), max(2, int(boy / adım))
        X, Y = np.meshgrid(x0 + (np.arange(w) + 0.5) * adım, y0 - (np.arange(h) + 0.5) * adım)
        P = np.stack([X, Y, np.zeros_like(X)], -1).astype(F)
        N = np.zeros_like(P)
        N[..., 2] = 1
        E, (S,) = aydınlat(P, N, kamera.C, ayar, engeller, kabartı, n, ((zem.parlak, zem.pürüzlülük),),
                           gölge_adımı=9 if kabartı is not None else 0, gök=gök if kabartı is not None else 0)
        if kabartı is not None:
            E = cv2.GaussianBlur(E, (0, 0), 0.7)
        return dict(x0=x0, y0=y0, adım=adım, E=E, S=S, w=w, h=h)

    def oku(self, x, y):
        def al(q, ad):
            return örnekle(q[ad], (x - q["x0"]) / q["adım"] - 0.5, (q["y0"] - y) / q["adım"] - 0.5)
        E, S = al(self.kaba, "E"), al(self.kaba, "S")
        if self.ince is not None:
            q = self.ince
            sx, sy = x - q["x0"], q["y0"] - y
            k = np.minimum(np.minimum(sx, q["w"] * q["adım"] - sx), np.minimum(sy, q["h"] * q["adım"] - sy))
            k = np.clip(k / 12.0, 0, 1)[..., None]
            if k.max() > 0:
                E = E + (al(q, "E") - E) * k
                S = S + (al(q, "S") - S) * k
        return E, S


def _kâğıt_maskesi(ışın, kğt, yüzey):
    u, v = ışın.uv[..., 0], ışın.uv[..., 1]
    m = ışın.buldu & (u > 0) & (v > 0) & (u < yüzey.en) & (v < yüzey.boy)
    if kğt.maske is not None:
        m &= örnekle(kğt.maske, u / ADIM - 0.5, v / ADIM - 0.5) > 0
    return m


def _işle_şeritler(ayar, kamera, telefon, ışın, doku, kğt, yüzey, E, Sk, St, zem, masa_ışık, prm, tohum, K):
    w, h = kamera.w, kamera.h
    # piksel başına mm: mürekkep haritası ne kadar ön süzülmeli?
    du = np.hypot(np.diff(ışın.uv[..., 0], axis=1), np.diff(ışın.uv[..., 1], axis=1))[:-1] / ışın.adım
    dv = np.hypot(np.diff(ışın.uv[..., 0], axis=0), np.diff(ışın.uv[..., 1], axis=0))[:, :-1] / ışın.adım
    m = _kâğıt_maskesi(ışın, kğt, yüzey)[:-1, :-1]
    ayak = np.sqrt(du * dv)
    a, b = (np.percentile(ayak[m], [3, 97]) if m.sum() > 20 else (0.075, 0.075))
    ayak = np.pad(np.clip(ayak, a * 0.9, b * 1.1), ((0, 1), (0, 1)), mode="edge").astype(F)
    ayak = cv2.GaussianBlur(ayak, (0, 0), 3)
    σa, σb = 0.5 * a / K / doku.adım, 0.5 * b / K / doku.adım
    I1 = _ön_süzgeç(doku.geçirme, σa)
    iki = σb / max(σa, 1e-3) > 1.22 and σb > 0.42
    I2 = _ön_süzgeç(doku.geçirme, σb) if iki else None
    p_mm = float(np.median(ayak[:-1, :-1][m])) if m.sum() > 20 else 0.075

    # netsizlik + köşe yumuşaması, kaba ızgarada
    PX = (np.arange(ışın.nx) - 3 + 0.5) * ışın.adım
    PY = (np.arange(ışın.ny) - 3 + 0.5) * ışın.adım
    r2 = ((PX[None] - w / 2) ** 2 + (PY[:, None] - h / 2) ** 2) / kamera.yarı_köşegen ** 2
    σ0 = telefon.σ_mercek * (1 + 0.8 * ayar.mercek_kiri)
    ek = 4 * σ0 ** 2 * ((1 + telefon.köşe * r2) ** 2 - 1)
    r_net = np.sqrt(kamera.bulanıklık_yarıçapı(ışın.z) ** 2 + ek).astype(F)
    r_net = np.minimum(r_net, 17.0)
    r_içi = r_net[3:-3, 3:-3]
    tit = titreme_çekirdeği(üreteç(tohum, "titreme"), ayar.titreme * K)
    pad = int(np.ceil(max(r_içi.max(), 0) + 4 * σ0 + ayar.titreme / 2)) + 3
    pad = min(pad, 40)

    za = np.deg2rad(ayar.zemin_dönmesi)
    döndür = np.array([[np.cos(za), np.sin(za)], [-np.sin(za), np.cos(za)]], F)
    masa = ışın.masa
    zemin_m = np.stack([masa[..., 0] * döndür[0, 0] + masa[..., 1] * döndür[0, 1],
                        masa[..., 0] * döndür[1, 0] + masa[..., 1] * döndür[1, 1]], -1)
    çıktı = np.empty((h, w, 3), F)
    boy = 384
    for y0 in range(0, h, boy):
        y1 = min(h, y0 + boy)
        a0, a1 = y0 - pad, y1 + pad
        uv = ışın.aç(ışın.uv, a0, a1, w, K)
        u, v = uv[..., 0], uv[..., 1]
        # kâğıdın kenarı: işaretli uzaklıktan yumuşatılmış örtme
        d = np.minimum(np.minimum(u, yüzey.en - u), np.minimum(v, yüzey.boy - v))
        if kğt.maske is not None:
            d = np.minimum(d, örnekle(kğt.maske, u / ADIM - 0.5, v / ADIM - 0.5))
        α = np.clip(d / (p_mm / K) + 0.5, 0, 1)
        g = np.zeros(u.shape + (3,), F)
        if α.max() > 0:
            i, j = (u - doku.x0) / doku.adım - 0.5, (v - doku.y0) / doku.adım - 0.5
            I = cv2.remap(I1, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=255).astype(F)
            if iki:
                t = np.clip((ışın.aç(ayak, a0, a1, w, K) - a) / (b - a), 0, 1)
                I += (cv2.remap(I2, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=255) - I) * t
            I *= F(1 / 255)
            taban = cv2.remap(kğt.renk, u / F(ADIM) - F(0.5), v / F(ADIM) - F(0.5), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            gi, gj = (u + F(yüzey.pay)) / F(yüzey.g), (v + F(yüzey.pay)) / F(yüzey.g)
            e = cv2.remap(E, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            sk = cv2.remap(Sk, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            st = cv2.remap(St, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            I3 = I[..., None]
            g = taban * e * I3 + sk + (st - sk) * (1 - I3)
        if α.min() < 1:
            xy = ışın.aç(masa, a0, a1, w, K)
            zz = ışın.aç(zemin_m, a0, a1, w, K)
            i, j = zem.uv(zz[..., 0], zz[..., 1])
            k = cv2.remap(zem.renk, i.astype(F), j.astype(F), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            Em, Sm = masa_ışık.oku(xy[..., 0], xy[..., 1])
            k = k * Em + Sm
            g = g * α[..., None] + k * (1 - α[..., None])
        if prm is not None:
            g = prm.boya(g, a0, a1, w, K)
        rh = ışın.aç(r_net, a0, a1, w, K)
        g = değişken_bulanıklaştır(g.astype(F), rh, σ0, K, tit)
        g = g[pad * K:g.shape[0] - pad * K]
        çıktı[y0:y1] = cv2.resize(g, (w, y1 - y0), interpolation=cv2.INTER_AREA) if K > 1 else g
    return çıktı


def gerçekler(baskı, doku, kğt, yüzey, kamera, ışın, prm):
    """Fotoğraftaki gerçek yerler: yaprak köşeleri, gözler, pullar, görünürlük."""
    def yansıt(x, y):
        u, v = doku.kâğıda(x, y)
        P = yüzey.yer(u, v)
        p, z = kamera.izdüşür(P)
        # görünür mü: karede, kâğıtta, önü açık
        g = (p[..., 0] > 0) & (p[..., 1] > 0) & (p[..., 0] < kamera.w) & (p[..., 1] < kamera.h)
        uv = ışın.oku(ışın.uv, p[..., 0].ravel(), p[..., 1].ravel()).reshape(p.shape)
        g &= np.hypot(uv[..., 0] - u, uv[..., 1] - v) < 0.8
        if kğt.maske is not None:
            g &= örnekle(kğt.maske, np.ravel(u) / ADIM - 0.5, np.ravel(v) / ADIM - 0.5).reshape(np.shape(u)) > 0
        if prm is not None:
            g &= ~prm.örter(p[..., 0], p[..., 1])
        return p, g

    yapraklar = []
    for no, y in enumerate(baskı.yapraklar):
        k, kg = yansıt(*y.köşeler().T)
        g, gg = yansıt(*y.gözler().T)
        pul = y.pullar()
        var = ~np.isnan(pul[..., 0])
        p = np.full(pul.shape, np.nan)
        pg = np.zeros(pul.shape[:2], bool)
        q, qg = yansıt(pul[var][:, 0], pul[var][:, 1])
        p[var], pg[var] = q, qg
        kenar = np.hypot(*(np.roll(k, -1, 0) - k).T)
        yapraklar.append(dict(
            no=no, m=y.m, n=y.n, adım_mm=round(y.adım / 100, 4),
            köşeler=np.round(k, 2).tolist(), gözler=np.round(g, 2).tolist(), göz_görünür=gg.tolist(),
            pullar=np.where(np.isnan(p), None, np.round(p, 2)).tolist(),
            pul_görünür=int(qg.sum()), pul_sayısı=int(var.sum()),
            görünen=round(float(qg.mean()), 3),
            göze_px=[round(float(min(kenar[0] / y.S, kenar[2] / y.S, kenar[1] / y.T, kenar[3] / y.T)), 2),
                     round(float(max(kenar[0] / y.S, kenar[2] / y.S, kenar[1] / y.T, kenar[3] / y.T)), 2)]))
    u = np.array([0, yüzey.en, yüzey.en, 0])
    v = np.array([0, 0, yüzey.boy, yüzey.boy])
    kp, _ = kamera.izdüşür(yüzey.yer(u, v))
    return dict(en=kamera.w, boy=kamera.h, kâğıt_köşeleri=np.round(kp, 2).tolist(), yapraklar=yapraklar,
                uzaklık_mm=round(kamera.uzaklık, 1), yükseklik_mm=round(yüzey.en_yüksek, 2),
                netsizlik_px=[round(float(q), 2) for q in np.percentile(kamera.bulanıklık_yarıçapı(ışın.z[3:-3, 3:-3]), [2, 50, 98])])


def _çevir(rgb, bilgi, n):
    """Fotoğrafı saat yönünün tersine n·90° çevirir, gerçek yerleri de birlikte."""
    H, W = rgb.shape[:2]

    def nok(p):
        if p is None or p[0] is None:
            return p
        x, y = p
        w, h = W, H
        for _ in range(n):
            x, y = y, w - x
            w, h = h, w
        return [round(x, 2), round(y, 2)]

    bilgi["en"], bilgi["boy"] = (H, W) if n % 2 else (W, H)
    bilgi["kâğıt_köşeleri"] = [nok(p) for p in bilgi["kâğıt_köşeleri"]]
    for y in bilgi["yapraklar"]:
        y["köşeler"] = [nok(p) for p in y["köşeler"]]
        y["gözler"] = [nok(p) for p in y["gözler"]]
        y["pullar"] = [[nok(p) for p in s] for s in y["pullar"]]
    return np.rot90(rgb, n).copy(), bilgi


