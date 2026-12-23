"""Algılayıcı ve telefonun görüntü işlemcisi (ISP).

Doğrusal sahne ışığı -> renk süzgeci (RGGB) -> foton ve okuma gürültüsü -> doyma ve nicemleme ->
mozaik giderme -> beyaz ayarı ve renk matrisi -> gürültü giderme -> yerel ton -> ton eğrisi ->
keskinleştirme -> 8 bit -> JPEG.
"""

from dataclasses import dataclass

import cv2
import numpy as np

from .araclar import F, srgb_kodla, üreteç

# algılayıcı renginden sRGB'ye tipik renk matrisi (satır toplamı 1). Tersi, sahneyi ham renge çevirir;
# köşegen dışı terimler gürültüyü büyütür, gerçek kameralarda da böyledir.
RENK_MATRİSİ = np.array([[1.62, -0.52, -0.10], [-0.22, 1.50, -0.28], [0.02, -0.48, 1.46]], F)
HAM_DUYARLIK = np.array([0.52, 1.0, 0.62], F)      # beyaz bir yüzeyde R, G, B piksellerinin görece işareti


@dataclass
class ISPAyarı:
    iso: float = 100.0
    kare: float = 3.0             # üst üste bindirilen kare sayısı (çoklu kare gürültü azaltma)
    poz: float = 0.62             # kâğıt beyazının doğrusal düzeyi (1 = doyma)
    beyaz_ayarı: float = 0.88     # ışığın renginin ne kadarı düzeltilir
    renk_kayması: tuple = (1.0, 1.0, 1.0)
    giderme: float = 0.6          # gürültü giderme gücü (0..1,5)
    keskin: float = 0.7           # keskinleştirme
    keskin_σ: float = 1.1
    ton: float = 0.35             # S eğrisinin gücü
    yerel_ton: float = 0.18       # gölgeleri açma (HDR)
    doygunluk: float = 1.05
    parlama_sisi: float = 0.012   # mercek içi saçılma: karşıtlığı azaltan sis
    şerit: float = 0.0            # LED/PWM titreşiminin yuvarlanan perdede bıraktığı bant (0..0,3)
    kalite: int = 90
    renk_altı: str = "420"


def _kutu(x, r):
    return cv2.blur(x, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)


def kılavuzlu_süz(I, p, r, eps):
    """Kılavuzlu süzgeç: I'nin kenarlarını koruyarak p'yi yumuşatır."""
    mI, mp = _kutu(I, r), _kutu(p, r)
    k = _kutu(I * p, r) - mI * mp
    v = _kutu(I * I, r) - mI * mI
    a = k / (v + eps)
    b = mp - a * mI
    return _kutu(a, r) * I + _kutu(b, r)


def mozaik_gider(m):
    """RGGB mozaikten RGB: yöne uyarlı yeşil, renk farkı ara değeri (Hamilton-Adams türü).

    Kırmızı ve mavi, yeşille farkları üzerinden bulunur; ince siyah-beyaz ayrıntıda renk saçağı
    basit doğrusal yönteme göre çok daha azdır, telefonların işlemcileri de böyle yapar.
    """
    t = cv2.BORDER_REFLECT_101
    yh = np.array([[-0.25, 0.5, 0.5, 0.5, -0.25]], F)
    gh = cv2.filter2D(m, -1, yh, borderType=t)
    gv = cv2.filter2D(m, -1, yh.T, borderType=t)
    f1, f2 = np.array([[1, 0, -1]], F), np.array([[-1, 0, 2, 0, -1]], F)
    dh = np.abs(cv2.filter2D(m, -1, f1, borderType=t)) + np.abs(cv2.filter2D(m, -1, f2, borderType=t))
    dv = np.abs(cv2.filter2D(m, -1, f1.T, borderType=t)) + np.abs(cv2.filter2D(m, -1, f2.T, borderType=t))
    dh, dv = cv2.blur(dh, (3, 3), borderType=t), cv2.blur(dv, (3, 3), borderType=t)
    dh, dv = dh * dh + 1e-7, dv * dv + 1e-7
    G = (gh * dv + gv * dh) / (dh + dv)
    G[0::2, 1::2] = m[0::2, 1::2]
    G[1::2, 0::2] = m[1::2, 0::2]
    fark = m - G
    k = np.array([[0.25, 0.5, 0.25], [0.5, 1, 0.5], [0.25, 0.5, 0.25]], F)
    çıktı = np.empty(m.shape + (3,), F)
    çıktı[..., 1] = G
    for kanal, o in ((0, 0), (2, 1)):
        d = np.zeros_like(m)
        d[o::2, o::2] = fark[o::2, o::2]
        çıktı[..., kanal] = G + cv2.filter2D(d, -1, k, borderType=t)
    return çıktı


