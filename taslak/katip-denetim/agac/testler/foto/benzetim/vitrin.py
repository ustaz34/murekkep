"""Vitrin: tanıtım için kurulmuş sahneler. Sınama fotoğraflarından farkı, masada kâğıttan başka
eşyaların, pencereden giren güneşin ve birden çok kâğıt parçasının olmasıdır; baskı, kâğıt, mercek ve
algılayıcı modelleri aynıdır. Çıkan görüntüler benzetimdir, fotoğraf diye sunulmamalıdır.

Dünya eksenleri ana kâğıdındır: sıfır noktası kâğıdın ortası, X sağa, Y sayfanın üstüne.
"""

import copy
import dataclasses
import time
from pathlib import Path

import cv2
import numpy as np

from . import hasar, isik, kagit, yazici, zemin
from .algilayici import ISPAyarı, algıla, jpeg
from .araclar import F, karaisim_rengi, örnekle, üreteç
from .isik import Engel, IşıkAyarı, Kabartı, KâğıtGölgesi, aydınlat
from .kamera import Kamera, Telefon, titreme_çekirdeği
from .nesne import NesneGölgesi, NesneRessamı, Ortam, dolma_kalem, döndür_z, fincan, telefon_nesnesi
from .sahne import KâğıtKatmanı, MasaKatmanı, Işınlama, katmanları_işle, mercek_ölçünleri, netsizlik_uygula
from .yazici import YazıcıAyarı
from .yuzey import Yüzey, YüzeyAyarı


def vitrin_telefonu(en):
    """Telefonun iki kat yakınlaştıran kamerası (yaklaşık 50 mm eşdeğeri), verilen genişlikte."""
    boy = en * 3 // 4
    piksel = 1.4 * 4032 / en
    return Telefon("vitrin", en, boy, 7.8, 1.3, piksel, 14000 * (en / 4032) ** -2, 1.6, 50, 0.62, 0.35, 0.45, False, 200)


class YerelEngel:
    """Dünyadaki bir engeli, dönmüş ve kaymış bir kâğıdın kendi eksenlerinden gösterir."""

    def __init__(self, engel, R, t):
        self.engel, self.R, self.t = engel, R, t

    def geçirme(self, P, L):
        return self.engel.geçirme((P @ self.R.T.astype(F) + self.t.astype(F)).astype(F), self.R @ np.asarray(L, float) + self.t)


