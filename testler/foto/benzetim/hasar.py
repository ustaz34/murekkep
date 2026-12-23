"""Kâğıdın başına gelenler: kahve, kalem, fosforlu kalem, kat izi, yırtık, toz.

Her hasar üç yere dokunabilir: kâğıdın rengi (0,1 mm harita), mürekkebin geçirme haritası
(çatlayan toner, dağılan mürekkep, yırtıkta soyulan yüz) ve yüzeyin biçimi (`YüzeyAyarı`).
"""

import cv2
import numpy as np

from .araclar import F, bulut, ince_gürültü, üreteç, yumuşak_basamak
from .kagit import ADIM, ızgara_mm

KAHVE = np.array([0.27, 0.57, 1.0], F)       # sulu kahvenin R, G, B soğurma oranı


# ---------------------------------------------------------------- kahve

def _leke_alanı(rng, biçim, cx, cy, r, bozukluk=0.10, saçak=0.5):
    """Lekenin kenarına işaretli uzaklık (mm, içeride eksi). Kenar düşük ve yüksek sıklıkta oynar."""
    x, y = ızgara_mm(biçim)
    X, Y = x - cx, y - cy
    ρ, θ = np.hypot(X, Y), np.arctan2(Y, X)
    R = np.full(θ.shape, r, F)
    for k in range(2, 9):
        R += r * bozukluk * rng.normal() / k ** 0.9 * np.cos(k * θ + rng.uniform(0, 6.28)).astype(F)
    f = (ρ - R).astype(F)
    f += saçak * 0.9 * bulut(rng, *biçim, 60, 3, 0.55)
    f += saçak * 0.12 * bulut(rng, *biçim, 8, 2, 0.6)
    return f


def _kahve_derinliği(rng, f, koyu, halka, genişlik):
    """Kahve lekesinin optik derinliği: kuruyan sıvı boyar maddeyi kenara taşır (kahve halkası olayı)."""
    iç = yumuşak_basamak(0.12, -0.18, f)
    d = iç * koyu
    d += halka * np.exp(-np.clip(-f, 0, None) / genişlik) * iç * 0.55          # içe doğru sönen koyuluk
    d += halka * np.exp(-(((f + 0.22) / 0.20) ** 2)) * 0.75                    # ince, keskin dış çizgi
    return d.astype(F)


