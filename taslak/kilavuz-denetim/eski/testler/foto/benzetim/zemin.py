"""Masa ve örtü dokuları: ahşap, keten, beton, mermer, düz yüzeyler, ekose ve puanlı örtü.

Hepsi formülle üretilir; fotoğraf ya da hazır doku kullanılmaz. Renkler doğrusal yansıtmadır.
"""

from dataclasses import dataclass

import cv2
import numpy as np

from .araclar import F, bulut, ince_gürültü, onaltılık, üreteç, yumuşak_basamak


@dataclass
class Zemin:
    renk: np.ndarray              # (H, W, 3) doğrusal yansıtma
    adım: float                   # mm / piksel
    parlak: float = 0.04          # F0
    pürüzlülük: float = 0.45      # GGX α
    kabartma: np.ndarray = None   # mm; ince yükseklik (gölgeleme için)
    ad: str = ""

    def uv(self, x, y):
        """Dünya XY (mm) -> doku pikseli."""
        H, W = self.renk.shape[:2]
        return np.asarray(x, F) / self.adım + W / 2 - 0.5, -np.asarray(y, F) / self.adım + H / 2 - 0.5


AĞAÇLAR = {
    # açık ve koyu renk, halka aralığı (mm), gözenek, halka karşıtlığı, lif karşıtlığı
    "mese": dict(açık="#c79f6e", koyu="#8a5f36", halka=3.4, gözenek=0.75, kar=0.42, lif=0.26),
    "ceviz": dict(açık="#7d5638", koyu="#3e2718", halka=4.6, gözenek=0.55, kar=0.50, lif=0.30),
    "cam": dict(açık="#dcb27a", koyu="#a8693a", halka=4.0, gözenek=0.0, kar=0.75, lif=0.16),
    "tik": dict(açık="#a9713f", koyu="#5f3a1f", halka=5.0, gözenek=0.45, kar=0.45, lif=0.34),
}


def iz_k(rng, h, w, adım):
    return bulut(rng, h, w, 8 / adım, 2)