class VitrinMasası:
    """Görünen masanın ışık haritası; bütün kâğıtların ve eşyaların gölgesiyle."""

    def __init__(self, zem, kamera, ışık, engeller, gölgeler, kutu, adım=1.0, n=64, gök=28):
        x0, y0, en, boy = kutu
        w, h = int(en / adım), int(boy / adım)
        self.x0, self.y0, self.adım = x0, y0, adım
        X, Y = np.meshgrid(x0 + (np.arange(w) + 0.5) * adım, y0 - (np.arange(h) + 0.5) * adım)
        P = np.stack([X, Y, np.zeros_like(X)], -1).astype(F)
        N = np.zeros_like(P)
        N[..., 2] = 1

        def kapat(l):
            m = gölgeler[0].maske(l, x0, y0, adım, w, h)
            for g in gölgeler[1:]:
                m = np.maximum(m, g.maske(l, x0, y0, adım, w, h))
            return m

        G, A = isik.ışık_topla(P, ışık, engeller, None, n, gök, kapat)
        E = np.clip(G[..., 2], 0, None)[..., None] * karaisim_rengi(ışık.kelvin) + A[..., None] * karaisim_rengi(ışık.dolgu_kelvin)
        self.E = cv2.GaussianBlur(E.astype(F), (0, 0), 0.7)
        _, (S,) = aydınlat(P, N, kamera.C, ışık, engeller, None, 6, ((zem.parlak, zem.pürüzlülük),), seyrek=8, parlak_seyrek=8)
        self.S = S

    def oku(self, x, y):
        i, j = (x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5
        return örnekle(self.E, i, j), örnekle(self.S, i, j)


class Sahne:
    def __init__(self, en, kamera, ışık, zemin_adı, zemin_dönmesi=0.0, tohum=1, K=2):
        self.telefon = vitrin_telefonu(en)
        hedef, uzaklık = kamera.pop("hedef"), kamera.pop("uzaklık")
        self.kam = Kamera(self.telefon, **kamera)
        self.kam.yerleştir(hedef, uzaklık)
        self.ışık, self.tohum, self.K = ışık, tohum, K
        self.zemin_adı, self.zemin_dönmesi = zemin_adı, zemin_dönmesi     # ad ya da (üreteç, en, boy, adım) işlevi
        self.ortam = {}                                         # yansıyan odanın pencere ölçüleri (nesne.Ortam)
        self.eşya_örneği = 1                                    # eşyalarda piksel başına k x k örnek
        self.kâğıtlar, self.nesneler, self.engeller = [], [], []
        self.taslak = en < 1300                                 # küçük görüntü: kaba ışık ve zemin, hızlı deneme

    def kâğıt_ekle(self, doku, kğt, yay, dönme=0.0, kayma=(0.0, 0.0), tohum=0):
        yüzey = Yüzey(kğt.en, kğt.boy, yay, self.tohum + tohum, kğt.ıslaklık)
        self.kâğıtlar.append(dict(doku=doku, kğt=kğt, yüzey=yüzey, R=döndür_z(dönme), t=np.array([*kayma, 0.0]), dönme=dönme))

    def çek(self, isp, titreme=0.25, söyle=print):
        z0 = time.time()

        def bitti(ad):
            nonlocal z0
            söyle(f"  {ad}: {time.time() - z0:.1f} s", flush=True)
            z0 = time.time()

        kam, K = self.kam, self.K
        # görünen masa
        k = kam.ışınlar(np.array([0, kam.w, kam.w, 0, kam.w / 2]), np.array([0, 0, kam.h, kam.h, 0]))
        t = -kam.C[2] / np.minimum(k[:, 2], -0.12)
        q = kam.C[None, :2] + k[:, :2] * t[:, None]
        a, b = np.clip(q.min(0) - 60, -900, 900), np.clip(q.max(0) + 60, -900, 900)
        a, b = np.minimum(a, -260), np.maximum(b, 260)
        kutu = (float(a[0]), float(b[1]), float(b[0] - a[0]), float(b[1] - a[1]))
        eşya = [NesneGölgesi(self.nesneler, *kutu)] if self.nesneler else []
        engeller = self.engeller + eşya

        ışınlar, gölgeler = [], []
        for s in self.kâğıtlar:
            yk = copy.copy(kam)                                 # kamera, kâğıdın kendi eksenlerinde
            yk.C, yk.R = s["R"].T @ (kam.C - s["t"]), kam.R @ s["R"]
            kab = Kabartı(s["yüzey"], s["kğt"].maske, 1.0)
            s["kam"], s["kabartı"] = yk, kab
            ışınlar.append(Işınlama(yk, kab, 8))
            g = KâğıtGölgesi(kab)
            g.kenarlar = [c @ s["R"].T + s["t"] for c in g.kenarlar]
            g.dörtgen = g.dörtgen @ s["R"].T + s["t"]
            gölgeler.append(g)
        ışın = ışınlar[0]
        kam.netlik_kur(lambda x, y: ışın.oku(ışın.z, x, y))
        bitti("yüzey")

        adım = 0.5 if self.taslak else 0.16
        zem = (self.zemin_adı(üreteç(self.tohum, "vitrin", "zemin"), 1100, 900, adım) if callable(self.zemin_adı)
               else zemin.zemin_yap(self.zemin_adı, self.tohum, 1100, 900, adım))
        bitti("zemin")
        masa_ışık = VitrinMasası(zem, kam, self.ışık, engeller, gölgeler, kutu, *((2.0, 24, 10) if self.taslak else (1.0, 64, 28)))
        bitti("masanın ışığı")
        katmanlar = []
        for s, r in zip(self.kâğıtlar, ışınlar):
            yerel = [YerelEngel(e, s["R"], s["t"]) for e in engeller]
            ı = dataclasses.replace(self.ışık, yön=self.ışık.yön - s["dönme"], dolgu_yön=self.ışık.dolgu_yön - s["dönme"],
                                    merkez=tuple(s["R"].T @ (np.asarray(self.ışık.merkez, float) - s["t"])))
            kğt = s["kğt"]
            E, (Sk, St) = aydınlat(s["yüzey"].P, s["yüzey"].N, s["kam"].C, ı, yerel, s["kabartı"], 48,
                                   ((kğt.parlak, kğt.pürüzlülük), (0.042, 0.40)), gök=20, seyrek=2, parlak_seyrek=4, parlak_n=10)
            katmanlar.append(KâğıtKatmanı(r, s["doku"], kğt, s["yüzey"], E, Sk, St, K))
        bitti("kâğıtların ışığı")
        σ0, σ_ince, pad = mercek_ölçünleri(self.telefon, 0.0, K)
        masa = MasaKatmanı(zem, masa_ışık, ışın, self.zemin_dönmesi, katmanlar[0].p_mm, K)
        ışık = katmanları_işle(kam, masa, katmanlar, None, σ_ince, pad, K)
        bitti("kâğıt ve masa")
        z = ışın.z
        if self.nesneler:
            ortam = Ortam(self.ışık, **self.ortam)
            başka = {id(n): self.engeller + ([NesneGölgesi([m for m in self.nesneler if m is not n], *kutu)] if len(self.nesneler) > 1 else [])
                     for n in self.nesneler}
            r = NesneRessamı(kam, self.nesneler, self.ışık, lambda n: başka[id(n)], ortam, ışın)
            # görüntü iki kat büyük çekilip küçültüldüğü için eşyalara çoğu sahnede piksel başına bir örnek yeter
            k = self.eşya_örneği
            r.çiz(ışık, σ_ince if k == K else float(np.sqrt(max((σ0 * k) ** 2 - k * k / 12, 0.25))), pad, k)
            z = r.derinlik(z)
            bitti("eşyalar")
        ışık = netsizlik_uygula(ışık, kam, ışın, z, σ0, titreme_çekirdeği(üreteç(self.tohum, "titreme"), titreme), 0.0)
        renk = (karaisim_rengi(self.ışık.kelvin) + self.ışık.dolgu * karaisim_rengi(self.ışık.dolgu_kelvin)) / (1 + self.ışık.dolgu)
        Y = ışık[::8, ::8] @ np.array([0.2126, 0.7152, 0.0722], F)
        rgb, _ = algıla(ışık, self.telefon, isp, self.tohum, renk, float(np.percentile(Y, 95)))
        bitti("algılayıcı")
        return rgb


# ---------------------------------------------------------------- gölge desenleri

def _merkez(ışık, z, hedef):
    """z yüksekliğindeki düzlemde, hedefe düşen ışının geçtiği yer."""
    y, e = np.deg2rad(ışık.yön), np.deg2rad(ışık.yükseklik)
    return hedef[0] + z / np.tan(e) * np.cos(y), hedef[1] + z / np.tan(e) * np.sin(y)


def pencere_gölgesi(ışık, hedef=(0, 0), z=950.0, cam=(330, 400), bölme=(3, 3), göz=(1, 1), çıta=26.0, dönme=0.0, yatıklık=0.2):
    """Pencere kayıtlarının gölgesi: camların arası ve dışı karanlık. göz: ortası hedefe düşen cam."""
    n, a = 760, 4.0
    c = (np.arange(n) + 0.5 - n / 2) * a
    X, Y = np.meshgrid(c, -c)
    r = np.deg2rad(dönme)
    x, y = X * np.cos(r) + Y * np.sin(r), -X * np.sin(r) + Y * np.cos(r)
    x = x + yatıklık * y
    en, boy = cam[0] + çıta, cam[1] + çıta
    fx, fy = x / en + göz[0] + 0.5, y / boy + göz[1] + 0.5
    içi = (fx > 0) & (fy > 0) & (fx < bölme[0]) & (fy < bölme[1])
    kx, ky = np.abs(fx - np.floor(fx) - 0.5) * en, np.abs(fy - np.floor(fy) - 0.5) * boy
    m = 1 - (içi & (kx < cam[0] / 2) & (ky < cam[1] / 2)).astype(F)
    mx, my = _merkez(ışık, z, hedef)
    return Engel(z, m, a, mx - n * a / 2, my + n * a / 2)


def dal_gölgesi(ışık, rng, hedef=(0, 0), z=330.0, yön=200.0, uzunluk=420.0, yaprak=(30, 62), adet=13, örtme=0.92):
    """Pencere önündeki bir saksı bitkisinin dalı: kıvrık sap, iki yana dizilmiş sivri yapraklar."""
    n, a = 900, 1.0
    m = np.zeros((n, n), np.uint8)
    açı, p = np.deg2rad(yön), np.array([n / 2, n / 2]) - 0.5 * uzunluk * np.array([np.cos(np.deg2rad(yön)), -np.sin(np.deg2rad(yön))])
    kıvrım = rng.uniform(-0.09, 0.09)
    for i in range(adet):
        q = p + uzunluk / adet * np.array([np.cos(açı), -np.sin(açı)])
        cv2.line(m, tuple(int(v * 16) for v in p), tuple(int(v * 16) for v in q), 255, 3, cv2.LINE_AA, 4)
        açı += kıvrım + rng.normal(0, 0.05)
        b = rng.uniform(*yaprak) * (1.0 - 0.45 * i / adet)
        ya = açı + (1 if i % 2 else -1) * rng.uniform(0.6, 1.15)
        t = np.linspace(0, 1, 24)
        gen = b * rng.uniform(0.20, 0.27) * np.sin(np.pi * t ** 0.8) * (1 - 0.25 * t)
        eğ = rng.normal(0, 0.35)
        orta = np.stack([b * t * np.cos(ya + eğ * t), -b * t * np.sin(ya + eğ * t)], 1)
        nor = np.stack([np.sin(ya + eğ * t), np.cos(ya + eğ * t)], 1)
        k = np.vstack([orta + nor * gen[:, None], (orta - nor * gen[:, None])[::-1]]) + q
        cv2.fillPoly(m, [np.rint(k * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        p = q
    mx, my = _merkez(ışık, z, hedef)
    return Engel(z, m.astype(F) / 255 * örtme, a, mx - n * a / 2, my + n * a / 2)


# ---------------------------------------------------------------- ortak parçalar

def _baskı(b, tohum, **ek):
    return yazici.bas(b, YazıcıAyarı(**{**dict(dpi=600, yayılma=6, pürüz=5, yoğunluk=1.35, sıçrantı=4, bant=0.02), **ek}), None, 1200, tohum)


def _kağıt(b, tohum, tür="beyaz"):
    k = kagit.kâğıt_yap(b.en_mm, b.boy_mm, tür, tohum)
    k.pürüzlülük = 0.60
    return k


def _güneş(yön, yükseklik, dolgu=0.42, **ek):
    return IşıkAyarı(**{**dict(yön=yön, yükseklik=yükseklik, uzaklık=20000.0, boy=140.0, kelvin=4700.0, dolgu=dolgu, dolgu_kelvin=7000.0,
                               dolgu_eğim=0.22, dolgu_yön=yön), **ek})


def _isp(**ek):
    return ISPAyarı(**{**dict(iso=64, kare=4, poz=0.72, beyaz_ayarı=0.80, giderme=0.5, keskin=0.7, ton=0.45, yerel_ton=0.16, doygunluk=1.03,
                              parlama_sisi=0.010, kalite=93), **ek})


# ---------------------------------------------------------------- sahneler

def _ekran_resmi(yol):
    if not yol:
        return None
    resim = cv2.imread(str(yol), cv2.IMREAD_COLOR)
    if resim is None:
        raise SystemExit(f"ekran görüntüsü okunamadı: {yol}")
    return resim[..., ::-1]


def kahve_sahnesi(b, tohum, en, ekran=None, telefonlu=False, **ek):
    """Kâğıt ceviz masada; kupa üstünden yeni kalkmış, halkası yaprağın üstünde. Pencereden güneş."""
    ı = _güneş(128, 41)
    s = Sahne(en, dict(dikey=False, eğim=35, yön=264, dönme=-13, hedef=(30, -2, 0), uzaklık=690, odak_yeri=(0.46, 0.55)), ı,
              lambda r, e, h, a: zemin.ahşap(r, e, h, a, "ceviz", tahta=128, derz=0.0, budak_olasılığı=0.0), 78, tohum)
    s.ortam = dict(en=45, kayma=-15, alt=8, üst=62, bölme=(3, 3))   # pencerenin kenarı kahvenin yüzüne vurur
    d, k, y = _baskı(b, tohum), _kağıt(b, tohum), YüzeyAyarı(bükülme=5, bükülme_yönü=88, dalga=0.35, dalga_boyu=150, oynaklık=0.45,
                                                           kıvrımlar=[(315, 34, 22, 40), (45, 22, 13, 34)])
    r = üreteç(tohum, "vitrin", "kahve")
    hasar.kahve(k, d, y, r, 2.0, yer=(147, 262), tür="halka", yarıçap=36.4, dolgunluk=0.35)
    s.kâğıt_ekle(d, k, y)
    s.nesneler = [fincan((172, 84), 18, tohum=tohum), dolma_kalem((-146, -70), 84)]
    if telefonlu:
        s.nesneler.append(telefon_nesnesi((178, -72), -14, _ekran_resmi(ekran)))
        s.eşya_örneği = 1 if s.taslak else 2
    s.engeller = [pencere_gölgesi(ı, (30, -20), dönme=27), dal_gölgesi(ı, r, (-105, 90), yön=246)]
    return s.çek(_isp())


def masa_sahnesi(b, tohum, en, ekran=None, **ek):
    """Kahve sahnesi, sağ altta kâğıttan açılmış bilgisayarı çalıştıran telefonla birlikte."""
    return kahve_sahnesi(b, tohum, en, ekran, telefonlu=True)


def yırtık_sahnesi(b, tohum, en, **ek):
    """Sağ üst çeyreği yırtılmış kâğıt; kopan parça yanında, yırtık kenarları birbirine uyar."""
    ı = _güneş(142, 38, 0.42)
    s = Sahne(en, dict(dikey=False, eğim=30, yön=272, dönme=-7, hedef=(46, 6, 0), uzaklık=735, odak_yeri=(0.45, 0.50)), ı, "mese", 8, tohum)
    d, k, y = _baskı(b, tohum), _kağıt(b, tohum), YüzeyAyarı(bükülme=6, bükülme_yönü=92, dalga=0.4, dalga_boyu=170, oynaklık=0.5,
                                                           kıvrımlar=[(225, 30, 16, 36)])
    d2, k2 = yazici.BasılıDoku(d.geçirme.copy(), d.x0, d.y0, d.adım, d.ayar, d.merkez, d.tohum), _kağıt(b, tohum)
    y1 = b.yapraklar[1] if len(b.yapraklar) == 4 else None          # yırtık, yaprakların arasından geçsin
    yer = None if y1 is None else (y1.x0 / 100 - 2.3, (y1.y0 + y1.T * y1.adım) / 100 + 2.3)
    hasar.yırtık(k, d, y, üreteç(tohum, "vitrin", "yırtık"), 1.0, köşe=1, parça="ceyrek", yer=yer)
    hasar.yırtık(k2, d2, YüzeyAyarı(), üreteç(tohum, "vitrin", "yırtık"), 1.0, köşe=1, parça="ceyrek", kopan=True, yer=yer)
    s.kâğıt_ekle(d, k, y)
    s.kâğıt_ekle(d2, k2, YüzeyAyarı(bükülme=9, bükülme_yönü=70, dalga=0.5, dalga_boyu=120, oynaklık=0.5, kıvrımlar=[(238, 118, 16, 40)]),
                 dönme=-17, kayma=(62, 36), tohum=5)
    r = üreteç(tohum, "vitrin", "gölge")
    s.nesneler = [dolma_kalem((190, -150), 104, 20)]
    s.engeller = [pencere_gölgesi(ı, (45, 5), dönme=36, cam=(380, 420)), dal_gölgesi(ı, r, (-176, 96), yön=250)]
    return s.çek(_isp())


def telefon_sahnesi(b, tohum, en, ekran=None, **ek):
    """Kâğıdın yanında, ondan açılmış bilgisayarı çalıştıran telefon."""
    ı = _güneş(124, 43, 0.40)
    s = Sahne(en, dict(dikey=False, eğim=33, yön=268, dönme=-10, hedef=(52, -10, 0), uzaklık=655, odak_yeri=(0.62, 0.56)), ı, "koyu_keten", 12, tohum)
    s.ortam = dict(en=45, kayma=-8, üst=54, bölme=(3, 2))           # telefonun camında pencerenin bir köşesi
    s.eşya_örneği = 1 if s.taslak else 2                            # metal çerçevenin ince parıltısı basamaklanmasın
    d, k, y = _baskı(b, tohum), _kağıt(b, tohum), YüzeyAyarı(bükülme=5, bükülme_yönü=88, dalga=0.35, dalga_boyu=150, oynaklık=0.45,
                                                           kıvrımlar=[(135, 34, 20, 40)])
    s.kâğıt_ekle(d, k, y)
    r = üreteç(tohum, "vitrin", "telefon")
    s.nesneler = [telefon_nesnesi((158, -34), -13, _ekran_resmi(ekran))]
    s.engeller = [pencere_gölgesi(ı, (45, -10), dönme=24, cam=(370, 410)), dal_gölgesi(ı, r, (-120, 85), yön=248)]
    return s.çek(_isp())


VİTRİNLER = {"kahve": kahve_sahnesi, "masa": masa_sahnesi, "yirtik": yırtık_sahnesi, "telefon": telefon_sahnesi}


def ana(b, s):
    """benzet.py --vitrin AD"""
    ad = s["vitrin"]
    if ad not in VİTRİNLER:
        raise SystemExit(f"bilinmeyen vitrin: {ad} (seçenekler: {', '.join(VİTRİNLER)})")
    t = time.time()
    en = int(s.get("vitrin_en") or 2016)
    çarpan = 2 if s.get("ince", True) else 1                    # iki kat büyük çekilip küçültülür
    rgb = VİTRİNLER[ad](b, s["tohum"], en * çarpan, ekran=s.get("telefon_ekrani"))
    if çarpan > 1:
        rgb = cv2.resize(rgb, (rgb.shape[1] // çarpan, rgb.shape[0] // çarpan), interpolation=cv2.INTER_AREA)
    yol = Path(s["cikti"])
    if yol.suffix.lower() in (".jpg", ".jpeg"):
        yol.write_bytes(jpeg(rgb, int(s.get("kalite") or 90), "444"))
    else:
        cv2.imwrite(str(yol), rgb[..., ::-1])
    print(f"{yol}  {rgb.shape[1]}x{rgb.shape[0]}  {time.time() - t:.0f} s")
