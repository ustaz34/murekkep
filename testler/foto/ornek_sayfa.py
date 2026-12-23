#!/usr/bin/env python3
"""Geliştirme için örnek A4 baskısı üretir: 2 x 2 yaprak, belgeler/yaprak.md'deki kurala göre.

Bu, yaprak biçiminin JavaScript'teki yazıcıdan bağımsız ikinci bir uygulamasıdır: künye,
maske, Reed-Solomon ve eşlik yaprağı eksiksizdir. Bir okuyucu bu sayfadan çıkan fotoğrafı
okuyabiliyorsa tarif iki kişi tarafından aynı biçimde anlaşılmış demektir.

    python ornek_sayfa.py ornek.json --tohum 1
    python ornek_sayfa.py ornek.baski --veri kitap.bin --resim yok
"""

import argparse
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

from benzetim import baski  # noqa: E402
from benzetim.baski import PUL, VERİ, Yaprak  # noqa: E402

ADIM = 28

# ---------------------------------------------------------------- GF(256) ve Reed-Solomon

ÜST = np.zeros(512, np.int32)
LOG = np.zeros(256, np.int32)
_x = 1
for _i in range(255):
    ÜST[_i] = _x
    LOG[_x] = _i
    _x <<= 1
    if _x & 256:
        _x ^= 0x11D
ÜST[255:510] = ÜST[:255]


def çarp(a, b):
    a, b = np.asarray(a, np.int32), np.asarray(b, np.int32)
    return np.where((a == 0) | (b == 0), 0, ÜST[LOG[a] + LOG[b]])


def üreteç_çokterim(p):
    g = np.array([1], np.int32)
    for i in range(p):
        yeni = np.zeros(len(g) + 1, np.int32)
        yeni[:-1] ^= g
        yeni[1:] ^= çarp(g, ÜST[i])
        g = yeni
    return g


def onarım(veri, p):
    """veri: (öbek, k) bayt -> (öbek, p) onarım baytı. İlk bayt en yüksek derecelidir."""
    veri = np.asarray(veri, np.int32)
    g = üreteç_çokterim(p)[1:]
    kalan = np.zeros((veri.shape[0], p), np.int32)
    for i in range(veri.shape[1]):
        baş = veri[:, i] ^ kalan[:, 0]
        kalan = np.concatenate([kalan[:, 1:], np.zeros((len(kalan), 1), np.int32)], 1)
        kalan ^= çarp(baş[:, None], g[None])
    return kalan.astype(np.uint8)


# ---------------------------------------------------------------- yaprak

def maske(adet):
    s = 1206
    m = np.empty(adet, np.uint8)
    for i in range(adet):
        s = (s * 1103515245 + 12345) & 0x7FFFFFFF
        m[i] = (s >> 16) & 255
    return m


