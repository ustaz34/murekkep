#!/usr/bin/env python3
"""Benzeticinin kendisini ölçer: keskinlik (MTF50), kenar taşması, gürültü, yer doğruluğu, yakınsama.

    dogrula.py [--telefon 12mp,24mp] [--json olcum.json]

Ölçüler gerçek telefonlar için yayımlanmış değerlerle karşılaştırılır; kaynaklar BENIOKU.md'dedir.
Keskinlik, ISO 12233'ün eğik kenar yöntemiyle, fotoğrafın JPEG hâlinden ölçülür: 4:1 karşıtlıklı
gri kareler basılmış bir hedef, aynı ışık-mercek-algılayıcı-işlemci zincirinden geçirilir.
"""

import argparse
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

from benzetim import baski, yazici  # noqa: E402
from benzetim.algilayici import jpeg  # noqa: E402
from benzetim.araclar import F, srgb_çöz, örnekle  # noqa: E402
from benzetim.kamera import TELEFONLAR  # noqa: E402
from benzetim.onayar import ayar_çek  # noqa: E402
from benzetim.sahne import çek  # noqa: E402

# (kaynak, en az, en çok) — JPEG'den ölçülmüş MTF50, çevrim/piksel
YAYIMLANMIŞ_MTF = (("GRID 2022, iPhone 11 Pro Max, 4:1", 0.187, 0.292), ("Imatest, Galaxy S4, 2:1-12:1", 0.264, 0.369))
YAYIMLANMIŞ_TAŞMA = (3, 23)      # yüzde; Imatest'in tüketici kameraları


def temiz_ayar(telefon, tohum=1, **isp):
    """Düz kâğıt, dik bakış, kusursuz netlik: yalnızca mercek, algılayıcı ve işlemci ölçülsün."""
    a = ayar_çek("kolay", tohum)
    a.telefon = telefon
    a.kadraj, a.eğim, a.dönme, a.doluluk, a.kaçıklık = "sayfa", 0.0, 0.0, 0.93, (0.0, 0.0)
    a.k1 = a.k2 = a.odak_kayması = a.titreme = a.mercek_kiri = 0.0
    a.çevirme, a.hasarlar = 0, []
    y = a.yüzey
    y.bükülme = y.dalga = y.oynaklık = y.buruşma = 0.0
    y.kıvrımlar, y.katlar = [], []
    p = a.yazıcı
    p.tür, p.ölçek_x, p.ölçek_y, p.eğiklik, p.kayma_x, p.kayma_y = "lazer", 1.0, 1.0, 0.0, 0.0, 0.0
    a.ışık.telefon_gölgesi = False
    a.kâğıt, a.kâğıt_parlaklığı, a.zemin = "beyaz", 0.0, "siyah"
    a.isp = type(a.isp)(**isp)
    return a


# ---------------------------------------------------------------- eğik kenar

KARELER = {"orta": (105, 148.5), "köşe": (32, 36), "köşe2": (178, 262)}
YARI, AÇI = 13.0, np.deg2rad(5.0)


def kenar_hedefi(açık=0.90, koyu=0.225):
    """5° eğik kareler basılı bir sayfa döndüren `doku_değiştir` işlevi. Kenarlar kusursuz keskindir."""
    def değiştir(d):
        h, w = d.geçirme.shape
        g = np.full((h, w), açık, F)
        x, y = d.x0 + (np.arange(w) + 0.5) * d.adım, d.y0 + (np.arange(h) + 0.5) * d.adım
        for cx, cy in KARELER.values():
            i = np.abs(x - cx) < YARI * 1.3
            j = np.abs(y - cy) < YARI * 1.3
            X, Y = np.meshgrid(x[i] - cx, y[j] - cy)
            p = np.abs(X * np.cos(AÇI) + Y * np.sin(AÇI)) - YARI
            q = np.abs(-X * np.sin(AÇI) + Y * np.cos(AÇI)) - YARI
            ört = np.clip(0.5 - np.maximum(p, q) / d.adım, 0, 1)
            g[np.ix_(j, i)] = açık + (koyu - açık) * ört
        return yazici.BasılıDoku((g * 255 + 0.5).astype(np.uint8), d.x0, d.y0, d.adım, d.ayar, d.merkez, d.tohum)
    return değiştir