def kahve(kâğıt, doku, yüzey, rng, güç=1.0, yer=None, tür=None):
    """Bardak halkası, dökülen leke ve sıçrayan damlalar. güç 1: olağan, 2: ağır."""
    H, W = kâğıt.biçim
    if yer is None:
        yer = (rng.uniform(0.15, 0.85) * kâğıt.en, rng.uniform(0.15, 0.85) * kâğıt.boy)
    tür = tür or ("halka", "leke", "ikisi")[int(rng.integers(0, 3))]
    derin = np.zeros((H, W), F)
    x, y = ızgara_mm((H, W))
    if tür in ("halka", "ikisi"):
        R = rng.uniform(33, 40)
        cx, cy = yer
        X, Y = x - cx, y - cy
        ρ, θ = np.hypot(X, Y), np.arctan2(Y, X)
        ρ = ρ + 0.35 * bulut(rng, H, W, 90, 3)
        # halka boyunca değişen kalınlık ve yer yer kopukluk
        kal = 1.35 + 0.0 * θ
        yoğ = 0.62 + 0.0 * θ
        for k in range(1, 7):
            kal = kal + 0.55 / k ** 0.7 * rng.normal() * np.cos(k * θ + rng.uniform(0, 6.28))
            yoğ = yoğ + 0.33 / k ** 0.5 * rng.normal() * np.cos(k * θ + rng.uniform(0, 6.28))
        kal = np.clip(kal, 0.35, 4.0)
        yoğ = np.clip(yoğ, 0.0, 1.35)
        f = np.abs(ρ - R) - kal
        d = yumuşak_basamak(0.15, -0.2, f) * 0.55 + 0.95 * np.exp(-((f + 0.2) / 0.22) ** 2)
        d *= yoğ * (1 + 0.18 * bulut(rng, H, W, 25, 3))
        # halkanın içinde kalan belli belirsiz film
        d += 0.05 * yumuşak_basamak(0.0, -6.0, ρ - R)
        derin += np.clip(d, 0, None).astype(F) * 0.95
    if tür in ("leke", "ikisi"):
        r = rng.uniform(15, 27) * (0.8 + 0.35 * güç)
        if tür == "ikisi":
            a = rng.uniform(0, 6.28)
            m = (yer[0] + np.cos(a) * 42, yer[1] + np.sin(a) * 42)
        else:
            m = yer
        f = _leke_alanı(rng, (H, W), m[0], m[1], r)
        d = _kahve_derinliği(rng, f, 0.42 * (1 + 0.25 * bulut(rng, H, W, 160, 3)), 1.15, 3.2)
        # ikinci dalga: içeride eski bir kuruma çizgisi
        f2 = f + rng.uniform(4, 7) + 1.2 * bulut(rng, H, W, 120, 2)
        d += 0.22 * np.exp(-(f2 / 0.5) ** 2) + 0.12 * yumuşak_basamak(0.4, -0.4, f2)
        derin += d
    # sıçrayan damlalar
    for _ in range(int(rng.integers(3, 11))):
        a, u = rng.uniform(0, 6.28), rng.gamma(3, 16)
        cx, cy = yer[0] + np.cos(a) * u, yer[1] + np.sin(a) * u
        r = rng.gamma(2.2, 0.55) + 0.35
        i0, i1 = int((cy - r - 2) / ADIM), int((cy + r + 2) / ADIM)
        j0, j1 = int((cx - r - 2) / ADIM), int((cx + r + 2) / ADIM)
        i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, H), min(j1, W)
        if i1 - i0 < 4 or j1 - j0 < 4:
            continue
        X, Y = x[:, j0:j1] - cx, y[i0:i1] - cy
        f = np.hypot(X, Y) - r * (1 + 0.06 * np.cos(3 * np.arctan2(Y, X) + a))
        f = (f + 0.05 * rng.standard_normal(f.shape)).astype(F)
        derin[i0:i1, j0:j1] += _kahve_derinliği(rng, f, 0.45, 0.9, max(0.5, r / 3)) * rng.uniform(0.5, 1.1)
    derin *= F(güç)
    derin *= 1 + 0.05 * ince_gürültü(rng, H, W, 1.0)
    kâğıt.renk *= np.exp(-derin[..., None] * KAHVE)
    ıslak = np.clip(cv2.GaussianBlur(derin, (0, 0), 25) / 0.5, 0, 1)
    kâğıt.ıslaklık = ıslak if kâğıt.ıslaklık is None else np.maximum(kâğıt.ıslaklık, ıslak)
    if doku is not None and doku.ayar.tür == "puskurtme":
        _mürekkep_dağıt(doku, cv2.GaussianBlur(derin, (0, 0), 3), güç)
    kâğıt.notlar.append(dict(hasar="kahve", tür=tür, yer_mm=[round(float(v), 1) for v in yer], güç=round(float(güç), 2)))