def ahşap(rng, en, boy, adım, ağaç="mese", tahta=None, derz=0.45, budak_olasılığı=0.15):
    """Tomruktan biçilmiş tahtalar. Damar yönü x'tir.

    Tahta yüzeyi, eğri büğrü koni katmanlarından oluşan bir tomruğun kesitidir; "katedral" damarı
    kendiliğinden, yüzeyin öze yaklaştığı yerlerde çıkar.
    """
    a = AĞAÇLAR[ağaç]
    H, W = int(round(boy / adım)), int(round(en / adım))
    açık, koyu = onaltılık(a["açık"]), onaltılık(a["koyu"])
    renk = np.empty((H, W, 3), F)
    kabart = np.zeros((H, W), F)
    x = ((np.arange(W) + 0.5) * adım)[None].astype(F)
    y0 = -rng.uniform(0, 60)
    tahta = tahta or rng.uniform(95, 140)
    while y0 < boy:
        gen = tahta * rng.uniform(0.94, 1.06)
        i0, i1 = max(0, int(round(y0 / adım))), min(H, int(round((y0 + gen) / adım)))
        if i1 - i0 < 2:
            y0 += gen
            continue
        h = i1 - i0
        y = ((np.arange(i0, i1) + 0.5) * adım - y0)[:, None].astype(F)
        # tomruk kesiti: öz (yc, derin) noktasında, halkalar koninin içinde kayar
        yc = gen * rng.uniform(-0.35, 1.35)
        derin = rng.uniform(4, 26)
        koni = rng.uniform(0.018, 0.05) * rng.choice([-1, 1])
        eğri = 7.0 * bulut(rng, h, W, 420 / adım, 3, 0.45, ölçek_y=120 / adım)
        eğri += 0.55 * bulut(rng, h, W, 90 / adım, 2, 0.5, ölçek_y=5 / adım)
        ρ = np.sqrt((y - yc + 0.6 * eğri) ** 2 + (derin + 0.35 * eğri) ** 2) + koni * (x - en / 2) + 0.5 * eğri
        budak = 0.0
        if rng.random() < budak_olasılığı:
            bx, by, br = rng.uniform(0, en), gen * rng.uniform(0.2, 0.8), rng.uniform(2.5, 6)
            u = np.hypot((x - bx) / 1.7, y - by) * (1 + 0.05 * iz_k(rng, h, W, adım))
            ρ = ρ + 24 * np.exp(-(u / (br * 1.8)) ** 1.25)
            budak = 0.75 * yumuşak_basamak(1.15, 0.55, u / br) + 0.30 * np.exp(-((u / br - 1.1) / 0.22) ** 2)
        sıklık = 1 + 0.35 * np.sin(ρ / 17.0 + rng.uniform(0, 6)) + 0.15 * np.sin(ρ / 5.3)
        faz = (ρ / a["halka"] + 0.7 * sıklık) % 1.0
        yum = 0.10
        halka = np.clip(faz, 0, 1) ** (2.4 if ağaç == "cam" else 1.6) * yumuşak_basamak(1.0, 1 - yum, faz)
        iz = bulut(rng, h, W, 170 / adım, 3, 0.7, ölçek_y=0.9 / adım)
        iz2 = bulut(rng, h, W, 45 / adım, 2, 0.7, ölçek_y=0.35 / adım)
        ton = a["kar"] * halka + a["lif"] * (0.5 + 0.30 * iz + 0.22 * iz2)
        ton += 0.10 * bulut(rng, h, W, 260 / adım, 2, 0.5, ölçek_y=45 / adım)
        gözenek = 0.0
        if a["gözenek"] > 0:
            g = bulut(rng, h, W, 7.0 / adım, 2, 0.6, ölçek_y=0.30 / adım)
            gözenek = yumuşak_basamak(1.05, 2.0, g + 0.9 * yumuşak_basamak(0.45, 0.0, faz) - 0.35)
            ton = ton + 0.55 * a["gözenek"] * gözenek
        ton = np.clip(ton + budak + rng.normal(0, 0.05), 0, 1.35)[..., None]
        k = açık * (1 - ton) + koyu * ton
        k = np.maximum(k, koyu * 0.35)
        k *= np.array([1 + rng.normal(0, 0.03), 1.0, 1 + rng.normal(0, 0.05)], F) * F(1 + rng.normal(0, 0.07))
        # derz: tahtalar arasında karanlık aralık ve pah
        kenar = np.minimum(y, gen - y)
        if derz > 0:
            k *= (1 - 0.93 * yumuşak_basamak(derz * 0.75, derz * 0.35, kenar))[..., None]
            k *= (1 - 0.18 * np.exp(-kenar / 0.9))[..., None]
        renk[i0:i1] = k
        kb = -0.035 * gözenek + 0.006 * iz2 - 0.010 * halka
        if derz > 0:
            kb = kb - 0.35 * np.exp(-(kenar / 0.8) ** 2)
        kabart[i0:i1] = kb
        y0 += gen
    return Zemin(renk, adım, 0.04, 0.32, kabart, "ahsap")


