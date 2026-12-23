"""Ön ayarlar: kolay, olağan, zor, acımasız. Tohum, her ayarı kendi aralığından çeker."""

import numpy as np

from .algilayici import ISPAyarı
from .araclar import üreteç
from .isik import IşıkAyarı
from .kamera import TELEFONLAR
from .sahne import Ayar
from .yazici import YazıcıAyarı
from .yuzey import YüzeyAyarı

ADLAR = ("kolay", "olagan", "zor", "acimasiz")

ZEMİN_AĞIRLIK = {
    "kolay": dict(mese=3, ceviz=3, cam=2, tik=1, keten=2, koyu_keten=1, beton=1, siyah=1),
    "olagan": dict(mese=3, ceviz=3, cam=2, tik=2, keten=2, koyu_keten=2, beton=1, mermer=1, beyaz=1, siyah=1),
    "zor": dict(mese=2, ceviz=2, cam=2, tik=2, keten=2, koyu_keten=1, beton=1, mermer=2, beyaz=2, siyah=1, ekose=2, puanli=2),
    "acimasiz": dict(mese=1, ceviz=1, cam=2, tik=1, keten=1, mermer=2, beyaz=2, siyah=1, ekose=2, puanli=3),
}


def _seç(rng, ağırlık):
    ad = list(ağırlık)
    w = np.array([ağırlık[k] for k in ad], float)
    return ad[int(rng.choice(len(ad), p=w / w.sum()))]