def kenar_mtf(L):
    """Düşeye yakın bir kenarı içeren doğrusal parlaklık parçası -> (MTF50, taşma, 10-90 genişliği, frekans, mtf)."""
    L = L.astype(np.float64)
    H, W = L.shape
    x = np.arange(W)
    d = np.gradient(L, axis=1) * np.hanning(W)[None]
    if d.sum() < 0:
        d = -d
        L = L[:, ::-1]
        d = d[:, ::-1]
    d = np.clip(d, 0, None)
    m = (d * x).sum(1) / d.sum(1)
    e, b = np.polyfit(np.arange(H), m, 1)
    # merkezleri pencereyi kenara ortalayarak bir kez daha bul
    X = x[None] - (e * np.arange(H) + b)[:, None]
    ağ = d * (np.abs(X) < W * 0.25)
    e, b = np.polyfit(np.arange(H), (ağ * x).sum(1) / ağ.sum(1), 1)
    X = (x[None] - (e * np.arange(H) + b)[:, None]) * np.cos(np.arctan(e))
    # dört kat sık kenar yayılma işlevi
    kat, yarı = 4, int(W * 0.42)
    kova = np.floor(X * kat).astype(int) + yarı * kat
    iyi = (kova >= 0) & (kova < 2 * yarı * kat)
    say = np.bincount(kova[iyi], minlength=2 * yarı * kat)
    esf = np.bincount(kova[iyi], L[iyi], 2 * yarı * kat) / np.maximum(say, 1)
    esf = np.interp(np.arange(len(esf)), np.nonzero(say)[0], esf[say > 0])
    n = len(esf)
    alt, üst = np.median(esf[:n // 5]), np.median(esf[-n // 5:])
    k = (esf - alt) / (üst - alt)
    taşma = (k.max() - 1 + max(0, -k.min())) / 2
    s = np.maximum.accumulate(np.clip(k, 0, 1))
    g1090 = (np.interp(0.9, s, np.arange(n)) - np.interp(0.1, s, np.arange(n))) / kat
    lsf = np.gradient(esf) * np.hanning(n)
    M = np.abs(np.fft.rfft(lsf, 8 * n))
    M /= M[0]
    f = np.fft.rfftfreq(8 * n, 1 / kat)
    M = M / np.maximum(np.sinc(f * 2 / kat), 0.3)               # merkezî fark türevinin düzeltmesi
    i = int(np.argmax(M < 0.5))
    f50 = np.interp(0.5, [M[i], M[i - 1]], [f[i], f[i - 1]])
    return float(f50), float(taşma), float(g1090), f, M


def keskinlik(b, telefon):
    a = temiz_ayar(telefon)
    f = çek(b, a, 1, doku_değiştir=kenar_hedefi(), kâhin=False)
    rgb = cv2.imdecode(np.frombuffer(jpeg(f.rgb, a.isp.kalite), np.uint8), cv2.IMREAD_COLOR)[..., ::-1]
    L = srgb_çöz(cv2.cvtColor(rgb.copy(), cv2.COLOR_RGB2GRAY).astype(F) / 255)
    çıktı = {}
    for ad, (cx, cy) in KARELER.items():
        c, s = np.cos(AÇI), np.sin(AÇI)
        ölçüler = []
        for yön in (0, 1, 2, 3):
            t = AÇI + yön * np.pi / 2
            ox, oy = cx + YARI * np.cos(t), cy + YARI * np.sin(t)
            p, _ = f.kamera.izdüşür(f.yüzey.yer(np.array([ox]), np.array([oy])))
            px, py = p[0]
            o = f.kamera.w / 210 * 0.9                          # kabaca piksel / mm
            uz, gen = int(YARI * o * 0.55), 34
            if yön % 2 == 0:
                q = L[int(py) - uz:int(py) + uz, int(px) - gen:int(px) + gen]
            else:
                q = L[int(py) - gen:int(py) + gen, int(px) - uz:int(px) + uz].T
            ölçüler.append(kenar_mtf(q)[:3])
        çıktı[ad] = np.mean(ölçüler, 0)
    kısa = min(TELEFONLAR[telefon].en, TELEFONLAR[telefon].boy)
    return {ad: dict(mtf50=round(float(v[0]), 3), lw_ph=round(float(2 * v[0] * kısa)), taşma_yüzde=round(100 * float(v[1]), 1),
                     yükselme_px=round(float(v[2]), 2)) for ad, v in çıktı.items()}


# ---------------------------------------------------------------- gürültü

BASAMAK = (0.05, 0.10, 0.18, 0.35, 0.60, 0.90)


def gri_hedef(d):
    """Altı gri bant (geçirme değerleri BASAMAK)."""
    h, w = d.geçirme.shape
    y = d.y0 + (np.arange(h) + 0.5) * d.adım
    g = np.array(BASAMAK)[np.clip((y / 297 * len(BASAMAK)).astype(int), 0, len(BASAMAK) - 1)]
    g = np.repeat((g[:, None] * 255 + 0.5).astype(np.uint8), w, 1)
    return yazici.BasılıDoku(g, d.x0, d.y0, d.adım, d.ayar, d.merkez, d.tohum)


def gürültü(b, telefon, isolar=(50, 200, 800, 3200)):
    """Her ISO'da: %18 grinin işaret/gürültü oranı (dB): kuramsal ham değer ve işlenmiş JPEG'den ölçülen."""
    çıktı = {}
    for iso in isolar:
        a = temiz_ayar(telefon, iso=float(iso), kare=1.0, poz=0.62)
        f = çek(b, a, 1, doku_değiştir=gri_hedef, kâhin=False)
        rgb = cv2.imdecode(np.frombuffer(jpeg(f.rgb, a.isp.kalite), np.uint8), cv2.IMREAD_COLOR)[..., ::-1]
        Y = cv2.cvtColor(rgb.copy(), cv2.COLOR_RGB2GRAY).astype(F)
        düzey, ölç = [], []
        for i in range(len(BASAMAK)):
            p, _ = f.kamera.izdüşür(f.yüzey.yer(np.array([105.0]), np.array([297 * (i + 0.5) / len(BASAMAK)])))
            x, y = int(p[0, 0]), int(p[0, 1])
            q = Y[y - 90:y + 90, x - 160:x + 160]
            q = q - cv2.GaussianBlur(q, (0, 0), 14)              # ışık eğimi ve kâğıt bulutu gürültü değildir
            düzey.append(float(Y[y - 90:y + 90, x - 160:x + 160].mean()))
            ölç.append(float(q[20:-20, 20:-20].std()))
        t = TELEFONLAR[telefon]
        e = 0.18 * t.kuyu * t.taban_iso / iso
        ham = e / np.sqrt(e + t.okuma ** 2 + (0.006 * e) ** 2)
        çıktı[iso] = dict(ham_18_dB=round(20 * np.log10(ham), 1), jpeg_düzey=[round(v, 1) for v in düzey], jpeg_σ=[round(v, 2) for v in ölç])
    return çıktı


# ---------------------------------------------------------------- yer doğruluğu ve yakınsama

def yer_doğruluğu(b, tohumlar=(3, 8), ön="olagan"):
    """Pulların fotoğraftaki ağırlık merkezi ile dökümde yazan yeri arasındaki fark, piksel."""
    çıktı = []
    for t in tohumlar:
        a = ayar_çek(ön, t)
        a.çevirme, a.hasarlar = 0, []
        f = çek(b, a, t, kâhin=False)
        Y = 255 - cv2.cvtColor(f.rgb, cv2.COLOR_RGB2GRAY).astype(F)
        farklar = []
        for y in f.bilgi["yapraklar"]:
            r = 1.75 * y["göze_px"][0]                           # pul 1,5 göze yarıçaplı, çevresi 2,5'e kadar boş
            n = int(np.ceil(r)) + 1
            for satır in y["pullar"]:
                for p in satır:
                    if p[0] is None or not (30 < p[0] < f.kamera.w - 30 and 30 < p[1] < f.kamera.h - 30):
                        continue
                    kat = 6
                    e = (np.arange(-n * kat, n * kat + 1)) / kat
                    X, Z = np.meshgrid(e, e)
                    q = örnekle(Y, p[0] + X - 0.5, p[1] + Z - 0.5)
                    ağ = np.clip(q - np.percentile(q, 12), 0, None) * (np.hypot(X, Z) < r)
                    farklar.append([(ağ * X).sum() / ağ.sum(), (ağ * Z).sum() / ağ.sum()])
        d = np.array(farklar)
        çıktı.append(dict(tohum=t, pul=len(d), ortalama=np.round(d.mean(0), 3).tolist(), ortanca=np.round(np.median(d, 0), 3).tolist(),
                          kök_ortalama_kare=round(float(np.sqrt((d ** 2).sum(1).mean())), 3), p99=round(float(np.percentile(np.hypot(*d.T), 99)), 3)))
    return çıktı


def yakınsama(b, tohum=3):
    """Algılayıcıya düşen ışık, piksel başına 2 x 2 ve 4 x 4 örnekle ne kadar farklı?"""
    a = ayar_çek("olagan", tohum)
    a.hasarlar = []
    g2 = çek(b, a, tohum, K=2, ham=True)[0]
    g4 = çek(b, a, tohum, K=4, ham=True)[0]
    h, w = g2.shape[:2]
    s = (slice(h // 4, 3 * h // 4), slice(w // 4, 3 * w // 4), 1)
    fark, beyaz = g2[s] - g4[s], np.percentile(g4[s], 95)
    return dict(kök_ortalama_kare_yüzde=round(100 * float(np.sqrt((fark ** 2).mean())) / float(beyaz), 3),
                p99_yüzde=round(100 * float(np.percentile(np.abs(fark), 99)) / float(beyaz), 3),
                karşıtlık_yüzde=round(100 * float(g4[s].std() / beyaz), 1))


def ana():
    ç = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ç.add_argument("--telefon", default="8mp,12mp,12mp_buyuk,24mp")
    ç.add_argument("--yalniz", default="keskinlik,gurultu,yer,yakinsama", help="virgülle ayrılmış ölçümler")
    ç.add_argument("--json")
    s = ç.parse_args()
    cv2.setNumThreads(2)
    from ornek_sayfa import a4
    en, boy, damlalar, yapraklar = a4(1)
    b = baski.kur(en, boy, damlalar, None, "ornek")
    çıktı, iş = {}, s.yalniz.split(",")
    if "keskinlik" in iş:
        çıktı["keskinlik"] = {}
        print("KESKİNLİK (JPEG'den, 4:1 eğik kenar; MTF50 çevrim/piksel)")
        for t in s.telefon.split(","):
            k = çıktı["keskinlik"][t] = keskinlik(b, t)
            for ad, v in k.items():
                print(f"  {t:11s} {ad:6s} MTF50 {v['mtf50']:.3f}  ({v['lw_ph']} LW/PH)  taşma %{v['taşma_yüzde']:.1f}  10-90 yükselme {v['yükselme_px']:.2f} px", flush=True)
        for ad, a, b2 in YAYIMLANMIŞ_MTF:
            print(f"  yayımlanmış: {ad}: {a:.3f}-{b2:.3f}")
        print(f"  yayımlanmış taşma: %{YAYIMLANMIŞ_TAŞMA[0]}-{YAYIMLANMIŞ_TAŞMA[1]}")
    if "gurultu" in iş:
        çıktı["gürültü"] = {}
        print("GÜRÜLTÜ (tek kare; %18 gri)")
        for t in [q for q in s.telefon.split(",") if q in ("12mp", "12mp_buyuk")]:
            for iso, v in gürültü(b, t).items():
                çıktı["gürültü"].setdefault(t, {})[iso] = v
                print(f"  {t:11s} ISO {iso:5d}  ham İ/G {v['ham_18_dB']:.1f} dB  JPEG düzeyi {v['jpeg_düzey']}  σ {v['jpeg_σ']}", flush=True)
    if "yer" in iş:
        çıktı["yer"] = yer_doğruluğu(b)
        print("YER DOĞRULUĞU (piksel)")
        for v in çıktı["yer"]:
            print("  ", v, flush=True)
    if "yakinsama" in iş:
        çıktı["yakınsama"] = yakınsama(b)
        print("YAKINSAMA (2x2 ile 4x4 örnek arasındaki fark, kâğıt beyazına oranla)\n  ", çıktı["yakınsama"])
    if s.json:
        Path(s.json).write_text(json.dumps(çıktı, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    ana()