def _mürekkep_dağıt(doku, derin, güç):
    """Su bazlı mürekkep ıslanınca akar: lekenin altındaki damlalar bulanıklaşıp yayılır."""
    M = np.array([[doku.adım / ADIM, 0, (doku.x0 + 0.5 * doku.adım) / ADIM - 0.5],
                  [0, doku.adım / ADIM, (doku.y0 + 0.5 * doku.adım) / ADIM - 0.5]])
    I = doku.geçirme
    m = cv2.warpAffine(np.clip(derin * 1.2, 0, 1), M, (I.shape[1], I.shape[0]),
                       flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    m8 = (m * 255 * 0.8).astype(np.uint8)
    del m
    bul = cv2.GaussianBlur(I, (0, 0), 0.07 * güç / doku.adım)
    a = cv2.multiply(bul, m8, scale=1 / 255.0)
    b = cv2.multiply(I, 255 - m8, scale=1 / 255.0)
    doku.geçirme = cv2.add(a, b)


# ---------------------------------------------------------------- kalem

MÜREKKEPLER = {
    "mavi": (0.075, 0.115, 0.46),
    "siyah": (0.060, 0.060, 0.070),
    "kirmizi": (0.62, 0.07, 0.08),
    "kursun": (0.24, 0.24, 0.25),
}


def _eğri(noktalar, adım=0.4):
    """Noktalardan geçen Catmull-Rom eğrisi, yaklaşık eşit aralıklı."""
    p = np.asarray(noktalar, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    çıkan = []
    for i in range(1, len(p) - 2):
        n = max(2, int(np.hypot(*(p[i + 1] - p[i])) / adım))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        çıkan.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(çıkan + [p[-2][None]])


def çiz(katman, eğri, genişlik, değer=1.0, basınç=None):
    """Eğriyi değişken kalınlıkta fırça gibi çizer (katman: 0..1, en büyük değer kalır)."""
    q = np.rint(eğri / ADIM * 16).astype(np.int32)
    if basınç is None:
        cv2.polylines(katman, [q], False, float(değer), max(1, int(round(genişlik / ADIM))), cv2.LINE_AA, 4)
        return
    for i in range(len(q) - 1):
        k = max(1, int(round(genişlik * basınç[i] / ADIM)))
        cv2.line(katman, tuple(map(int, q[i])), tuple(map(int, q[i + 1])), float(değer), k, cv2.LINE_AA, 4)


def _karalama_yolu(rng, cx, cy, boyut):
    """Aynı yerde gidip gelen, biraz da ilerleyen kalem: gerçek karalamaların çoğu böyledir."""
    n = int(rng.integers(26, 60))
    a = rng.uniform(0, np.pi)
    p = []
    for i in range(n):
        s = 1 if i % 2 else -1
        u = (i / n - 0.5) * boyut * 1.3 + rng.normal(0, boyut * 0.03)
        v = s * boyut * (0.45 + rng.normal(0, 0.08)) * np.sin(np.pi * (i + 1.5) / (n + 2)) ** 0.5
        p.append((cx + u * np.cos(a) - v * np.sin(a), cy + u * np.sin(a) + v * np.cos(a)))
    return _eğri(p)


def _el_yazısı(rng, x, y, uzunluk, boy):
    """Okunmayan ama el yazısı gibi duran bitişik bir satır."""
    p, X = [], x
    while X < x + uzunluk:
        h = boy * (rng.uniform(0.35, 0.6) if rng.random() < 0.72 else rng.uniform(0.9, 1.3))
        w = boy * rng.uniform(0.22, 0.42)
        p += [(X, y), (X + w * 0.45, y - h), (X + w * 0.75, y - h * 0.5), (X + w * 0.6, y + boy * (0.5 if rng.random() < 0.12 else 0.02))]
        X += w * 1.05
        if rng.random() < 0.13:
            X += boy * 0.55
    return _eğri(p, 0.25) + rng.normal(0, 0.02, 2)


def kalem(kâğıt, doku, yüzey, rng, güç=1.0, renk=None):
    """Tükenmez kalemle karalama, üstünü çizme ve kenar notu; ağırda keçeli kalem de var."""
    H, W = kâğıt.biçim
    renk = renk or ("mavi", "mavi", "siyah", "kirmizi", "kursun")[int(rng.integers(0, 5))]
    T = np.array(MÜREKKEPLER[renk], F)
    katman = np.zeros((H, W), F)
    for _ in range(int(rng.integers(1, 3) * max(1, round(güç)))):
        cx, cy = rng.uniform(0.15, 0.85) * kâğıt.en, rng.uniform(0.15, 0.85) * kâğıt.boy
        e = _karalama_yolu(rng, cx, cy, rng.uniform(14, 34))
        çiz(katman, e, 0.5, 1.0, basınç=np.clip(1 + 0.25 * np.cumsum(rng.normal(0, 0.06, len(e))), 0.6, 1.4))
    for _ in range(int(rng.integers(1, 4))):
        a, b = rng.uniform(0.05, 0.5) * kâğıt.en, rng.uniform(0.5, 0.95) * kâğıt.en
        y0 = rng.uniform(0.08, 0.92) * kâğıt.boy
        orta = [(a, y0), ((a + b) / 2, y0 + rng.normal(0, 4)), (b, y0 + rng.normal(0, 7))]
        çiz(katman, _eğri(orta), 0.5)
    çiz(katman, _el_yazısı(rng, rng.uniform(0.1, 0.4) * kâğıt.en, rng.choice([8.5, kâğıt.boy - 9]), rng.uniform(40, 80), 6.0), 0.45)
    # bilyenin bıraktığı boşluklar ve basınç dalgası
    iz = np.clip(0.93 + 0.10 * ince_gürültü(rng, H, W, 1.1) + 0.05 * bulut(rng, H, W, 40, 2), 0, 1.0)
    k = np.clip(katman * iz, 0, 1)[..., None]
    kâğıt.renk *= 1 - k * (1 - T)
    if güç >= 1.5:                                   # keçeli kalem: kalın, örtücü
        ket = np.zeros((H, W), F)
        for _ in range(int(rng.integers(1, 3))):
            cx, cy = rng.uniform(0.2, 0.8) * kâğıt.en, rng.uniform(0.2, 0.8) * kâğıt.boy
            u, a = rng.uniform(25, 60), rng.normal(0, 0.35)
            d = np.array([np.cos(a), np.sin(a)]) * u
            çiz(ket, _eğri([(cx - d[0], cy - d[1]), (cx, cy + rng.normal(0, 2)), (cx + d[0], cy + d[1])]), rng.uniform(2.2, 4.0))
        kenar = cv2.GaussianBlur(ket, (0, 0), 2)
        k = np.clip(kenar * 1.25 - 0.1, 0, 1)[..., None] * 0.94
        kâğıt.renk *= 1 - k * (1 - np.array([0.045, 0.045, 0.055], F))
    kâğıt.notlar.append(dict(hasar="kalem", renk=renk, güç=round(float(güç), 2)))


FOSFORLAR = {
    # mavi ışığı soğurur, soğurduğunun bir bölümünü kendi renginde geri verir (1'i aşabilir)
    "sari": (1.02, 1.05, 0.16),
    "pembe": (1.08, 0.36, 0.60),
    "yesil": (0.42, 1.07, 0.38),
    "turuncu": (1.10, 0.58, 0.14),
}


def fosfor(kâğıt, doku, yüzey, rng, güç=1.0, renk=None):
    """Fosforlu kalem şeritleri."""
    H, W = kâğıt.biçim
    renk = renk or list(FOSFORLAR)[int(rng.integers(0, 4))]
    T = np.log(np.array(FOSFORLAR[renk], F))
    yoğ = np.zeros((H, W), F)
    y0 = rng.uniform(0.12, 0.75) * kâğıt.boy
    for i in range(int(rng.integers(2, 5) + round(2 * (güç - 1)))):
        gen = rng.uniform(4.2, 5.0)
        yy = y0 + i * rng.uniform(5.2, 9.0)
        a, b = sorted(rng.uniform(0.06, 0.94, 2) * kâğıt.en)
        if b - a < 35:
            b = a + 45
        orta = [(a, yy), ((2 * a + b) / 3, yy + rng.normal(0, 0.5)), ((a + 2 * b) / 3, yy + rng.normal(0, 0.6)), (b, yy + rng.normal(0, 1.0))]
        s = np.zeros((H, W), np.uint8)
        q = np.rint(_eğri(orta) / ADIM * 16).astype(np.int32)
        cv2.polylines(s, [q], False, 255, int(gen / ADIM), cv2.LINE_AA, 4)
        s = s.astype(F) / 255
        yum = cv2.GaussianBlur(s, (0, 0), 4)
        yoğ += np.clip(s * (0.86 + 0.32 * (1 - yum) * 2), 0, 1.3)      # kenarı biraz daha koyu
    iz = 0.95 + 0.05 * bulut(rng, H, W, 260, 3, ölçek_y=7)
    yoğ = np.clip(yoğ * iz, 0, 2.2)[..., None]
    kâğıt.renk *= np.exp(yoğ * T)
    kâğıt.notlar.append(dict(hasar="fosfor", renk=renk, güç=round(float(güç), 2)))


# ---------------------------------------------------------------- kat izi

def kat(kâğıt, doku, yüzey, rng, güç=1.0, katlar=None):
    """Kâğıt katlanıp açılmış: kat boyunca hafif açı, çatlayıp dökülen toner."""
    if katlar is None:
        seç = rng.random()
        yatay = (kâğıt.en / 2, kâğıt.boy / 2 + rng.normal(0, 2), rng.normal(0, 0.8))
        dikey = (kâğıt.en / 2 + rng.normal(0, 2), kâğıt.boy / 2, 90 + rng.normal(0, 0.8))
        üçte = [(kâğıt.en / 2, kâğıt.boy * k + rng.normal(0, 1.5), rng.normal(0, 0.6)) for k in (1 / 3, 2 / 3)]
        katlar = [yatay] if seç < 0.35 else ([yatay, dikey] if seç < 0.75 else üçte)
    for x, y, a in katlar:
        açı = rng.uniform(5, 13) * güç * rng.choice([-1, 1])
        yüzey.katlar.append((x, y, a, açı))
        # kat çizgisi: kâğıt lifi kırılır, hafif koyu/kirli bir iz kalır
        X, Y = ızgara_mm(kâğıt.biçim)
        n = np.array([-np.sin(np.deg2rad(a)), np.cos(np.deg2rad(a))])
        t = (X - x) * n[1] - (Y - y) * n[0]
        d = (X - x) * n[0] + (Y - y) * n[1] + 0.05 * np.sin(t / 7.0) + 0.02 * np.sin(t / 1.7)
        kâğıt.renk *= (1 - 0.10 * np.exp(-(d / 0.16) ** 2) - 0.03 * np.exp(-np.abs(d) / 1.2)).astype(F)[..., None]
        if doku is not None and doku.ayar.tür == "lazer":
            _toner_çatlat(doku, rng, x, y, a, 0.16 * (0.7 + 0.5 * güç))
        kâğıt.notlar.append(dict(hasar="kat", yer_mm=[round(float(x), 1), round(float(y), 1)], yön=round(float(a), 1), açı=round(float(açı), 1)))


def _toner_çatlat(doku, rng, x, y, a, yarı):
    """Kat çizgisi boyunca toner pul pul dökülür (yalnızca çizginin yakınındaki pikseller işlenir)."""
    I, h = doku.geçirme, doku.adım
    H, W = I.shape
    r = np.deg2rad(a)
    yatay = abs(np.cos(r)) > abs(np.sin(r))
    bant = int(np.ceil(3.2 * yarı / h / max(abs(np.cos(r)), abs(np.sin(r)))))
    n = W if yatay else H
    s = np.arange(n)
    if yatay:
        orta = (y + ((doku.x0 + (s + 0.5) * h) - x) * np.tan(r) - doku.y0) / h
    else:
        orta = (x + ((doku.y0 + (s + 0.5) * h) - y) / np.tan(r) - doku.x0) / h
    e = np.arange(-bant, bant + 1)
    q = np.rint(orta)[:, None].astype(int) + e
    d = (q + 0.5 - orta[:, None]) * h * max(abs(np.cos(r)), abs(np.sin(r)))
    gen = yarı * np.clip(1 + 0.7 * bulut(rng, 1, n, 1.6 / h, 4, 0.7)[0], 0.0, 3)[:, None]
    p = np.exp(-(d / np.maximum(gen, 1e-3)) ** 2) + 0.28 * ince_gürültü(rng, n, len(e), 1.3)
    p = yumuşak_basamak(0.35, 0.75, p) * (np.abs(d) < 3 * yarı)
    geçerli = (q >= 0) & (q < (H if yatay else W))
    i = q[geçerli], np.broadcast_to(s[:, None], q.shape)[geçerli]
    if not yatay:
        i = i[1], i[0]
    v = I[i].astype(F)
    I[i] = np.clip(v + (238 - v) * p[geçerli], 0, 255).astype(np.uint8)


# ---------------------------------------------------------------- yırtık

def yırtık(kâğıt, doku, yüzey, rng, güç=1.0, köşe=None, parça="kose"):
    """Köşesi ya da bir çeyreği yırtılıp gitmiş kâğıt. parça: kose | ceyrek"""
    H, W = kâğıt.biçim
    x, y = ızgara_mm((H, W))
    köşe = int(rng.integers(0, 4)) if köşe is None else köşe      # 0 sol üst, 1 sağ üst, 2 sağ alt, 3 sol alt
    sağ, alt = köşe in (1, 2), köşe in (2, 3)
    X = kâğıt.en - x if sağ else x                                # köşeye göre içeri uzaklıklar
    Y = kâğıt.boy - y if alt else y
    iri = bulut(rng, H, W, 320, 3, 0.45)
    ince = bulut(rng, H, W, 16, 4, 0.75)
    if parça == "ceyrek":
        ax, ay = kâğıt.en / 2 + rng.normal(0, 1.5), kâğıt.boy / 2 + rng.normal(0, 1.5)
        # iki kenar: yumuşak köşeli bir L
        p, q = X - ax, Y - ay
        k = 7.0
        s = np.maximum(p, q) + np.maximum(k - np.abs(p - q), 0) ** 2 / (4 * k)
        s = s + 2.0 * iri + 0.22 * ince
    else:
        a, b = rng.uniform(32, 60) * (0.6 + 0.5 * güç), rng.uniform(32, 60) * (0.6 + 0.5 * güç)
        s = (X / a + Y / b - 1) * a * b / np.hypot(a, b) + 2.6 * iri + 0.22 * ince
    s = s.astype(F)
    kâğıt.maske = s if kâğıt.maske is None else np.minimum(kâğıt.maske, s)
    # yırtık boyunca yüz soyulur, kâğıdın içi görünür: beyaz, pürüzlü şerit
    şerit = np.clip(0.55 + 0.75 * bulut(rng, H, W, 90, 3, 0.6), 0.05, 2.8)
    öz = yumuşak_basamak(0.12, -0.12, s - şerit + 0.10 * ince).astype(F)
    açık = np.array([0.90, 0.895, 0.885], F) * (0.94 + 0.05 * ince_gürültü(rng, H, W, 0.8))[..., None]
    kâğıt.renk[:] = kâğıt.renk * (1 - öz[..., None]) + açık * öz[..., None]
    if doku is not None:
        _yüzü_soy(doku, öz)
    kâğıt.notlar.append(dict(hasar="yirtik", parça=parça, köşe=int(köşe)))


def _yüzü_soy(doku, öz):
    """Soyulan yerde mürekkep de gider. Yalnızca etkilenen satır dilimleri işlenir."""
    I = doku.geçirme
    var = np.nonzero((öz > 0.01).any(1))[0]
    if len(var) == 0:
        return
    dilim = 1024
    for a in range(0, I.shape[0], dilim):
        b = min(I.shape[0], a + dilim)
        y0, y1 = (doku.y0 + a * doku.adım) / ADIM, (doku.y0 + b * doku.adım) / ADIM
        if y1 < var[0] - 2 or y0 > var[-1] + 2:
            continue
        M = np.array([[doku.adım / ADIM, 0, (doku.x0 + 0.5 * doku.adım) / ADIM - 0.5],
                      [0, doku.adım / ADIM, (doku.y0 + (a + 0.5) * doku.adım) / ADIM - 0.5]])
        m = cv2.warpAffine(öz, M, (I.shape[1], b - a), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
        v = I[a:b].astype(F)
        I[a:b] = (v + (255 - v) * m + 0.5).astype(np.uint8)


# ---------------------------------------------------------------- toz

def toz(kâğıt, doku, yüzey, rng, güç=1.0):
    """Kırıntılar, tüyler, kir."""
    H, W = kâğıt.biçim
    katman = np.zeros((H, W), F)
    for _ in range(int(60 * güç)):
        x, y, r = rng.uniform(0, W), rng.uniform(0, H), rng.gamma(1.5, 0.9) + 0.4
        cv2.circle(katman, (int(x * 16), int(y * 16)), int(r * 16), float(rng.uniform(0.25, 0.85)), -1, cv2.LINE_AA, 4)
    for _ in range(int(rng.integers(2, 6) * güç)):
        a, p = rng.uniform(0, 6.28), [np.array([rng.uniform(0, kâğıt.en), rng.uniform(0, kâğıt.boy)])]
        for _ in range(int(rng.integers(5, 12))):
            a += rng.normal(0, 0.45)
            p.append(p[-1] + 2.0 * np.array([np.cos(a), np.sin(a)]))
        çiz(katman, _eğri(p), 0.1, 0.55)
    kâğıt.renk *= (1 - katman * 0.8)[..., None] * np.array([1.0, 0.98, 0.95], F) ** katman[..., None]
    kâğıt.notlar.append(dict(hasar="toz", güç=round(float(güç), 2)))


def buruşuk(kâğıt, doku, yüzey, rng, güç=1.0):
    """Buruşturulup açılmış kâğıt: biçimi yüzey.py'de kurulur; toner kırışlarda hafif dökülür."""
    yüzey.buruşma = max(yüzey.buruşma, 0.55 * güç)
    kâğıt.notlar.append(dict(hasar="burusuk", güç=round(float(güç), 2)))


HASARLAR = {
    "kahve": kahve,
    "kalem": kalem,
    "fosfor": fosfor,
    "kat": kat,
    "yirtik": yırtık,
    "ceyrek": lambda *a, **k: yırtık(*a, parça="ceyrek", **k),
    "toz": toz,
    "burusuk": buruşuk,
    # "parmak" sahnede yapılır: kâğıdın değil, kameranın gördüğü bir engeldir
}
