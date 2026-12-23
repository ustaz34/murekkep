"""Baskı dosyaları: kâğıda düşecek damlaların listesi.

JSON biçimi:
    {"en": 21000, "boy": 29700, "damlalar": [[x, y, çap], ...]}

en, boy, x, y, çap 1/100 mm'dir. (x, y) damlanın merkezidir; sıfır noktası kâğıdın sol üst
köşesi, y aşağı doğrudur. Çap eksi ise damla kâğıt rengindedir ve kendinden öncekilerin üstünü
örter; sıra bu yüzden önemlidir. İsteğe bağlı "yapraklar" anahtarı
([{"x0", "y0", "adim", "m", "n"}, ...]; x0, y0 ızgaranın sol üst köşesi) verilmezse yapraklar
gözlerinden bulunur.

İkili biçim (.baski), hepsi küçük uçlu:
    "MBSK" | u32 en | u32 boy | u32 damla sayısı | damla başına i16 x, i16 y, i16 çap
"""

import json
import struct
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

BÜYÜ = b"MBSK"

VERİ, GÖZ, PUL = 0, 1, 2


@dataclass
class Yaprak:
    """Kâğıttaki bir yaprağın yeri (1/100 mm) ve üzerindeki gerçek bitler."""

    x0: float
    y0: float
    adım: float
    m: int
    n: int
    bitler: np.ndarray = field(default=None, repr=False)

    @property
    def S(self):
        return 28 * self.m + 5

    @property
    def T(self):
        return 28 * self.n + 5

    def yer(self, sütun, satır):
        """Göze konumu -> kâğıtta mm. Tam sayı + 0,5 gözenin ortasıdır."""
        return ((self.x0 + np.asarray(sütun, float) * self.adım) / 100,
                (self.y0 + np.asarray(satır, float) * self.adım) / 100)

    def köşeler(self):
        """Izgaranın dört köşesi, mm: sol üst, sağ üst, sağ alt, sol alt."""
        x, y = self.yer([0, self.S, self.S, 0], [0, 0, self.T, self.T])
        return np.stack([x, y], 1)

    def gözler(self):
        """Dört gözün merkezi, mm: sol üst, sağ üst, sağ alt, sol alt."""
        S, T = self.S, self.T
        x, y = self.yer([7.5, S - 7.5, S - 7.5, 7.5], [7.5, 7.5, T - 7.5, T - 7.5])
        return np.stack([x, y], 1)

    def pullar(self):
        """Pul merkezleri, mm; (n+1, m+1, 2). Köşelerdeki dördü (göz olan yerler) NaN'dır."""
        i, j = np.meshgrid(np.arange(self.m + 1), np.arange(self.n + 1))
        x, y = self.yer(2.5 + 28 * i, 2.5 + 28 * j)
        p = np.stack([x, y], -1)
        p[0, 0] = p[0, -1] = p[-1, 0] = p[-1, -1] = np.nan
        return p

    def türler(self):
        """Her gözenin türü: VERİ, GÖZ ya da PUL; (T, S)."""
        t = np.full((self.T, self.S), VERİ, np.uint8)
        for j in range(self.n + 1):
            for i in range(self.m + 1):
                t[28 * j:28 * j + 5, 28 * i:28 * i + 5] = PUL
        for y in (slice(0, 16), slice(self.T - 16, self.T)):
            for x in (slice(0, 16), slice(self.S - 16, self.S)):
                t[y, x] = GÖZ
        return t


@dataclass
class Baskı:
    en: int
    boy: int
    damlalar: np.ndarray
    yapraklar: list
    ad: str = ""

    @property
    def en_mm(self):
        return self.en / 100

    @property
    def boy_mm(self):
        return self.boy / 100


def yükle(yol):
    """Baskı dosyasını okur; biçimi içeriğinden anlar."""
    yol = Path(yol)
    ham = yol.read_bytes()
    bilgi = None
    if ham[:4] == BÜYÜ:
        en, boy, adet = struct.unpack_from("<3I", ham, 4)
        damlalar = np.frombuffer(ham, "<i2", adet * 3, 16).reshape(-1, 3).astype(np.int32)
    else:
        d = json.loads(ham)
        en, boy = d["en"], d["boy"]
        damlalar = np.asarray(d["damlalar"], np.float64).reshape(-1, 3)
        damlalar = np.rint(damlalar).astype(np.int32)
        bilgi = d.get("yapraklar")
    return kur(en, boy, damlalar, bilgi, yol.stem)


