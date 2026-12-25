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
from .araclar import F, disk_çekirdek, karaisim_rengi, örnekle, üreteç, ızgara_aç
from .isik import IşıkAyarı, Kabartı, aydınlat, telefon_karaltısı
from .kagit import ADIM
from .kahin import ölç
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
        return ızgara_aç(h, self.adım * K, 3, y0 * K, y1 * K, w * K)

    def oku(self, h, px, py):
        return örnekle(h, np.asarray(px) / self.adım + 3 - 0.5, np.asarray(py) / self.adım + 3 - 0.5)


def değişken_bulanıklaştır(g, r_harita, titreme):
    """El titremesi ve yere göre değişen netsizlik. r_harita: netsizlik yarıçapı, piksel.

    Mercek bulanıklığı ince ızgarada uygulanmış ve ışık piksellere ortalanmış olmalıdır: 0,5
    çevrim/piksel üstünde kayda değer ayrıntı kalmadığı için burada piksel ızgarası yeter.
    """
    if titreme is not None and titreme.shape[0] > 1:
        g = cv2.filter2D(g, -1, titreme, borderType=cv2.BORDER_REFLECT)
    en_az, en_çok = float(r_harita.min()), float(r_harita.max())
    if en_çok < 0.25:
        return g
    if en_çok - en_az < 0.12:                                   # tek düzey yeter
        return cv2.filter2D(g, -1, disk_çekirdek((en_az + en_çok) / 2), borderType=cv2.BORDER_REFLECT)
    düzey = np.array([0, 0.7, 1.05, 1.5, 2.1, 3.0, 4.2, 6.0, 8.5, 12.0, 17.0])
    ilk = max(0, int(np.searchsorted(düzey, en_az, side="right")) - 1)
    son = min(len(düzey) - 1, int(np.searchsorted(düzey, en_çok)))
    çıktı = np.zeros_like(g)
    v = r_harita ** 2
    boy = 256
    for i in range(ilk, son + 1):
        # komşu düzeyler arasında yarıçapın karesine göre doğrusal geçiş (değişinti toplanır)
        x = [düzey[j] ** 2 for j in range(max(ilk, i - 1), min(son, i + 1) + 1)]
        w = [1.0 if düzey[j] ** 2 == düzey[i] ** 2 else 0.0 for j in range(max(ilk, i - 1), min(son, i + 1) + 1)]
        çek = disk_çekirdek(düzey[i]) if düzey[i] > 0 else None
        pad = 0 if çek is None else çek.shape[0] // 2
        for a in range(0, g.shape[0], boy):                     # yalnızca bu düzeyin geçtiği şeritler
            b = min(g.shape[0], a + boy)
            ağ = np.interp(v[a:b], x, w).astype(F)
            if ağ.max() <= 0:
                continue
            if çek is None:
                k = g[a:b]
            else:
                ü, l = max(0, a - pad), min(g.shape[0], b + pad)
                k = cv2.filter2D(g[ü:l], -1, çek, borderType=cv2.BORDER_REFLECT)[a - ü:b - ü]
            çıktı[a:b] += k * ağ[..., None]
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


def çek(baskı, ayar, tohum=0, K=2, ham=False, doku_değiştir=None, kâhin=True):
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
    toner_α = 0.42 - 0.22 * ayar.kâğıt_parlaklığı
    kıvrık = yüzey.en_yüksek > 4
    engebeli = kıvrık or kırık
    E, (Sk, St) = aydınlat(yüzey.P, yüzey.N, kamera.C, ayar.ışık, engeller, kabartı if engebeli else None, 24,
                           ((kğt.parlak, kğt.pürüzlülük), (0.042, toner_α)), gök=16 if engebeli else 0,
                           seyrek=2 if engebeli else 4,
                           parlak_seyrek=2 if kırık else 8, parlak_n=8 if kırık else 16)
    masa_ışık = MasaIşığı(zem, kamera, ayar.ışık, engeller, kabartı, ışın)
    bitti("ışık")

    from .parmak import Parmak
    prm = Parmak(kamera, yüzey, ayar.ışık, üreteç(tohum, "parmak"), parmak) if parmak > 0 else None

    σ0, σ_ince, pad = mercek_ölçünleri(telefon, ayar.mercek_kiri, K)
    katman = KâğıtKatmanı(ışın, doku, kğt, yüzey, E, Sk, St, K)
    masa = MasaKatmanı(zem, masa_ışık, ışın, ayar.zemin_dönmesi, katman.p_mm, K)
    ışık = katmanları_işle(kamera, masa, [katman], prm, σ_ince, pad, K)
    ışık = netsizlik_uygula(ışık, kamera, ışın, ışın.z, σ0, titreme_çekirdeği(üreteç(tohum, "titreme"), ayar.titreme), ayar.mercek_kiri)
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
    if kâhin and baskı.yapraklar:
        bilgi["kâhin"] = ölç(rgb, baskı, doku, yüzey, kamera, [y["görünen"] > 0.25 for y in bilgi["yapraklar"]])
        bitti("kâhin")
    if ayar.çevirme % 4:
        rgb, bilgi = _çevir(rgb, bilgi, ayar.çevirme % 4)
    return Fotoğraf(rgb, bilgi, kamera, yüzey, doku)