def algıla(ışık, telefon, ayar, tohum, ışık_rengi=(1, 1, 1), beyaz=None):
    """ışık: (H, W, 3) doğrusal sahne ışığı, piksel üzerinden ortalanmış. Döner: 8 bit RGB ve ölçüler."""
    H, W = ışık.shape[:2]
    rng = üreteç(tohum, "algılayıcı")
    if beyaz is None:
        beyaz = float(np.percentile(ışık[::16, ::16] @ np.array([0.2126, 0.7152, 0.0722], F), 92))
    kazanç = float(ayar.poz / max(beyaz, 1e-6))
    ort = ışık[::8, ::8].reshape(-1, 3).mean(0)
    ışık_rengi = np.asarray(ışık_rengi, F)
    ışık_rengi = ışık_rengi / (ışık_rengi @ np.array([0.2126, 0.7152, 0.0722], F))

    # köşe kararması: ham ışık azalır, ISP kazançla geri getirir (köşede gürültü büyür)
    yarı = float(np.hypot(H, W) / 2)
    y = (np.arange(H, dtype=F) + 0.5 - H / 2) / yarı
    x = (np.arange(W, dtype=F) + 0.5 - W / 2) / yarı
    r2 = y[:, None] ** 2 + x[None] ** 2
    kar = 1 - telefon.kararma * r2 * (1.15 - 0.15 * r2)
    artık = 1 - 0.07 * r2                                    # düzeltme sonrası kalan hafif kararma

    # ham renk: M⁻¹ · rgb · duyarlık; mozaikte her piksel yalnızca bir kanalı görür
    ters = np.linalg.inv(RENK_MATRİSİ).astype(F)
    sis = ayar.parlama_sisi * (ters @ ort)
    e_doy = telefon.kuyu * telefon.taban_iso / ayar.iso       # 1,0 düzeyinin elektronu (yeşil)
    moz = np.empty((H, W), F)
    for (i, j), k in (((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 2)):
        p = ışık[i::2, j::2]
        q = p[..., 0] * ters[k, 0] + p[..., 1] * ters[k, 1] + p[..., 2] * ters[k, 2] + sis[k]
        moz[i::2, j::2] = q * (kazanç * HAM_DUYARLIK[k])
    np.maximum(moz, 0, out=moz)
    moz *= artık
    if ayar.şerit > 0:
        dönem = H / rng.uniform(5, 16)
        moz *= (1 + ayar.şerit * np.sin(2 * np.pi * np.arange(H) / dönem + rng.uniform(0, 6.28)))[:, None].astype(F)
    # foton + okuma gürültüsü; çoklu kare birleştirme değişintiyi böler. Birim: 1,0 = e_doy elektron
    kar_e = kar * F(e_doy)
    var = moz / kar_e
    var += (telefon.okuma ** 2) / (kar_e * kar_e)
    var /= F(ayar.kare)
    var += (F(0.006) * moz) ** 2                              # piksel kazanç farkı (PRNU)
    gür = rng.standard_normal((H, W), dtype=F)
    gür *= cv2.sqrt(var)
    moz += gür
    moz += rng.standard_normal((H, 1), dtype=F) * F(telefon.okuma * 0.12) / kar_e      # satır gürültüsü
    np.clip(moz, 0, 1, out=moz)
    # 12 bit nicemleme, sonra ham beyaz ayarı
    moz = np.rint(moz * 4095) / F(4095)
    düz = ışık_rengi ** ayar.beyaz_ayarı * np.asarray(ayar.renk_kayması, F)
    ham_renk = ters @ ışık_rengi                              # kâğıdın ham rengi (duyarlık bölünmüş)
    for (i, j), k in (((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 2)):
        # kanalları kâğıtta eşitle; doyan pikselde hepsi aynı beyaz düzeyinde kesilir
        moz[i::2, j::2] = np.minimum(moz[i::2, j::2] / (HAM_DUYARLIK[k] * ham_renk[k]), 1.0 / max(ham_renk.max(), 1.0))
    rgb = mozaik_gider(moz)
    del moz, gür, var
    # renk matrisi (eşitlenmiş ham -> doğrusal sRGB) ve ışığın renginin düzeltilmeyen bölümü
    M = np.diag(1 / düz) @ RENK_MATRİSİ @ np.diag(ham_renk)
    rgb = cv2.transform(rgb, M.astype(F))
    np.clip(rgb, 0, 1.6, out=rgb)
    return işle(rgb, telefon, ayar, e_doy, rng), dict(elektron=float(e_doy), kazanç=float(kazanç))


def ton_eğrisi(ayar):
    """Doğrusal (0..1,6) -> kodlanmış (0..1): omuz + sRGB + S eğrisi. 8192 basamaklı tablo."""
    x = np.linspace(0, 1.6, 8192, dtype=np.float64)
    k = 0.72                                                  # omuz: bundan sonra yumuşak doyma
    y = np.where(x < k, x, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))))
    s = srgb_kodla(y).astype(np.float64)
    s = s - ayar.ton * 0.5 * np.sin(2 * np.pi * s) / (2 * np.pi)
    return np.clip(s, 0, 1).astype(F)