def ayar_çek(ad, tohum):
    """Ön ayar adı ve tohumdan eksiksiz bir Ayar."""
    if ad not in ADLAR:
        raise ValueError(f"bilinmeyen ön ayar: {ad} (seçenekler: {', '.join(ADLAR)}, ekran)")
    i = ADLAR.index(ad)
    r = üreteç(tohum, "ön ayar", ad)

    def ara(*sınırlar):
        """Ön ayarın sırasına göre (a, b) aralığından düzgün dağılımlı sayı."""
        a, b = sınırlar[i]
        return float(r.uniform(a, b))

    def olası(*p):
        return bool(r.random() < p[i])

    # ---- yazıcı
    if olası(0.0, 0.2, 0.35, 0.4):
        y = YazıcıAyarı(tür="puskurtme", dpi=600, yayılma=r.uniform(10, 18), pürüz=r.uniform(9, 16),
                        yoğunluk=r.uniform(0.95, 1.2), sıçrantı=1.0, bant=ara((0, 0), (0.0, 0.04), (0.02, 0.08), (0.03, 0.10)),
                        eksik=ara((0, 0), (0, 0.05), (0, 0.3), (0, 0.6)) if olası(0, 0.3, 0.4, 0.6) else 0.0)
    else:
        y = YazıcıAyarı(dpi=1200 if olası(0.5, 0.25, 0.1, 0.0) else 600, kural="dokunan" if olası(0.2, 0.3, 0.3, 0.4) else "merkez",
                        yayılma=r.uniform(4, 10), pürüz=r.uniform(3.5, 7), yoğunluk=ara((1.3, 1.45), (1.25, 1.42), (1.1, 1.35), (1.0, 1.3)),
                        sıçrantı=ara((2, 6), (3, 10), (6, 18), (10, 30)), bant=ara((0.01, 0.03), (0.02, 0.05), (0.03, 0.08), (0.05, 0.12)),
                        eksik=ara((0, 0), (0.05, 0.2), (0.1, 0.4), (0.2, 0.6)) if olası(0, 0.2, 0.35, 0.45) else 0.0)
    sığdır = r.uniform(0.955, 0.985) if olası(0.15, 0.3, 0.35, 0.35) else 1.0        # "sayfaya sığdır"
    y.ölçek_x = sığdır * (1 + r.normal(0, (0.001, 0.002, 0.003, 0.004)[i]))
    y.ölçek_y = sığdır * (1 + r.normal(0, (0.001, 0.003, 0.004, 0.006)[i]))
    y.eğiklik = r.normal(0, (0.1, 0.25, 0.45, 0.7)[i])
    y.kayma_x, y.kayma_y = r.normal(0, (0.4, 0.8, 1.2, 1.5)[i], 2)

    # ---- yüzey
    b = r.choice([-1, 1])
    yz = YüzeyAyarı(bükülme=b * ara((0, 3), (0, 14), (8, 30), (18, 55)),
                    bükülme_yönü=float(r.choice([0, 90, 90, 90])) + r.normal(0, (4, 10, 20, 30)[i]),
                    dalga=ara((0, 0.2), (0, 0.9), (0.3, 1.8), (0.8, 3.0)), dalga_boyu=r.uniform(90, 200),
                    oynaklık=ara((0.08, 0.25), (0.15, 0.45), (0.3, 0.8), (0.5, 1.2)))
    if olası(0.0, 0.35, 0.6, 0.7):
        for _ in range(1 + int(olası(0, 0.2, 0.4, 0.6))):
            yz.kıvrımlar.append((float(r.choice([45, 135, 225, 315, 0, 90, 180, 270])) + r.normal(0, 8), r.uniform(12, 45),
                                 ara((0, 0), (8, 25), (15, 45), (25, 60)), r.uniform(20, 50)))
    if olası(0.0, 0.0, 0.25, 0.5):
        yz.buruşma = ara((0, 0), (0, 0), (0.12, 0.4), (0.3, 0.9))

    # ---- ışık
    ı = IşıkAyarı(yön=r.uniform(0, 360), yükseklik=ara((50, 75), (38, 72), (22, 60), (14, 45)), uzaklık=r.uniform(900, 2600),
                  boy=ara((250, 700), (80, 550), (30, 400), (20, 250)), kelvin=r.uniform(2700, 6500) if i else r.uniform(3400, 6500),
                  dolgu=ara((0.7, 1.2), (0.4, 0.95), (0.2, 0.6), (0.10, 0.35)), dolgu_kelvin=r.uniform(3200, 7500),
                  dolgu_eğim=ara((0, 0.12), (0.05, 0.3), (0.15, 0.5), (0.3, 0.8)), dolgu_yön=r.uniform(0, 360),
                  telefon_gölgesi=olası(0.0, 0.5, 0.75, 0.85), el_gölgesi=olası(0, 0.6, 0.8, 0.9))

    # ---- kamera
    a = Ayar(yazıcı=y, yüzey=yz, ışık=ı)
    a.telefon = _seç(r, ({"12mp": 3, "12mp_buyuk": 4, "24mp": 2}, {"12mp": 4, "12mp_buyuk": 4, "24mp": 2, "8mp": 1},
                         {"12mp": 4, "12mp_buyuk": 3, "8mp": 1}, {"12mp": 4, "12mp_buyuk": 2, "8mp": 3})[i])
    a.kâğıt = _seç(r, {"beyaz": 6, "krem": 1 + 0.5 * i, "geri_donusum": 0.4 + 0.5 * i})
    a.kâğıt_parlaklığı = r.uniform(0.4, 1.0) if olası(0, 0.03, 0.12, 0.25) else r.uniform(0, 0.12)
    a.zemin = _seç(r, ZEMİN_AĞIRLIK[ad])
    a.zemin_dönmesi = float(r.choice([0, 90])) + r.normal(0, 8)
    a.eğim = ara((0, 8), (4, 18), (14, 30), (22, 38))
    if TELEFONLAR[a.telefon].mercek_çapı > 3:      # iri algılayıcıda alan derinliği sığdır; çeken daha dik tutar
        a.eğim *= (1.0, 0.75, 0.72, 0.85)[i]
    a.eğim_yönü = float(r.normal(270, 30)) if olası(0.7, 0.7, 0.5, 0.35) else r.uniform(0, 360)
    a.dönme = r.normal(0, (2, 5, 9, 14)[i])
    a.dikey = True
    a.çevirme = int(r.integers(0, 4)) if olası(0.1, 0.25, 0.5, 0.6) else 0
    a.doluluk = ara((0.90, 0.965), (0.86, 0.965), (0.86, 0.97), (0.86, 0.985))
    a.kaçıklık = tuple(float(q) for q in r.normal(0, (0.004, 0.008, 0.012, 0.012)[i], 2) * (1 - a.doluluk) * 8)
    a.k1, a.k2 = r.normal(0, (0.003, 0.006, 0.010, 0.016)[i]), r.normal(0, 0.003)
    a.odak_kayması = r.normal(0, (0.004, 0.012, 0.025, 0.040)[i])
    a.titreme = ara((0, 0.5), (0, 1.2), (0.4, 2.0), (0.8, 3.0))
    a.mercek_kiri = ara((0, 0), (0, 0.3), (0.1, 0.7), (0.3, 1.0)) if olası(0, 0.2, 0.4, 0.6) else 0.0
    a.isp = ISPAyarı(iso=float(np.exp(r.uniform(*np.log(((50, 125), (80, 400), (320, 1250), (640, 2500))[i])))),
                     kare=ara((2, 5), (1.5, 5), (1, 4), (1, 3)), poz=ara((0.58, 0.70), (0.45, 0.72), (0.32, 0.78), (0.24, 0.9)),
                     beyaz_ayarı=ara((0.88, 0.98), (0.78, 0.98), (0.62, 0.96), (0.35, 0.95)),
                     renk_kayması=tuple(float(q) for q in np.exp(r.normal(0, (0.008, 0.014, 0.024, 0.045)[i], 3))),
                     giderme=ara((0.3, 0.6), (0.4, 0.9), (0.6, 1.2), (0.8, 1.6)), keskin=ara((0.4, 0.8), (0.4, 1.0), (0.4, 1.3), (0.3, 1.6)),
                     keskin_σ=r.uniform(0.9, 1.5), ton=r.uniform(0.15, 0.55), yerel_ton=r.uniform(0.05, 0.3),
                     parlama_sisi=ara((0.005, 0.012), (0.008, 0.02), (0.01, 0.04), (0.02, 0.07)),
                     şerit=ara((0, 0), (0, 0.02), (0.01, 0.05), (0.02, 0.10)) if olası(0, 0.1, 0.25, 0.35) else 0.0,
                     kalite=int(ara((90, 96), (84, 94), (72, 88), (58, 78))))

    # ---- hasar
    ağır = {"kahve": 3, "kalem": 2, "fosfor": 2, "kat": 3, "yirtik": 2, "ceyrek": 0.7 * (i == 3), "toz": 2, "burusuk": 1.5 * (i == 3), "parmak": 2}
    adet = (0, int(olası(0, 0.12, 0, 0)), int(olası(0, 0, 0.7, 0)) + int(olası(0, 0, 0.15, 0)), 1 + int(r.integers(0, 3)))[i]
    seçilen = []
    while len(seçilen) < adet:
        h = _seç(r, ağır)
        if h not in seçilen and not ({h} | set(seçilen)) >= {"yirtik", "ceyrek"}:
            seçilen.append(h)
    a.hasarlar = [(h, ara((1, 1), (0.6, 1.0), (0.7, 1.3), (1.0, 2.0))) for h in seçilen]
    return a