class MasaIşığı:
    """Masanın aydınlanması: geniş alan için kaba, kâğıdın çevresi için ince (gölgeli) harita."""

    def __init__(self, zem, kamera, ayar, engeller, kabartı, ışın, n=20, gök=20):
        m = ışın.masa.reshape(-1, 2)
        a, b = np.clip(np.percentile(m, 0.5, 0) - 20, -900, 900), np.clip(np.percentile(m, 99.5, 0) + 20, -900, 900)
        self.kaba = self._kur(a[0], b[1], b[0] - a[0], b[1] - a[1], 6.0, zem, kamera, ayar, engeller, None, n, gök)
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
        if kabartı is None:
            E, (S,) = aydınlat(P, N, kamera.C, ayar, engeller, None, n, ((zem.parlak, zem.pürüzlülük),))
        else:
            _, (S,) = aydınlat(P, N, kamera.C, ayar, engeller, None, 6, ((zem.parlak, zem.pürüzlülük),), seyrek=8, parlak_seyrek=8)
            g = isik.KâğıtGölgesi(kabartı)
            G, A = isik.ışık_topla(P, ayar, engeller, None, n, gök, lambda l: g.maske(l, x0, y0, adım, w, h))
            E = np.clip(G[..., 2], 0, None)[..., None] * karaisim_rengi(ayar.kelvin) + A[..., None] * karaisim_rengi(ayar.dolgu_kelvin)
            E = cv2.GaussianBlur(E.astype(F), (0, 0), 0.8)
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