def işle(rgb, telefon, ayar, e_doy, rng):
    """Görüntü işlemci: doğrusal RGB -> 8 bit sRGB."""
    H, W = rgb.shape[:2]
    if ayar.yerel_ton > 0:
        Y = cv2.resize(rgb, (W // 16, H // 16), interpolation=cv2.INTER_AREA) @ np.array([0.25, 0.65, 0.10], F)
        Y = np.maximum(cv2.GaussianBlur(Y, (0, 0), 12), 1e-3)
        g = (Y / np.percentile(Y, 80)) ** (-ayar.yerel_ton)
        g = cv2.resize(np.clip(g, 0.7, 1.8).astype(F), (W, H), interpolation=cv2.INTER_LINEAR)
        rgb *= g[..., None]
    t = ton_eğrisi(ayar)
    i = (np.clip(rgb, 0, 1.6) * F((len(t) - 1) / 1.6)).astype(np.uint16)
    ycc = cv2.cvtColor(np.take(t, i), cv2.COLOR_RGB2YCrCb)
    del i
    Y, C1, C2 = cv2.split(ycc)
    # kodlanmış uzayda orta grideki parlaklık gürültüsünün kestirimi
    σ = float(0.23 * np.sqrt(1 / (0.25 * e_doy * ayar.kare)) + 0.0015)
    if ayar.giderme > 0:
        r = 1 if σ < 0.010 else (2 if σ < 0.030 else 3)
        Yd = kılavuzlu_süz(Y, Y, r, (2.3 * ayar.giderme * σ) ** 2)
        m = min(0.95, 0.65 + 0.35 * ayar.giderme)
        Y = cv2.addWeighted(Y, 1 - m, Yd, m, 0)
        # renk gürültüsü ve ince ayrıntıdaki sahte renk: küçültülmüş renk katmanında yumuşat
        h2, w2 = H // 2, W // 2
        Yk = cv2.resize(Y, (w2, h2), interpolation=cv2.INTER_AREA)
        rc = 2 if σ < 0.01 else (3 if σ < 0.025 else 6)
        çık = []
        for c in (C1, C2):
            ck = cv2.resize(c, (w2, h2), interpolation=cv2.INTER_AREA)
            ck = kılavuzlu_süz(Yk, ck, rc, (3.0 * σ) ** 2 + 0.02)
            çık.append(cv2.resize(ck, (W, H), interpolation=cv2.INTER_LINEAR))
        C1, C2 = çık
    if ayar.keskin > 0:
        fark = Y - cv2.GaussianBlur(Y, (0, 0), ayar.keskin_σ)
        # küçük farkları (gürültüyü) büyütme, büyükleri sınırla
        e = F(0.6 * σ)
        fark = np.sign(fark) * np.maximum(np.abs(fark) - e, 0)
        Y = Y + np.clip(F(ayar.keskin) * fark, -0.16, 0.16)
    d = F(ayar.doygunluk)
    ycc = cv2.merge([Y, (C1 - F(0.5)) * d + F(0.5), (C2 - F(0.5)) * d + F(0.5)])
    kod = cv2.cvtColor(ycc, cv2.COLOR_YCrCb2RGB)
    kod *= 255
    kod += rng.random((H, W, 1), dtype=F)                     # nicemleme titretmesi
    return np.clip(kod, 0, 255).astype(np.uint8)


ALT_ÖRNEKLEME = {
    "420": cv2.IMWRITE_JPEG_SAMPLING_FACTOR_420,
    "422": cv2.IMWRITE_JPEG_SAMPLING_FACTOR_422,
    "444": cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444,
}


def jpeg(rgb, kalite=90, alt="420"):
    tamam, b = cv2.imencode(".jpg", rgb[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, int(kalite),
                                                     cv2.IMWRITE_JPEG_SAMPLING_FACTOR, ALT_ÖRNEKLEME[alt]])
    if not tamam:
        raise RuntimeError("JPEG kodlanamadı")
    return b.tobytes()


