"""Ortak araçlar: tohumlu üreteçler, gürültü dokuları, renk dönüşümleri, ara değerleme.

Benzetimin her aşaması kendi üretecini `üreteç(tohum, "aşama adı")` ile alır. Böylece bir
aşamanın ayarını değiştirmek ötekilerin rastgeleliğini bozmaz: aynı tohumda kahve lekesi eklemek
kamerayı kıpırdatmaz.
"""

import unicodedata
import zlib

import cv2
import numpy as np

F = np.float32


def üreteç(tohum, *etiketler):
    """Tohumdan ve etiketlerden, birbirinden bağımsız bir rastgele sayı üreteci türetir."""
    anahtar = [int(tohum) & 0xFFFFFFFF]
    anahtar += [zlib.crc32(str(e).encode("utf-8")) for e in etiketler]
    return np.random.default_rng(anahtar)


def sadeleştir(ad):
    """'Kırışık' -> 'kirisik': komut satırındaki adları Türkçe harfsiz biçime indirger."""
    tablo = str.maketrans("çğıöşüâîûÇĞİÖŞÜ", "cgiosuaiuCGIOSU")
    ad = unicodedata.normalize("NFC", ad).translate(tablo).lower().strip()
    return ad.replace("̇", "").replace("-", "_").replace(" ", "_")


# ---------------------------------------------------------------- renk

def srgb_kodla(x):
    """Doğrusal ışık (0..1) -> sRGB (0..1)."""
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055).astype(F)


def srgb_çöz(x):
    """sRGB (0..1) -> doğrusal ışık (0..1)."""
    x = np.asarray(x, F)
    return np.where(x <= 0.04045, x / 12.92, np.power((x + 0.055) / 1.055, 2.4)).astype(F)


def onaltılık(kod):
    """'#rrggbb' -> doğrusal RGB üçlüsü."""
    kod = kod.lstrip("#")
    return srgb_çöz(np.array([int(kod[i:i + 2], 16) for i in (0, 2, 4)], F) / 255)


IŞIKLILIK = np.array([0.2126, 0.7152, 0.0722], F)


def ışıklılık(rgb):
    return rgb @ IŞIKLILIK


def karaisim_rengi(kelvin):
    """Karacisim ışığının doğrusal sRGB rengi (yeşil = 1). 1700-12000 K arası.

    CIE 1931 renk eşleme işlevlerinin parçalı Gauss yaklaşımıyla Planck eğrisinin toplanması.
    """
    λ = np.arange(380, 781, 5, dtype=np.float64)

    def g(μ, s1, s2):
        s = np.where(λ < μ, s1, s2)
        return np.exp(-0.5 * ((λ - μ) / s) ** 2)

    x = 1.056 * g(599.8, 37.9, 31.0) + 0.362 * g(442.0, 16.0, 26.7) - 0.065 * g(501.1, 20.4, 26.2)
    y = 0.821 * g(568.8, 46.9, 40.5) + 0.286 * g(530.9, 16.3, 31.1)
    z = 1.217 * g(437.0, 11.8, 36.0) + 0.681 * g(459.0, 26.0, 13.8)
    planck = λ ** -5 / (np.exp(1.4388e7 / (λ * kelvin)) - 1)
    XYZ = np.array([(planck * e).sum() for e in (x, y, z)])
    XYZ /= XYZ[1]
    M = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])
    rgb = np.maximum(M @ XYZ, 1e-3)
    return (rgb / rgb[1]).astype(F)


# ---------------------------------------------------------------- gürültü

def bulut(rng, boy, en, ölçek, oktav=3, sönüm=0.5, ölçek_y=None):
    """Yumuşak gürültü: ortalaması 0, ölçünü (standart sapması) 1.

    ölçek: en iri bulutun boyu (piksel); ölçek_y verilirse gürültü yönlü olur (lif, damar).
    """
    ölçek_y = ölçek if ölçek_y is None else ölçek_y
    toplam = np.zeros((boy, en), F)
    güç = 0.0
    for k in range(oktav):
        sx, sy = max(ölçek / 2 ** k, 1.0), max(ölçek_y / 2 ** k, 1.0)
        gw, gh = int(np.ceil(en / sx)) + 6, int(np.ceil(boy / sy)) + 6
        küçük = rng.standard_normal((gh, gw), dtype=F)
        küçük = cv2.GaussianBlur(küçük, (0, 0), 0.8, borderType=cv2.BORDER_REFLECT)
        kx, ky = rng.uniform(1.5, 2.5, 2)
        M = np.array([[1 / sx, 0, kx], [0, 1 / sy, ky]], np.float64)
        büyük = cv2.warpAffine(küçük, M, (en, boy), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP,
                               borderMode=cv2.BORDER_REFLECT)
        a = sönüm ** k
        toplam += a * büyük
        güç += a * a
        if sx <= 1 and sy <= 1:
            break
    toplam -= toplam.mean()
    toplam /= max(float(toplam.std()), 1e-6)
    return toplam