class KâğıtKatmanı:
    """Bir kâğıdın karedeki görüntüsü. Mürekkep K x K ince örnekle, yavaş değişen her şey (kâğıt rengi,
    ışık) piksel başına bir örnekle okunur: ışık = tonerin parlaması + geçirme · (kâğıt - parlama)."""

    def __init__(self, ışın, doku, kğt, yüzey, E, Sk, St, K):
        self.ışın, self.doku, self.kğt, self.yüzey, self.K = ışın, doku, kğt, yüzey, K
        self.E, self.Sk, self.St = E, Sk, St
        # piksel başına mm: mürekkep haritası ne kadar ön süzülmeli?
        du = np.hypot(np.diff(ışın.uv[..., 0], axis=1), np.diff(ışın.uv[..., 1], axis=1))[:-1] / ışın.adım
        dv = np.hypot(np.diff(ışın.uv[..., 0], axis=0), np.diff(ışın.uv[..., 1], axis=0))[:, :-1] / ışın.adım
        m = _kâğıt_maskesi(ışın, kğt, yüzey)[:-1, :-1]
        ayak = np.sqrt(du * dv)
        var = m.sum() > 20
        self.a, self.b = np.percentile(ayak[m], [3, 97]) if var else (0.075, 0.075)
        self.p_mm = float(np.median(ayak[m])) if var else 0.075
        ayak = np.pad(np.clip(ayak, self.a * 0.9, self.b * 1.1), ((0, 1), (0, 1)), mode="edge").astype(F)
        self.ayak = cv2.GaussianBlur(ayak, (0, 0), 3)
        σa, σb = 0.5 * self.a / K / doku.adım, 0.5 * self.b / K / doku.adım
        self.I1 = _ön_süzgeç(doku.geçirme, σa)
        self.iki = σb / max(σa, 1e-3) > 1.22 and σb > 0.42
        self.I2 = _ön_süzgeç(doku.geçirme, σb) if self.iki else None
        self.taban = kğt.renk if self.p_mm < 0.12 else cv2.GaussianBlur(kğt.renk, (0, 0), 0.5 * self.p_mm / ADIM)

    def _uzaklık(self, u, v):
        """Kâğıdın kenarına uzaklık, mm; içeride artı."""
        d = np.minimum(np.minimum(u, self.yüzey.en - u), np.minimum(v, self.yüzey.boy - v))
        if self.kğt.maske is not None:
            d = np.minimum(d, örnekle(self.kğt.maske, u / ADIM - 0.5, v / ADIM - 0.5))
        return d

    def şerit(self, a0, a1, w):
        """[a0, a1) satırları: (renk, örtme); kâğıt hiç yoksa (None, 0), şeridi tümüyle kaplıyorsa örtme None."""
        ışın, K, doku, yüzey = self.ışın, self.K, self.doku, self.yüzey
        uv = ışın.aç(ışın.uv, a0, a1, w, 1)
        u, v = uv[..., 0], uv[..., 1]
        d = self._uzaklık(u, v)
        if d.max() < -3 * self.p_mm:
            return None, 0
        boyK = (w * K, (a1 - a0) * K)
        g = cv2.remap(self.taban, u / F(ADIM) - F(0.5), v / F(ADIM) - F(0.5), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        gi, gj = (u + F(yüzey.pay)) / F(yüzey.g), (v + F(yüzey.pay)) / F(yüzey.g)
        g *= cv2.remap(self.E, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        st = cv2.remap(self.St, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        g += cv2.remap(self.Sk, gi, gj, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        g -= st
        uK = ışın.aç(ışın.uv, a0, a1, w, K)
        i, j = (uK[..., 0] - F(doku.x0)) / F(doku.adım) - F(0.5), (uK[..., 1] - F(doku.y0)) / F(doku.adım) - F(0.5)
        I = cv2.remap(self.I1, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=255)
        if self.iki:                                            # uzak ve yakın kenar için iki ön süzgeç arasında geçiş
            t = np.clip((ışın.aç(self.ayak, a0, a1, w, K) - F(self.a)) / F(self.b - self.a), 0, 1) * 255
            t = t.astype(np.uint8)
            J = cv2.remap(self.I2, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=255)
            I = cv2.add(cv2.multiply(J, t, scale=1 / 255.0), cv2.multiply(I, 255 - t, scale=1 / 255.0))
        g = cv2.resize(g, boyK, interpolation=cv2.INTER_LINEAR)
        cv2.multiply(g, cv2.merge([I, I, I]), dst=g, scale=1 / 255.0, dtype=cv2.CV_32F)
        cv2.add(g, cv2.resize(st, boyK, interpolation=cv2.INTER_LINEAR), dst=g)
        if d.min() >= 3 * self.p_mm:
            return g, None
        # kâğıdın kenarı: ince ızgarada işaretli uzaklıktan yumuşak örtme
        return g, np.clip(self._uzaklık(uK[..., 0], uK[..., 1]) * F(K / self.p_mm) + F(0.5), 0, 1)[..., None]


class MasaKatmanı:
    """Kâğıdın altındaki düzlem: dokusu, üstüne düşen ışık ve gölgeler."""

    def __init__(self, zem, masa_ışık, ışın, dönme, p_mm, K):
        self.zem, self.masa_ışık, self.ışın, self.K = zem, masa_ışık, ışın, K
        self.renk = zem.renk if p_mm < 1.2 * zem.adım else cv2.GaussianBlur(zem.renk, (0, 0), 0.5 * p_mm / zem.adım)
        a, m = np.deg2rad(dönme), ışın.masa
        self.dönük = np.stack([m[..., 0] * np.cos(a) + m[..., 1] * np.sin(a), -m[..., 0] * np.sin(a) + m[..., 1] * np.cos(a)], -1).astype(F)

    def şerit(self, a0, a1, w):
        xy = self.ışın.aç(self.ışın.masa, a0, a1, w, 1)
        zz = self.ışın.aç(self.dönük, a0, a1, w, 1)
        i, j = self.zem.uv(zz[..., 0], zz[..., 1])
        k = cv2.remap(self.renk, i.astype(F), j.astype(F), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        E, S = self.masa_ışık.oku(xy[..., 0], xy[..., 1])
        return cv2.resize(k * E + S, (w * self.K, (a1 - a0) * self.K), interpolation=cv2.INTER_LINEAR)


def mercek_ölçünleri(telefon, kir, K):
    """Mercek bulanıklığı: (piksel cinsinden σ, ince ızgarada uygulanacak σ, şerit payı)."""
    σ0 = telefon.σ_mercek * (1 + 0.8 * kir)
    # mürekkep haritasının ön süzgeci (alt örnek aralığının yarısı) mercek bulanıklığından düşülür
    return σ0, float(np.sqrt(max((σ0 * K) ** 2 - 1 / 6, 0.09))), int(np.ceil(4 * σ0)) + 1


def katmanları_işle(kamera, masa, kâğıtlar, prm, σ_ince, pad, K):
    """Masa + kâğıtlar + parmak -> algılayıcı düzleminde, mercekten geçmiş doğrusal ışık (netsizlik hariç)."""
    w, h = kamera.w, kamera.h
    çıktı = np.empty((h, w, 3), F)
    boy = 256
    for y0 in range(0, h, boy):
        y1 = min(h, y0 + boy)
        a0, a1 = y0 - pad, y1 + pad
        g, üstte = None, []
        for k in reversed(kâğıtlar):                            # üstten alta: tümüyle kaplayan varsa altını çizme
            r, α = k.şerit(a0, a1, w)
            if r is None:
                continue
            if α is None:
                g = r
                break
            üstte.append((r, α))
        if g is None:
            g = masa.şerit(a0, a1, w)
        for r, α in reversed(üstte):
            g = g + (r - g) * α
        if prm is not None:
            g = prm.boya(g, a0, a1, w, K).astype(F)
        g = cv2.GaussianBlur(g, (0, 0), σ_ince, borderType=cv2.BORDER_REFLECT)[pad * K:-pad * K]
        çıktı[y0:y1] = cv2.resize(g, (w, y1 - y0), interpolation=cv2.INTER_AREA) if K > 1 else g
    return çıktı


def netsizlik_uygula(ışık, kamera, ışın, z, σ0, titreme, kir):
    """Odak dışı bulanıklık + köşe yumuşaması + el titremesi + mercek kiri. z: ışın ızgarasında derinlik."""
    w, h = kamera.w, kamera.h
    PX = (np.arange(ışın.nx) - 3 + 0.5) * ışın.adım
    PY = (np.arange(ışın.ny) - 3 + 0.5) * ışın.adım
    r2 = ((PX[None] - w / 2) ** 2 + (PY[:, None] - h / 2) ** 2) / kamera.yarı_köşegen ** 2
    ek = 4 * σ0 ** 2 * ((1 + kamera.telefon.köşe * r2) ** 2 - 1)
    r_net = np.minimum(np.sqrt(kamera.bulanıklık_yarıçapı(z) ** 2 + ek), 17.0).astype(F)
    ışık = değişken_bulanıklaştır(ışık, ışın.aç(r_net, 0, h, w, 1), titreme)
    if kir > 0:                                                 # parmak izi: geniş, zayıf bir sis
        q = cv2.resize(ışık, (w // 16, h // 16), interpolation=cv2.INTER_AREA)
        q = cv2.GaussianBlur(q, (0, 0), 7)
        ışık += (cv2.resize(q, (w, h), interpolation=cv2.INTER_LINEAR) - ışık) * F(0.22 * kir)
    return ışık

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
    if bilgi["kâğıt_köşeleri"]:
        bilgi["kâğıt_köşeleri"] = [nok(p) for p in bilgi["kâğıt_köşeleri"]]
    for y in bilgi["yapraklar"]:
        y["köşeler"] = [nok(p) for p in y["köşeler"]]
        y["gözler"] = [nok(p) for p in y["gözler"]]
        y["pullar"] = [[nok(p) for p in s] for s in y["pullar"]]
    return np.rot90(rgb, n).copy(), bilgi