def keten(rng, en, boy, adım, renk="#b9a78b", ilmek=0.62):
    """Bezayağı dokuma: atkı ve çözgü iplikleri, düğümlü ve düzensiz."""
    H, W = int(round(boy / adım)), int(round(en / adım))
    x, y = np.meshgrid((np.arange(W, dtype=F) + 0.5) * adım, (np.arange(H, dtype=F) + 0.5) * adım)
    # ipliklerin yer kayması ve kumaşın yumuşak dalgası
    x = x + 0.5 * bulut(rng, H, W, 90 / adım, 2) + 0.05 * bulut(rng, H, W, 3 / adım, 1, ölçek_y=20 / adım)
    y = y + 0.5 * bulut(rng, H, W, 90 / adım, 2) + 0.05 * bulut(rng, H, W, 20 / adım, 1, ölçek_y=3 / adım)
    p = ilmek
    n = int(max(en, boy) / p) + 40
    kal = np.clip(rng.gamma(30, 1 / 30, (2, n)), 0.7, 1.5).astype(F)
    ton = (1 + 0.075 * rng.standard_normal((2, n))).astype(F)
    i, j = np.floor(x / p).astype(np.int32), np.floor(y / p).astype(np.int32)
    a, b = x / p - i - 0.5, y / p - j - 0.5
    i, j = np.clip(i + 10, 0, n - 1), np.clip(j + 10, 0, n - 1)
    # iplik boyunca kalınlık oynar (boğumlar)
    boğ1 = 1 + 0.10 * bulut(rng, H, W, 1.2 / adım, 2, ölçek_y=14 / adım)
    boğ2 = 1 + 0.10 * bulut(rng, H, W, 14 / adım, 2, ölçek_y=1.2 / adım)
    w1, w2 = 0.47 * kal[0][i] * boğ1, 0.47 * kal[1][j] * boğ2
    üstte = ((i + j) & 1).astype(F) * 2 - 1
    z1 = np.sqrt(np.clip(1 - (a / w1) ** 2, 0, 1)) * 0.55 + 0.42 * üstte * np.cos(np.pi * b) - 1.2 * (np.abs(a) > w1)
    z2 = np.sqrt(np.clip(1 - (b / w2) ** 2, 0, 1)) * 0.55 - 0.42 * üstte * np.cos(np.pi * a) - 1.2 * (np.abs(b) > w2)
    z = np.maximum(np.maximum(z1, z2), -0.35)
    t = np.where(z1 > z2, ton[0][i], ton[1][j])
    boy_lif = np.where(z1 > z2, bulut(rng, H, W, 0.16 / adım + 1, 1, ölçek_y=2.6 / adım), bulut(rng, H, W, 2.6 / adım, 1, ölçek_y=0.16 / adım + 1))
    g = (0.40 + 0.62 * yumuşak_basamak(-0.5, 0.95, z)) * t * (1 + 0.055 * boy_lif)
    g *= 1 + 0.05 * bulut(rng, H, W, 60 / adım, 3)
    k = onaltılık(renk)[None, None] * g[..., None]
    k *= np.stack([1 + 0.02 * (t - 1) * 5, np.ones_like(t), 1 - 0.03 * (t - 1) * 5], -1)
    return Zemin(k.astype(F), adım, 0.02, 0.9, (z * 0.10).astype(F), "keten")


def beton(rng, en, boy, adım, renk="#8f8c87"):
    H, W = int(round(boy / adım)), int(round(en / adım))
    g = 1 + 0.07 * bulut(rng, H, W, 120 / adım, 5, 0.6) + 0.045 * ince_gürültü(rng, H, W, 0.6 / adım)
    çukur = yumuşak_basamak(2.3, 2.9, bulut(rng, H, W, 3.0 / adım, 2, 0.7))
    k = onaltılık(renk)[None, None] * (g * (1 - 0.5 * çukur))[..., None]
    return Zemin(k.astype(F), adım, 0.03, 0.7, -0.3 * çukur, "beton")


def mermer(rng, en, boy, adım):
    """Açık renk mermer: bulutsu gri geçişler, kırıklar boyunca toplanan ince damarlar."""
    H, W = int(round(boy / adım)), int(round(en / adım))
    x, y = np.meshgrid(np.arange(W, dtype=F) * adım, np.arange(H, dtype=F) * adım)
    a0 = rng.uniform(0.5, 1.0)
    damar = np.zeros((H, W), F)
    for i in range(7):
        # her damar, eğri büğrü bir çizgiye uzaklıktan kurulur; kalınlığı ve koyuluğu yol boyunca değişir
        a = a0 + rng.normal(0, 0.22)
        n, t = (np.cos(a), np.sin(a)), (-np.sin(a), np.cos(a))
        d = (x - en * rng.uniform(0, 1)) * n[0] + (y - boy * rng.uniform(0, 1)) * n[1]
        d = d + 16 * bulut(rng, H, W, 170 / adım, 5, 0.52)
        s = x * t[0] + y * t[1]
        w = np.exp(0.8 * bulut(rng, H, W, 60 / adım, 3)) * rng.uniform(0.25, 1.1)
        g = np.clip(0.45 + 0.5 * np.sin(s / rng.uniform(30, 70) + rng.uniform(0, 6)) + 0.35 * bulut(rng, H, W, 35 / adım, 3), 0, 1)
        damar = np.maximum(damar, (0.55 * np.exp(-np.abs(d) / w) + 0.20 * np.exp(-np.abs(d) / (w * 14))) * g * (1.0 if i < 3 else 0.55))
    bulutsu = np.clip(0.35 + 0.35 * bulut(rng, H, W, 240 / adım, 4, 0.55), 0, 1)
    k = onaltılık("#e9e7e3")[None, None] * (1 - 0.16 * bulutsu[..., None] * np.array([1.0, 0.97, 0.92], F))
    k = k * (1 - damar[..., None] * (1 - onaltılık("#83868c")))
    k *= (1 + 0.006 * ince_gürültü(rng, H, W, 0.7))[..., None]
    return Zemin(k.astype(F), adım, 0.045, 0.14, None, "mermer")


