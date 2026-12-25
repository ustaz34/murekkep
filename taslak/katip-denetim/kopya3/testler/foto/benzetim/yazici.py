"""Yazıcı: damla listesini kâğıttaki mürekkebe çevirir.

Zincir: sayfa düzeneği (ölçek, eğiklik, kayma) -> RIP (damlaların 600/1200 dpi ızgaraya
oturması) -> lazer beneği ya da püskürtülen damlacık -> toner/mürekkep yayılması, kenar pürüzü,
bant, çizgi, sıçrantı -> kâğıt içinde ışığın yanal saçılması (optik nokta kazancı).

Sonuç, kâğıdın yansıtmasıyla çarpılacak bir "geçirme" haritasıdır (255 = çıplak kâğıt).
Harita çalışma çözünürlüğünde (1200 ya da 2400 dpi) uint8 tutulur; koca A4 yaklaşık 139 MB'dir.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np

from .araclar import F, bulut, ince_gürültü, sarmalı_bulanık, üreteç, yumuşak_basamak


@dataclass
class YazıcıAyarı:
    tür: str = "lazer"            # lazer | puskurtme
    dpi: int = 600
    kural: str = "merkez"         # merkez: ortası dairede olan piksel basılır; dokunan: dairenin değdiği her piksel
    ölçek_x: float = 1.0
    ölçek_y: float = 1.0          # "sayfaya sığdır" seçeneği 0,94-0,98 yapar
    eğiklik: float = 0.0          # derece; kâğıdın yazıcıya eğri girmesi
    kayma_x: float = 0.0          # mm
    kayma_y: float = 0.0
    yayılma: float = 8.0          # mikron; kenarın dışarı taşması (mekanik nokta kazancı)
    pürüz: float = 5.0            # mikron; kenar pürüzünün ölçünü
    yoğunluk: float = 1.35        # dolu siyahın optik yoğunluğu
    benek: float = 0.04           # dolu alandaki yoğunluk dalgalanması
    bant: float = 0.03            # ilerleme yönünde dönemsel yoğunluk dalgası (0..1)
    bant_boyu: float = 2.6        # mm
    sıçrantı: float = 6.0         # mm² başına başıboş toner tanesi
    eksik: float = 0.0            # 0..1; toneri bitmek üzere / tıkalı meme
    saçılma_kısa: float = 40.0    # mikron; kâğıt içi saçılmanın dar ve geniş Gauss bileşenleri
    saçılma_uzun: float = 115.0
    saçılma_payı: float = 0.45    # geniş bileşenin ağırlığı


@dataclass
class BasılıDoku:
    """Kâğıttaki mürekkep haritası ve ölçüsü."""

    geçirme: np.ndarray           # uint8, 255 = çıplak kâğıt
    x0: float                     # mm; haritanın sol üst köşesi
    y0: float
    adım: float                   # mm / piksel
    ayar: YazıcıAyarı
    merkez: tuple = field(default=(105.0, 148.5))
    tohum: int = 0

    def kâğıda(self, x, y):
        """Baskı dosyasındaki yer (mm) -> damlanın kâğıtta düştüğü yer (mm)."""
        return düzenek(self.ayar, self.merkez, x, y)


def düzenek(ayar, merkez, x, y):
    cx, cy = merkez
    a = np.deg2rad(ayar.eğiklik)
    dx, dy = (np.asarray(x, float) - cx) * ayar.ölçek_x, (np.asarray(y, float) - cy) * ayar.ölçek_y
    return (cx + ayar.kayma_x + dx * np.cos(a) - dy * np.sin(a),
            cy + ayar.kayma_y + dx * np.sin(a) + dy * np.cos(a))


def damla_döşe(damlalar_px, boy, en, kural):
    """Daireleri (merkez x, y ve çap, piksel biriminde) ikili ızgaraya çizer; sıra korunur."""
    harita = np.zeros((boy, en), np.uint8)
    düz = harita.reshape(-1)
    if len(damlalar_px) == 0:
        return harita
    işaret = damlalar_px[:, 2] > 0
    sınır = np.concatenate([[0], np.nonzero(np.diff(işaret))[0] + 1, [len(işaret)]])
    for a, b in zip(sınır[:-1], sınır[1:]):
        değer = 1 if işaret[a] else 0
        küme = damlalar_px[a:b]
        r = np.abs(küme[:, 2]) / 2
        sıra = np.argsort(r, kind="stable")
        i = 0
        while i < len(sıra):
            # yarıçapları yakın olanları aynı boy yamayla, topluca çiz
            r0 = r[sıra[i]]
            yarı = int(np.ceil(r0 + 1)) + 1
            son = i + int(np.searchsorted(r[sıra[i:]], yarı - 1.0, side="right"))
            son = max(son, i + 1)
            yarı = int(np.ceil(r[sıra[son - 1]])) + 1
            parça = max(1, 4_000_000 // (2 * yarı + 1) ** 2)
            for k in range(i, son, parça):
                s = sıra[k:min(k + parça, son)]
                cx, cy, rr = küme[s, 0], küme[s, 1], r[s]
                ox, oy = np.floor(cx).astype(np.int64), np.floor(cy).astype(np.int64)
                e = np.arange(-yarı, yarı + 1)
                dx = (ox[:, None] + e + 0.5 - cx[:, None]).astype(F)
                dy = (oy[:, None] + e + 0.5 - cy[:, None]).astype(F)
                if kural == "dokunan":
                    dx = np.maximum(np.abs(dx) - 0.5, 0)
                    dy = np.maximum(np.abs(dy) - 0.5, 0)
                iç = (dx * dx)[:, None, :] + (dy * dy)[:, :, None] <= (rr * rr).astype(F)[:, None, None]
                n, j, ii = np.nonzero(iç)
                X, Y = ox[n] + e[ii], oy[n] + e[j]
                m = (X >= 0) & (X < en) & (Y >= 0) & (Y < boy)
                düz[Y[m] * en + X[m]] = değer
            i = son
    return harita


_lif_karosu = {}


def lif_karosu(tohum, karo=2048, sayı=9000, boy=48, kalınlık=1):
    """Kâğıt lifleri: rastgele yönlü ince eğrilerden, ortalaması 0 ölçünü 1 olan karo (çok kullanılır)."""
    anahtar = (tohum % 7, karo, sayı, boy, kalınlık)
    if anahtar in _lif_karosu:
        return _lif_karosu[anahtar]
    rng = üreteç(tohum % 7, "lif", sayı, boy)
    k = np.zeros((karo, karo), np.uint8)
    t = np.linspace(-0.5, 0.5, 7)
    x, y = rng.uniform(0, karo, (2, sayı))
    açı = rng.uniform(0, np.pi, sayı)
    uz = boy * rng.gamma(4, 0.25, sayı)
    kıvrım = rng.normal(0, 0.9, sayı)
    açılar = açı[:, None] + kıvrım[:, None] * t
    px = x[:, None] + uz[:, None] * np.cumsum(np.cos(açılar), 1) / 7
    py = y[:, None] + uz[:, None] * np.cumsum(np.sin(açılar), 1) / 7
    çizgiler = np.stack([px, py], -1)
    parlak = rng.integers(60, 200, sayı)
    for i in range(sayı):
        n = np.rint(çizgiler[i] * 8).astype(np.int32)
        for kx in (0, karo * 8, -karo * 8):
            if not (n[:, 0].max() + kx >= 0 and n[:, 0].min() + kx < karo * 8):
                continue
            katman = n + [kx, 0]
            cv2.polylines(k, [katman], False, int(parlak[i]), kalınlık, cv2.LINE_AA, shift=3)
    g = sarmalı_bulanık(k.astype(F), 0.9)
    g -= sarmalı_bulanık(g, 24)
    g /= g.std()
    _lif_karosu[anahtar] = g
    return g


def bas(baskı, ayar, bölge=None, çalışma_dpi=1200, tohum=0):
    """Baskıyı kâğıda basar. bölge: (x, y, en, boy) mm; verilmezse bütün sayfa."""
    if çalışma_dpi % ayar.dpi:
        raise ValueError("çalışma çözünürlüğü yazıcınınkinin katı olmalı")
    kat = çalışma_dpi // ayar.dpi
    yp = 25.4 / ayar.dpi                       # yazıcı pikseli, mm
    if bölge is None:
        bölge = (0.0, 0.0, baskı.en_mm, baskı.boy_mm)
    i0, j0 = int(np.floor(bölge[0] / yp)), int(np.floor(bölge[1] / yp))
    en = int(np.ceil((bölge[0] + bölge[2]) / yp)) - i0
    boy = int(np.ceil((bölge[1] + bölge[3]) / yp)) - j0
    merkez = (baskı.en_mm / 2, baskı.boy_mm / 2)

    d = baskı.damlalar.astype(np.float64)
    x, y = düzenek(ayar, merkez, d[:, 0] / 100, d[:, 1] / 100)
    if ayar.bant > 0:                          # kâğıt ilerleme hızının oynaması
        y = y + 0.25 * ayar.bant * np.sin(2 * np.pi * y / ayar.bant_boyu)
    if ayar.tür == "puskurtme":                # gidiş ve dönüş geçişleri birbirini tam tutmaz
        rk = üreteç(tohum, "geçiş")
        geçiş = np.floor(y / 8.47).astype(int)
        kay = rk.normal(0, 0.018, geçiş.max() + 2 if len(geçiş) else 1)
        x = x + kay[np.clip(geçiş, 0, len(kay) - 1)] + rk.normal(0, 0.006, len(x))
    k = np.sqrt(ayar.ölçek_x * ayar.ölçek_y)
    p = np.stack([x / yp - i0, y / yp - j0, d[:, 2] / 100 * k / yp], 1)
    r = np.abs(p[:, 2]) / 2 + 2
    p = p[(p[:, 0] > -r) & (p[:, 1] > -r) & (p[:, 0] < en + r) & (p[:, 1] < boy + r)]
    ızgara = damla_döşe(p, boy, en, ayar.kural)
    return mürekkeple(ızgara, ayar, kat, i0 * yp, j0 * yp, merkez, tohum)


def _ters_phi(p):
    """Standart normal dağılımın ters birikimli işlevi (ikiye bölme ile, yalnızca tablo kurmak için)."""
    from math import erf, sqrt
    çıkan = []
    for q in p:
        a, b = -4.0, 4.0
        for _ in range(40):
            o = (a + b) / 2
            if 0.5 * (1 + erf(o / sqrt(2))) < q:
                a = o
            else:
                b = o
        çıkan.append(a)
    return np.array(çıkan)


def _sekizlik(x, orta=128.0, kat=32.0):
    return np.clip(x * kat + orta + 0.5, 0, 255).astype(np.uint8)


def mürekkeple(ızgara, ayar, kat, x0, y0, merkez, tohum):
    """İkili yazıcı ızgarasından geçirme haritası: fizik burada.

    Bulanık benek haritasının değeri kenara olan uzaklığa çevrilir (G = Φ(uzaklık/σ)); yayılma ve
    pürüz bu uzaklığa mikron cinsinden eklenir. Bütün ara adımlar uint8 ve tablo ile yapılır;
    139 milyon piksellik sayfa bir iki saniyede biter.
    """
    boy, en = ızgara.shape
    BOY, EN = boy * kat, en * kat
    adım = 25.4 / ayar.dpi / kat              # mm / çalışma pikseli
    mik = adım * 1000
    rng = üreteç(tohum, "yazıcı", ayar.tür)
    lazer = ayar.tür == "lazer"
    KARO = 2048

    # lazer beneği ya da kâğıda çarpan damlacık: Gauss ölçünü, mikron
    σ = (20.0 if ayar.dpi <= 600 else 15.0) if lazer else 26.0
    birim = 128.0 / (3.2 * σ)                  # uzaklık tablosunda 1 mikronun karşılığı
    uzaklık = np.clip(128 + birim * σ * _ters_phi(np.clip(np.arange(256) / 255.0, 7e-4, 1 - 7e-4)), 0, 255)
    uzaklık_tablosu = (uzaklık + 0.5).astype(np.uint8)
    pay = max(0.55 * mik, 5.0 if lazer else 12.0)   # kenar geçişinin yarı genişliği, mikron
    e = (np.arange(256) - 128) / birim
    kenar_tablosu = (yumuşak_basamak(-pay, pay, e) * 255 + 0.5).astype(np.uint8)

    # karolar: toner öbekleri / lif yönünde sızma, dolu alanın dokusu
    öbek = ince_gürültü(rng, KARO, KARO, sigma=(26.0 if lazer else 34.0) / mik)
    lif = lif_karosu(tohum, boy=int((900 if lazer else 620) / mik), kalınlık=max(1, round(24 / mik)))
    pür = 0.95 * öbek + 0.3 * lif if lazer else 0.55 * öbek + 0.85 * lif
    delik = yumuşak_basamak(2.6, 3.5, np.roll(öbek, (911, 377), (0, 1)))
    doku = 1.02 - (0.030 if lazer else 0.10) * np.abs(sarmalı_bulanık(lif, 1.0)) - (0.55 if lazer else 0.15) * delik
    if not lazer:
        doku = doku - 0.05 + 0.05 * np.roll(öbek, (300, 1200), (0, 1))

    X0, Y0 = int(round(x0 / adım)), int(round(y0 / adım))   # haritanın sayfadaki yeri, piksel

    def yay(karo, orta, k):
        """Karoyu sayfa enine ve bir dilim boyuna uzatır; satır seçimi görünümle (kopyasız) olur."""
        kay = int(rng.integers(KARO)) - Y0, int(rng.integers(KARO)) - X0
        q = np.roll(_sekizlik(karo, orta, k), kay, (0, 1))
        q = np.tile(q, (1, EN // KARO + 1))[:, :EN]
        return np.vstack([q, q[:DİLİM]])

    DİLİM = 1024
    pür8 = yay(pür, 128, 32)
    doku8 = yay(doku, 0, 255)

    # yavaş değişen yoğunluk: bulutlanma, bantlar, boşalan kartuş. Bütün sayfanın 0,5 mm'lik kaba
    # haritasında kurulur ki basılan bölge değişse de aynı sayfa çıksın.
    kaba = 0.5
    gh, gw = int(np.ceil(2 * merkez[1] / kaba)), int(np.ceil(2 * merkez[0] / kaba))
    yoğ = 1 - 0.6 * np.abs(ayar.benek * bulut(rng, gh, gw, 24, 3))
    ys = (np.arange(gh)[:, None] * kaba).astype(F)
    if ayar.bant > 0 and lazer:
        yoğ = yoğ - 0.6 * ayar.bant * (1.0 + 0.6 * np.sin(2 * np.pi * ys / 27.0 + rng.uniform(0, 6))
                                       + 0.4 * np.sin(2 * np.pi * ys / 75.0 + rng.uniform(0, 6)))
    zayıf = np.zeros((gh, gw), F)
    if ayar.eksik > 0 and lazer:
        X = np.arange(gw) * kaba
        for _ in range(rng.poisson(1 + 5 * ayar.eksik)):
            m, w = rng.uniform(0, gw * kaba), rng.uniform(0.4, 1.4) * (1 + ayar.eksik)
            iz = 0.75 + 0.35 * bulut(rng, gh, 1, 60, 2)
            zayıf += (rng.uniform(0.3, 1.0) * min(1.0, 0.3 + ayar.eksik) * np.exp(-0.5 * ((X - m) / w) ** 2)).astype(F) * iz
        zayıf += yumuşak_basamak(0.6, 2.0, bulut(rng, gh, gw, 130, 2)) * ayar.eksik * 0.7
    zayıf = np.clip(zayıf, 0, 1)
    yoğ8 = _sekizlik(np.clip(yoğ, 0, 1) - 0.25 * zayıf, 0, 255)
    zayıf8 = _sekizlik(zayıf, 0, 255)

    def büyüt(g8, a, b):
        """Kaba haritanın [a, b) çalışma satırlarına düşen bölümü."""
        M = np.array([[adım / kaba, 0, (X0 + 0.5) * adım / kaba - 0.5],
                      [0, adım / kaba, (Y0 + a + 0.5) * adım / kaba - 0.5]])
        return cv2.warpAffine(g8, M, (EN, b - a), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                              borderMode=cv2.BORDER_REPLICATE)

    kapla = np.empty((BOY, EN), np.uint8)
    pad = int(np.ceil(4 * σ / mik / kat)) + 1
    for a in range(0, BOY, DİLİM):
        b = min(BOY, a + DİLİM)
        jü, jl = max(0, a // kat - pad), min(boy, -(-b // kat) + pad)
        g = ızgara[jü:jl] * np.uint8(255)
        if kat > 1:
            g = cv2.resize(g, (EN, (jl - jü) * kat), interpolation=cv2.INTER_NEAREST)
        g = cv2.GaussianBlur(g, (0, 0), σ / mik)[a - jü * kat:b - jü * kat]
        g = cv2.LUT(g, uzaklık_tablosu)
        k = a % KARO
        p = pür8[k:k + b - a]
        kp = ayar.pürüz * birim / 32.0
        # kenarı yayılma kadar dışarı al, pürüzle oynat
        g = cv2.addWeighted(g, 1.0, p, kp, ayar.yayılma * birim - 128 * kp)
        if ayar.eksik > 0 and lazer:
            z = büyüt(zayıf8, a, b)
            g = cv2.addWeighted(g, 1.0, z, -14.0 * birim / 255, 0)   # zayıf toner damlayı inceltir
            c = cv2.LUT(g, kenar_tablosu)
            # ve dolu alanı öbek öbek boşaltır
            q = cv2.addWeighted(p, 1.0, z, -6.0 * 32 / 255, 3.0 * 32)
            q = cv2.LUT(q, (yumuşak_basamak(-0.6, 0.6, (np.arange(256) - 128) / 32.0) * 255 + 0.5).astype(np.uint8))
            c = cv2.multiply(c, q, scale=1 / 255.0)
        else:
            c = cv2.LUT(g, kenar_tablosu)
        c = cv2.multiply(c, doku8[k:k + b - a], scale=1 / 255.0)
        kapla[a:b] = cv2.multiply(c, büyüt(yoğ8, a, b), scale=1 / 255.0)
    del pür8, doku8

    if not lazer:
        _püskürtme_çizgileri(kapla, ayar, rng, adım, y0)
    if ayar.sıçrantı > 0:
        _sıçrat(kapla, ayar, rng, adım)

    # optik nokta kazancı: ışık kâğıda mürekkepten geçerek girer, saçılır, yine mürekkepten çıkar
    t_dolu = 10 ** (-ayar.yoğunluk / 2)
    tablo = np.clip(255 * (1 - (np.arange(256) / 255.0) * (1 - t_dolu)) + 0.5, 0, 255).astype(np.uint8)
    T = cv2.LUT(kapla, tablo)
    del kapla
    kısa = cv2.GaussianBlur(T, (0, 0), ayar.saçılma_kısa / mik)
    # geniş bileşen çeyrek çözünürlükte yeter
    küçük = cv2.resize(T, (max(1, EN // 4), max(1, BOY // 4)), interpolation=cv2.INTER_AREA)
    küçük = cv2.GaussianBlur(küçük, (0, 0), ayar.saçılma_uzun / mik / 4)
    uzun = cv2.resize(küçük, (EN, BOY), interpolation=cv2.INTER_LINEAR)
    S = cv2.addWeighted(kısa, 1 - ayar.saçılma_payı, uzun, ayar.saçılma_payı, 0)
    del kısa, uzun, küçük
    I = cv2.multiply(T, S, scale=1 / 255.0)
    return BasılıDoku(I, x0, y0, adım, ayar, merkez, tohum)


def _püskürtme_çizgileri(kapla, ayar, rng, adım, y0):
    """Kafa geçişlerinin ek yerleri ve tıkalı memeler: yatay ince çizgiler."""
    BOY, EN = kapla.shape
    geçiş = 8.47
    ilk = int(np.floor(y0 / geçiş))
    for g in range(ilk, int((y0 + BOY * adım) / geçiş) + 2):
        yer = int(round((g * geçiş - y0) / adım))
        kalın = max(1, int(round(rng.uniform(0.02, 0.055) / adım)))
        if 0 <= yer < BOY and ayar.bant > 0:
            güç = 1 - ayar.bant * rng.uniform(2, 7)
            s = kapla[yer:yer + kalın]
            s[:] = cv2.convertScaleAbs(s, alpha=max(0.0, güç))
    if ayar.eksik > 0:
        memeler = rng.uniform(0, geçiş, rng.poisson(1 + 9 * ayar.eksik))
        kalın = max(1, int(round(0.042 / adım)))
        for m in memeler:
            for g in range(ilk, int((y0 + BOY * adım) / geçiş) + 2):
                yer = int(round((g * geçiş + m - y0) / adım))
                if 0 <= yer < BOY and rng.random() < 0.9:
                    s = kapla[yer:yer + kalın]
                    s[:] = cv2.convertScaleAbs(s, alpha=0.12)


def _sıçrat(kapla, ayar, rng, adım):
    """Başıboş toner taneleri: çoğu damlaların yakınında, birazı her yerde."""
    BOY, EN = kapla.shape
    adet = int(ayar.sıçrantı * BOY * EN * adım * adım)
    if adet == 0:
        return
    dolu = cv2.resize(kapla, (max(1, EN // 16), max(1, BOY // 16)), interpolation=cv2.INTER_AREA)
    aday = rng.integers(0, BOY * EN, adet * 3)
    y, x = aday // EN, aday % EN
    ağ = dolu[np.minimum(y // 16, dolu.shape[0] - 1), np.minimum(x // 16, dolu.shape[1] - 1)] / 255.0
    seç = rng.random(len(aday)) < 0.06 + 0.9 * ağ
    i = aday[seç]
    düz = kapla.reshape(-1)
    tane = np.pi / 4 * (rng.gamma(9, 1.0, len(i)) / 1000 / adım) ** 2 * 255   # ~9 mikronluk taneler
    düz[i] = np.maximum(düz[i], np.clip(tane, 0, 220).astype(np.uint8))