def kur(en, boy, damlalar, bilgi=None, ad=""):
    """Damlalardan Baskı nesnesi kurar, yaprakları bulur, gerçek bitleri çıkarır."""
    damlalar = np.asarray(damlalar, np.int32).reshape(-1, 3)
    if bilgi:
        try:
            yapraklar = [Yaprak(y["x0"], y["y0"], y.get("adim", 28), y["m"], y["n"]) for y in bilgi]
        except (KeyError, TypeError):
            yapraklar = yaprakları_bul(damlalar)
    else:
        yapraklar = yaprakları_bul(damlalar)
    for y in yapraklar:
        y.bitler = bitleri_çıkar(y, damlalar)
    return Baskı(int(en), int(boy), damlalar, yapraklar, ad)


def kaydet(yol, en, boy, damlalar, yapraklar=None):
    """Uzantı .json ise JSON, değilse ikili biçimde yazar."""
    yol = Path(yol)
    damlalar = np.asarray(damlalar, np.int32).reshape(-1, 3)
    if yol.suffix == ".json":
        d = {"en": int(en), "boy": int(boy), "damlalar": damlalar.tolist()}
        if yapraklar:
            d["yapraklar"] = [{"x0": y.x0, "y0": y.y0, "adim": y.adım, "m": y.m, "n": y.n} for y in yapraklar]
        yol.write_text(json.dumps(d, separators=(",", ":")), encoding="utf-8")
    else:
        yol.write_bytes(BÜYÜ + struct.pack("<3I", en, boy, len(damlalar)) + damlalar.astype("<i2").tobytes())


def yaprakları_bul(damlalar):
    """Gözlerin (iç içe 15 : 75/7 : 45/7 göze çaplı daireler) yerinden yaprakları çıkarır."""
    adaylar = {}
    for x, y, ç in damlalar[damlalar[:, 2] < 0]:
        adaylar[(int(x), int(y))] = -int(ç)
    if not adaylar:
        return []
    # her aday merkezde, eksi dairenin 7/5'i kadar bir siyah daire de olmalı
    iri = damlalar[damlalar[:, 2] > 0]
    iri = iri[iri[:, 2] >= min(adaylar.values())]
    gözler = []
    for (x, y), ç in adaylar.items():
        yakın = iri[(np.abs(iri[:, 0] - x) <= 1) & (np.abs(iri[:, 1] - y) <= 1)]
        if len(yakın) and abs(yakın[:, 2].max() / ç - 1.4) < 0.03:
            gözler.append((x, y, yakın[:, 2].max() / 15))
    gözler.sort(key=lambda g: (g[1], g[0]))
    kalan = list(gözler)
    yapraklar = []

    def eş(k, yön):
        """k gözüyle aynı hizada, yaprak kenarı kadar uzakta olan en yakın göz."""
        en_iyi = None
        for g in kalan:
            if g is k or abs(g[2] - k[2]) > 0.02 * k[2]:
                continue
            u, d = (g[0] - k[0], g[1] - k[1]) if yön == 0 else (g[1] - k[1], g[0] - k[0])
            if u <= 0 or abs(d) > 1:
                continue
            kaç = (u / k[2] + 10) / 28
            if abs(kaç - round(kaç)) < 0.02 and (en_iyi is None or u < en_iyi[1]):
                en_iyi = (g, u, round(kaç))
        return en_iyi

    while kalan:
        k = kalan[0]
        sağ, alt = eş(k, 0), eş(k, 1)
        if sağ and alt:
            dördüncü = [g for g in kalan if abs(g[0] - sağ[0][0]) <= 1 and abs(g[1] - alt[0][1]) <= 1]
            if dördüncü:
                yapraklar.append(Yaprak(k[0] - 7.5 * k[2], k[1] - 7.5 * k[2], k[2], sağ[2], alt[2]))
                for g in (sağ[0], alt[0], dördüncü[0]):
                    kalan.remove(g)
        kalan.pop(0)
    return yapraklar


def bitleri_çıkar(y, damlalar):
    """Yaprağın her gözesinde ortalanmış bir damla var mı? (T, S) boyunda 0/1."""
    b = np.zeros((y.T, y.S), np.uint8)
    d = damlalar[(damlalar[:, 2] > 0) & (damlalar[:, 2] < 2 * y.adım)]
    sx = (d[:, 0] - y.x0) / y.adım
    sy = (d[:, 1] - y.y0) / y.adım
    iç = (sx > 0) & (sy > 0) & (sx < y.S) & (sy < y.T)
    sx, sy = sx[iç], sy[iç]
    c, r = np.floor(sx).astype(int), np.floor(sy).astype(int)
    orta = (np.abs(sx - c - 0.5) < 0.2) & (np.abs(sy - r - 0.5) < 0.2)
    b[r[orta], c[orta]] = 1
    return b