def düz(rng, en, boy, adım, renk="#e9e7e2", ad="duz"):
    H, W = int(round(boy / adım)), int(round(en / adım))
    g = 1 + 0.012 * bulut(rng, H, W, 90 / adım, 3) + 0.012 * ince_gürültü(rng, H, W, 0.8)
    return Zemin((onaltılık(renk)[None, None] * g[..., None]).astype(F), adım, 0.04, 0.35, None, ad)


def ekose(rng, en, boy, adım, renk="#a3322b"):
    """Kareli masa örtüsü: göz arayan bir okuyucu için kalabalık bir zemin."""
    z = keten(rng, en, boy, adım, "#efece4", 0.5)
    H, W = z.renk.shape[:2]
    x, y = (np.arange(W) * adım)[None], (np.arange(H) * adım)[:, None]
    b = 22.0
    m = 0.5 * ((x // b) % 2 + (y // b) % 2).astype(F)
    z.renk *= (1 - m[..., None] * (1 - onaltılık(renk) / onaltılık("#efece4")))
    z.ad = "ekose"
    return z


def puanlı(rng, en, boy, adım, zemin="#f1eee6", benek="#1d2430"):
    """Halkalı puanlı örtü: iç içe daireler bir gözü kandırmaya çalışır."""
    z = keten(rng, en, boy, adım, zemin, 0.42)
    H, W = z.renk.shape[:2]
    m = np.zeros((H, W), np.uint8)
    a, r = 17.0, 3.1
    for j in range(int(boy / a) + 2):
        for i in range(int(en / a) + 2):
            c = (int(((i + 0.5 * (j % 2)) * a) / adım * 16), int(j * a * 0.87 / adım * 16))
            cv2.circle(m, c, int(r / adım * 16), 255, -1, cv2.LINE_AA, 4)
            if (i + j) % 3 == 0:
                cv2.circle(m, c, int(r * 0.71 / adım * 16), 0, -1, cv2.LINE_AA, 4)
                cv2.circle(m, c, int(r * 0.40 / adım * 16), 255, -1, cv2.LINE_AA, 4)
    k = (m.astype(F) / 255)[..., None]
    z.renk *= 1 - k * (1 - onaltılık(benek) / onaltılık(zemin))
    z.ad = "puanli"
    return z


ZEMİNLER = {
    "mese": lambda r, e, b, a: ahşap(r, e, b, a, "mese"),
    "ceviz": lambda r, e, b, a: ahşap(r, e, b, a, "ceviz"),
    "cam": lambda r, e, b, a: ahşap(r, e, b, a, "cam"),
    "tik": lambda r, e, b, a: ahşap(r, e, b, a, "tik"),
    "keten": keten,
    "koyu_keten": lambda r, e, b, a: keten(r, e, b, a, "#4b5158", 0.7),
    "beton": beton,
    "mermer": mermer,
    "beyaz": düz,
    "siyah": lambda r, e, b, a: düz(r, e, b, a, "#26272a", "siyah"),
    "ekose": ekose,
    "puanli": puanlı,
}


def zemin_yap(ad, tohum=0, en=600.0, boy=600.0, adım=0.25):
    """Adı verilen zemini kurar. Mermerin ince ayrıntısı olmadığı için yarı çözünürlükte üretilir."""
    rng = üreteç(tohum, "zemin", ad)
    if ad == "mermer":
        z = mermer(rng, en, boy, adım * 2.5)
        H, W = int(round(boy / adım)), int(round(en / adım))
        z.renk, z.adım = cv2.resize(z.renk, (W, H), interpolation=cv2.INTER_LINEAR), adım
    else:
        z = ZEMİNLER[ad](rng, en, boy, adım)
    z.ad = ad
    return z