def sığa(m, n, p=64):
    """(veri gözesi sayısı, öbek sayısı, yaprağın taşıdığı bayt)"""
    N = int((Yaprak(0, 0, ADIM, m, n).türler() == VERİ).sum())
    B = ((N - 512) // 8) // 255
    return N, B, B * (255 - p)


def yaprak_bitleri(parça, künye, m, n, p=64):
    """k·B baytlık parça ve 16 baytlık künye -> (T, S) boyunda 0/1 göze dizisi."""
    y = Yaprak(0, 0, ADIM, m, n)
    tür = y.türler()
    N, B, k = sığa(m, n, p)
    veri = np.frombuffer(parça, np.uint8).reshape(255 - p, B).T
    sözcük = np.concatenate([veri, onarım(veri, p)], 1)
    gövde = np.zeros((N - 512 + 7) // 8 + 1, np.uint8)
    gövde[:255 * B] = sözcük.T.reshape(-1)
    gövde ^= maske(len(gövde))
    kb = np.frombuffer(künye, np.uint8)[None]
    künye64 = np.concatenate([kb, onarım(kb, 48)], 1)[0]
    kbit = np.unpackbits(künye64, bitorder="little")
    gbit = np.unpackbits(gövde, bitorder="little")
    q = N // 512
    dizi = np.zeros(N, np.uint8)
    künye_yeri = np.zeros(N, bool)
    künye_yeri[np.arange(512) * q] = True
    dizi[künye_yeri] = kbit
    dizi[~künye_yeri] = gbit[:N - 512]
    göze = np.zeros((y.T, y.S), np.uint8)
    göze[tür == VERİ] = dizi  # satır satır, soldan sağa
    return göze


def yapraklara_böl(veri, D=3, E=1, m=12, n=16, p=64, tür=1):
    """Veriyi D yaprağa böler, E eşlik yaprağı ekler; her biri için göze dizisi döndürür."""
    _, B, k = sığa(m, n, p)
    if len(veri) > D * k:
        raise ValueError(f"veri {len(veri)} bayt, {D} yaprağa en çok {D * k} sığar")
    dolu = np.frombuffer(veri.ljust(D * k, b"\0"), np.uint8).reshape(D, k)
    parçalar = [d.tobytes() for d in dolu]
    if E > 0:
        parçalar.append(np.bitwise_xor.reduce(dolu, 0).tobytes())
    if E > 1:
        t = np.zeros(k, np.int32)
        for i in range(D):
            t ^= çarp(dolu[i], ÜST[i])
        parçalar.append(t.astype(np.uint8).tobytes())
    çıkan = []
    for i, parça in enumerate(parçalar):
        künye = bytes([0x4D, 0xDC, 1, tür, i, D, E, p]) + struct.pack("<II", len(veri), zlib.crc32(veri))
        çıkan.append(yaprak_bitleri(parça, künye, m, n, p))
    return çıkan


def damla_dök(göze, y, koyuluk):
    """Göze dizisini damlalara çevirir. koyuluk(x_mm, y_mm) -> 0..255."""
    tür = y.türler()
    damlalar = []
    a = y.adım
    for sx, sy in ((7.5, 7.5), (y.S - 7.5, 7.5), (7.5, y.T - 7.5), (y.S - 7.5, y.T - 7.5)):
        X, Y = round(y.x0 + sx * a), round(y.y0 + sy * a)
        damlalar += [(X, Y, round(15 * a)), (X, Y, -round(75 * a / 7)), (X, Y, round(45 * a / 7))]
    for j in range(y.n + 1):
        for i in range(y.m + 1):
            if i in (0, y.m) and j in (0, y.n):
                continue
            damlalar.append((round(y.x0 + (2.5 + 28 * i) * a), round(y.y0 + (2.5 + 28 * j) * a), round(3 * a)))
    r, c = np.nonzero((göze == 1) & (tür == VERİ))
    X, Y = y.x0 + (c + 0.5) * a, y.y0 + (r + 0.5) * a
    k = np.clip(koyuluk(X / 100, Y / 100), 0, 255)
    çap = (18 + np.floor(17 * k / 255)) * a / 28
    veri = np.stack([np.rint(X), np.rint(Y), np.rint(çap)], 1).astype(np.int32)
    return np.concatenate([np.array(damlalar, np.int32), veri])


# ---------------------------------------------------------------- resim: suya düşen mürekkep damlası

def damla_resmi(x, y, en=210.0, boy=297.0):
    """Kâğıdın her yerindeki koyuluk (0..255): düşen bir mürekkep damlası ve suda açılan halkalar."""
    X, Y = (x - en / 2) / 100, (y - boy * 0.40) / 100
    # gök: yukarıda koyu, ufka doğru açılan; ince bulut kuşakları
    ufuk = 0.42
    gök = 0.80 - 0.62 * np.clip((Y + 1.2) / (1.2 + ufuk), 0, 1) ** 0.9
    gök += 0.05 * np.sin(9 * Y + 1.6 * np.sin(2.1 * X + 0.6)) * np.clip(-Y, 0, 1)
    # ay: damlanın arkasında geniş, parlak bir daire
    ay = np.hypot(X, Y + 0.12)
    gök = np.where(ay < 0.66, 0.05 + 0.10 * (ay / 0.66) ** 4, gök - 0.16 * np.exp(-(ay - 0.66) * 5))
    # su: perspektifte halkalar
    d = np.maximum(Y - ufuk, 1e-3)
    uz = 0.55 / (d + 0.10)
    r = np.hypot(X * uz, (uz - 0.55 / (0.62 + 0.10)) * 1.9)
    dalga = np.cos(r * 17.0) * np.exp(-r * 0.62)
    su = 0.50 + 0.42 * dalga + 0.22 * np.clip(d, 0, 1.2) - 0.36 * np.exp(-(X / 0.26) ** 2) * (0.6 + 0.4 * np.cos(38 * d))
    s = np.where(Y > ufuk, su, gök)
    s = np.where(np.abs(Y - ufuk) < 0.006, 0.95, s)
    # damla: altı küre, üstü sivrilen
    t = np.clip((Y + 0.62) / 0.86, 0, 1)
    yarı = 0.245 * np.sqrt(np.clip(1 - ((t - 0.70) / 0.30) ** 2, 0, 1)) * (t >= 0.70) + \
        0.245 * np.sin(np.clip(t / 0.70, 0, 1) * np.pi / 2) ** 1.75 * (t < 0.70)
    iç = (np.abs(X) < yarı) & (t > 0) & (t < 1)
    u = X / np.maximum(yarı, 1e-3)
    gövde = 0.97 - 0.25 * np.clip(u, 0, 1) ** 3 - 0.10 * t
    parıltı = np.exp(-(((X + 0.095) / 0.030) ** 2 + ((Y - 0.00) / 0.105) ** 2))
    gövde = gövde - 1.0 * parıltı - 0.30 * np.exp(-(((X - 0.10) / 0.05) ** 2 + ((Y - 0.12) / 0.04) ** 2))
    s = np.where(iç, gövde, s)
    return np.clip(s, 0, 1) * 255


RESİMLER = {
    "damla": damla_resmi,
    "duz": lambda x, y: np.full(np.shape(x), 128.0),
    "acik": lambda x, y: np.zeros(np.shape(x)),
    "koyu": lambda x, y: np.full(np.shape(x), 255.0),
    "rampa": lambda x, y: 255.0 * np.asarray(x) / 210.0,
}


def a4(tohum=1, resim="damla", veri=None, m=12, n=16):
    """Örnek A4 sayfayı kurar; (en, boy, damlalar, yapraklar) döndürür."""
    en, boy = 21000, 29700
    if veri is None:
        veri = np.random.default_rng(tohum).integers(0, 256, 3 * sığa(m, n)[2] - 137, np.uint8).tobytes()
    gözeler = yapraklara_böl(veri, 3, 1, m, n)
    S, T = (28 * m + 5) * ADIM, (28 * n + 5) * ADIM
    ara = 12 * ADIM
    kx, ky = (en - 2 * S - ara) // 2, 1500
    damlalar, yapraklar = [], []
    for i, g in enumerate(gözeler):
        y = Yaprak(kx + (i % 2) * (S + ara), ky + (i // 2) * (T + ara), ADIM, m, n)
        damlalar.append(damla_dök(g, y, RESİMLER[resim]))
        yapraklar.append(y)
    return en, boy, np.concatenate(damlalar), yapraklar


def ana():
    a = argparse.ArgumentParser(description="Örnek A4 baskısı üretir.")
    a.add_argument("cikti", help=".json ya da .baski")
    a.add_argument("--tohum", type=int, default=1)
    a.add_argument("--resim", choices=sorted(RESİMLER), default="damla")
    a.add_argument("--veri", help="yapraklara yazılacak dosya (verilmezse rastgele)")
    s = a.parse_args()
    veri = Path(s.veri).read_bytes() if s.veri else None
    en, boy, damlalar, yapraklar = a4(s.tohum, s.resim, veri)
    baski.kaydet(s.cikti, en, boy, damlalar, yapraklar if s.cikti.endswith(".json") else None)
    print(f"{s.cikti}: {len(damlalar)} damla, {len(yapraklar)} yaprak")


if __name__ == "__main__":
    ana()