def sarmalı_bulanık(k, σ):
    """Kenarları birbirine değen (döşenebilir) Gauss bulanıklığı."""
    p = int(np.ceil(4 * σ)) + 1
    g = cv2.copyMakeBorder(k, p, p, p, p, cv2.BORDER_WRAP)
    return cv2.GaussianBlur(g, (0, 0), σ)[p:-p, p:-p].copy()


def ince_gürültü(rng, boy, en, sigma=0.0, karo=2048):
    """Beyaza yakın ince gürültü; bir karo üretilip döşenir (gözle yakalanmaz, çok hızlıdır)."""
    k = rng.standard_normal((min(karo, boy + 64), min(karo, en + 64)), dtype=F)
    if sigma > 0:
        k = sarmalı_bulanık(k, sigma)
        k /= k.std()
    ty, tx = -(-boy // k.shape[0]), -(-en // k.shape[1])
    if ty == 1 and tx == 1:
        return k[:boy, :en].copy()
    satırlar = []
    for _ in range(ty):
        parça = [np.roll(k, (int(rng.integers(karo)), int(rng.integers(karo))), (0, 1)) for _ in range(tx)]
        satırlar.append(np.hstack(parça))
    return np.vstack(satırlar)[:boy, :en].copy()


def yumuşak_basamak(a, b, x):
    """a'da 0, b'de 1 olan yumuşak geçiş (smoothstep)."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- ara değerleme

def örnekle(harita, x, y, kip=cv2.INTER_LINEAR, dış=cv2.BORDER_REPLICATE, değer=0):
    """Haritayı kesirli (x, y) piksel yerlerinde okur; x ve y aynı biçimde dizilerdir."""
    x = np.asarray(x, F)
    y = np.asarray(y, F)
    biçim = x.shape
    if x.ndim == 1:
        # remap tek satırda 32767 sütunla sınırlı; uzun dizileri kıvırıp ver
        n = x.size
        g = 1024
        h = -(-n // g)
        xx = np.zeros(h * g, F)
        yy = np.zeros(h * g, F)
        xx[:n], yy[:n] = x, y
        s = cv2.remap(harita, xx.reshape(h, g), yy.reshape(h, g), kip, borderMode=dış, borderValue=değer)
        return s.reshape((h * g,) + s.shape[2:])[:n]
    s = cv2.remap(harita, x, y, kip, borderMode=dış, borderValue=değer)
    return s.reshape(biçim + s.shape[2:])


def disk_çekirdek(yarıçap):
    """Kenarları yumuşatılmış, toplamı 1 olan daire çekirdeği (netsizlik)."""
    r = float(yarıçap)
    n = int(np.ceil(r + 0.5))
    a = 8
    e = (np.arange((2 * n + 1) * a) + 0.5) / a - (n + 0.5)
    X, Y = np.meshgrid(e, e)
    # gerçek merceklerde daire kenara doğru hafif parlaklaşır ya da söner; burada düz bırakıldı
    d = ((X * X + Y * Y) <= max(r, 1e-3) ** 2).astype(F)
    ç = d.reshape(2 * n + 1, a, 2 * n + 1, a).mean((1, 3))
    return (ç / ç.sum()).astype(F)


def ızgara_aç(h, s, pay, r0, r1, n):
    """Kaba ızgarada kurulmuş bir haritayı s kat sıklaştırır; [r0, r1) satır, [0, n) sütun.

    Kaba hücre c'nin ortası, ince ızgarada (c - pay + 0,5)·s noktasındadır. Ara değer doğrusaldır ve
    yer hesabı tamdır (warpAffine yeri 1/32 hücreye yuvarlar; koordinat haritası için bu kabadır).
    """
    ü, a = r0 // s + pay - 1, min(h.shape[0], (r1 - 1) // s + pay + 2)
    l, r = pay - 1, min(h.shape[1], (n - 1) // s + pay + 2)
    q = cv2.resize(h[ü:a, l:r], ((r - l) * s, (a - ü) * s), interpolation=cv2.INTER_LINEAR)
    k = r0 - (ü - pay) * s
    return q[k:k + r1 - r0, s:s + n]
