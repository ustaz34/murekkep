#!/usr/bin/env python3
"""Fotoğraf benzeticisinin sınamaları: python sinama.py [-v]

Hepsi örnek sayfayla çalışır; projenin başka hiçbir dosyasına gerek duymaz.
"""

import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))

import benzet  # noqa: E402
import ornek_sayfa  # noqa: E402
from benzetim import araclar, baski, ekran, onayar, yazici  # noqa: E402
from benzetim.araclar import F, ızgara_aç, üreteç  # noqa: E402
from benzetim.kamera import TELEFONLAR, Kamera  # noqa: E402
from benzetim.sahne import çek  # noqa: E402
from benzetim.yuzey import Yüzey, YüzeyAyarı  # noqa: E402

ÜS, LOG = [0] * 510, [0] * 256
x = 1
for i in range(255):
    ÜS[i] = ÜS[i + 255] = x
    LOG[x] = i
    x = x << 1 ^ (0x11D if x & 0x80 else 0)


def sendromlar(sözcük, p):
    """Reed-Solomon sözcüğünün α^0 .. α^(p-1) noktalarındaki değerleri; hatasız sözcükte hepsi 0."""
    s = []
    for i in range(p):
        d = 0
        for b in sözcük:
            d = (ÜS[LOG[d] + i] if d else 0) ^ int(b)
        s.append(d)
    return s


class SayfaSınaması(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.en, cls.boy, cls.damlalar, cls.yapraklar = ornek_sayfa.a4(1)
        cls.b = baski.kur(cls.en, cls.boy, cls.damlalar)

    def test_yapraklar_bulunur(self):
        self.assertEqual([(y.m, y.n) for y in self.b.yapraklar], [(ornek_sayfa.M, ornek_sayfa.N)] * 4)

    def test_bicimler(self):
        """JSON ve ikili dosya aynı baskıyı verir."""
        with tempfile.TemporaryDirectory() as d:
            for ad in ("a.json", "a.baski"):
                baski.kaydet(Path(d) / ad, self.en, self.boy, self.damlalar)
                q = baski.yükle(Path(d) / ad)
                np.testing.assert_array_equal(q.damlalar, self.b.damlalar)
                self.assertEqual(len(q.yapraklar), 4)

    def test_kunye_ve_govde(self):
        """Örnek sayfa belgeler/yaprak.md'deki kurala uyar: künye, onarım baytları, eşlik yaprağı."""
        parçalar = []
        for no, y in enumerate(self.b.yapraklar):
            dizi = y.bitler[y.türler() == baski.VERİ]
            N, q = len(dizi), len(dizi) // 512
            self.assertEqual(N, 242301)
            k = np.zeros(N, bool)
            k[np.arange(512) * q] = True
            künye = np.packbits(dizi[k], bitorder="little")
            self.assertEqual(bytes(künye[:2]), b"\x4d\xdc")
            self.assertEqual(int(künye[4]), no)
            self.assertEqual(max(sendromlar(künye, 48)), 0)
            gövde = np.packbits(dizi[~k], bitorder="little")
            s = 1206
            for i in range(len(gövde)):
                s = (s * 1103515245 + 12345) % 2 ** 31
                gövde[i] ^= s // 65536 % 256
            B = ((N - 512) // 8) // 255
            öbekler = gövde[:255 * B].reshape(255, B)
            for j in (0, B // 2, B - 1):
                self.assertEqual(max(sendromlar(öbekler[:, j], ornek_sayfa.P)), 0)
            parçalar.append(öbekler[:255 - ornek_sayfa.P].copy())
        np.testing.assert_array_equal(parçalar[0] ^ parçalar[1] ^ parçalar[2], parçalar[3])


class ParçaSınaması(unittest.TestCase):
    def test_izgara_ac(self):
        """Sıklaştırılan koordinat haritası yerleri tam verir."""
        for adım, pay, K, w in ((8, 3, 2, 640), (16, 2, 3, 500), (8, 3, 4, 333)):
            X, Y = np.meshgrid((np.arange(w // adım + 2 * pay + 1) - pay + 0.5) * adım, (np.arange(40 + 2 * pay) - pay + 0.5) * adım)
            q = ızgara_aç(np.dstack([X, Y]).astype(F), adım * K, pay, -4 * K, 200 * K, w * K)
            self.assertLess(np.abs(q[..., 0] - (np.arange(w * K) + 0.5) / K).max(), 1e-3)
            self.assertLess(np.abs(q[..., 1] - ((np.arange(-4 * K, 200 * K) + 0.5) / K)[:, None]).max(), 1e-3)

    def test_kamera_tersinir(self):
        """Izdüşüm ile ışın birbirinin tersidir (mercek bozulmasıyla birlikte)."""
        k = Kamera(TELEFONLAR["12mp"], eğim=25, yön=200, dönme=12, k1=0.02, k2=-0.01)
        k.çerçevele([[-105, -148, 0], [105, -148, 0], [105, 148, 0], [-105, 148, 0]])
        P = np.stack([*np.meshgrid(np.linspace(-100, 100, 9), np.linspace(-140, 140, 9)), np.full((9, 9), 3.0)], -1)
        p, _ = k.izdüşür(P)
        D = k.ışınlar(p[..., 0], p[..., 1])
        t = (3.0 - k.C[2]) / D[..., 2]
        self.assertLess(np.abs(k.C + D * t[..., None] - P).max(), 1e-3)

    def test_yuzey_uzamaz(self):
        """Bükülen kâğıt uzamaz: komşu noktaların arası kâğıttaki aralıkla aynıdır."""
        y = Yüzey(210, 297, YüzeyAyarı(bükülme=40, bükülme_yönü=70, dalga=1.5, kıvrımlar=[(45, 30, 40, 40)]), 3)
        P = y.P[60:-60, 60:-60]
        for eksen in (0, 1):
            d = np.linalg.norm(np.diff(P, axis=eksen), axis=-1) / y.g
            self.assertLess(np.abs(np.percentile(d, [2, 98]) - 1).max(), 0.02)

    def test_damla_kazanci(self):
        """Basılan damla ölçüsünden biraz büyüktür, ama komşusuna taşacak kadar değil."""
        adım, çap = 220, 22
        ızgara = [[2000 + i * adım, 2000 + j * adım, çap] for i in range(8) for j in range(8)]
        b = baski.kur(21000, 29700, ızgara)
        for tür in ("lazer", "puskurtme"):
            a = yazici.YazıcıAyarı(tür=tür, dpi=600, sıçrantı=0)
            d = yazici.bas(b, a, (18.0, 18.0, 26.0, 26.0), 1200, 1)
            koyu = 1 - d.geçirme[: int(23 / d.adım), : int(23 / d.adım)].astype(float) / 255
            alan = koyu.sum() * d.adım ** 2 / 64
            self.assertGreater(alan / (np.pi / 4 * 0.22 ** 2), 0.85, tür)
            self.assertLess(alan / (np.pi / 4 * 0.22 ** 2), 2.3, tür)

    def test_uretec(self):
        """Etiketli üreteçler birbirinden bağımsız ve yinelenebilirdir."""
        a, b, c = (üreteç(5, e).random(4) for e in ("x", "x", "y"))
        np.testing.assert_array_equal(a, b)
        self.assertFalse(np.allclose(a, c))

    def test_isik_rengi(self):
        """Karacisim ışığı: 6500 K beyaza yakın, ampul turuncu, açık gök mavi."""
        np.testing.assert_allclose(araclar.karaisim_rengi(6500), [1, 1, 1], atol=0.08)
        ampul, gök = araclar.karaisim_rengi(2700), araclar.karaisim_rengi(10000)
        self.assertTrue(ampul[0] > 1.7 and ampul[2] < 0.35, ampul)
        self.assertTrue(gök[0] < 0.95 and gök[2] > 1.2, gök)

    def test_ayarlar(self):
        """Her ön ayar çekilebilir; komut satırından değişen ayar yerini bulur."""
        for ad in onayar.ADLAR + ("ekran",):
            for t in range(20):
                benzet.ayarla(ad, t, {})
        a = benzet.ayarla("olagan", 3, {"ayar": ["isik.yukseklik=21", "ışık.telefon_gölgesi=hayır", "kaciklik=0.01,-0.02"], "hasar": "kahve,yirtik:1.5"})
        self.assertEqual((a.ışık.yükseklik, a.ışık.telefon_gölgesi, a.kaçıklık), (21.0, False, (0.01, -0.02)))
        self.assertEqual(a.hasarlar, [("kahve", 1.0), ("yirtik", 1.5)])
        with self.assertRaises(SystemExit):
            benzet.ayarla("olagan", 3, {"ayar": ["isik.olmayan=1"]})


class FotoğrafSınaması(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        en, boy, damlalar, _ = ornek_sayfa.a4(1)
        cls.b = baski.kur(en, boy, damlalar)

    def test_ayni_tohum_ayni_fotograf(self):
        a = benzet.ayarla("olagan", 5, {"telefon": "1080p", "hasar": "kahve"})
        f, g = çek(self.b, a, 5, kâhin=False), çek(self.b, benzet.ayarla("olagan", 5, {"telefon": "1080p", "hasar": "kahve"}), 5, kâhin=False)
        np.testing.assert_array_equal(f.rgb, g.rgb)

    def test_gercek_yerler(self):
        """Dökümdeki pul yerlerinde gerçekten koyu bir nokta ve çevresinde boşluk var; dört yönde de."""
        for yön in range(4):
            a = benzet.ayarla("olagan", 4, {"telefon": "1080p", "hasar": "yok"})
            a.çevirme = yön
            f = çek(self.b, a, 4, kâhin=False)
            self.assertEqual(f.rgb.shape[:2], (f.bilgi["boy"], f.bilgi["en"]))
            Y = cv2.GaussianBlur(cv2.cvtColor(f.rgb, cv2.COLOR_RGB2GRAY), (0, 0), 0.8).astype(float)
            doğru = say = 0
            for y in f.bilgi["yapraklar"]:
                r = 2.15 * y["göze_px"][0]
                for p in (p for s in y["pullar"] for p in s):
                    if p[0] is None or not (9 < p[0] < f.bilgi["en"] - 9 and 9 < p[1] < f.bilgi["boy"] - 9):
                        continue
                    orta = Y[int(p[1]), int(p[0])]
                    çevre = np.mean([Y[int(p[1] + r * np.sin(t)), int(p[0] + r * np.cos(t))] for t in np.arange(8) * np.pi / 4])
                    say += 1
                    doğru += orta < çevre - 15
            self.assertGreater(say, 100)
            self.assertGreater(doğru / say, 0.985, f"çevirme {yön}")

    def test_kolay_okunur(self):
        f = çek(self.b, benzet.ayarla("kolay", 2, {"telefon": "12mp"}), 2)
        self.assertEqual([k["ham"]["okunur"] for k in f.bilgi["kâhin"]], [True] * 4)

    def test_ekran(self):
        """Ekranda gösterilen küçük (6 x 8) yaprak okunur; ekrana sığmayan yaprak açıkça geri çevrilir."""
        en, boy, damlalar, _ = ornek_sayfa.a4(1, m=6, n=8, p=48, tek=True)
        b = baski.kur(en, boy, damlalar)
        f = ekran.ekran_çek(b, ekran.EkranAyarı(ekran="monitor_1440", ölçek=3, telefon="4k", eğim=3), 1, K=2)
        self.assertTrue(f.bilgi["kâhin"][0]["ham"]["okunur"])
        with self.assertRaisesRegex(ValueError, "sığmıyor"):
            ekran.ekran_çek(self.b, ekran.EkranAyarı(ekran="monitor_1440", ölçek=3, telefon="4k"), 1, K=2)

    def test_komut_satiri(self):
        """Toplu çekim: fotoğraf + döküm, dökümdeki boy dosyadakiyle aynı."""
        with tempfile.TemporaryDirectory() as d:
            baski.kaydet(Path(d) / "s.baski", self.b.en, self.b.boy, self.b.damlalar)
            benzet.ana([f"{d}/s.baski", f"{d}/f", "--toplu", "1", "--on-ayar", "olagan", "--telefon", "1080p", "--bicim", "ppm", "--kahinsiz"])
            k = json.loads((Path(d) / "f/dokum.json").read_text(encoding="utf-8"))["fotograflar"][0]
            ham = (Path(d) / "f" / k["dosya"]).read_bytes()
            self.assertTrue(ham.startswith(b"P6\n%d %d\n255\n" % (k["en"], k["boy"])))
            self.assertEqual(len(k["yapraklar"]), 4)

    def test_vitrin(self):
        """Tanıtım sahnesi komut satırından çekilir; telefonda verilen ekran görünür."""
        with tempfile.TemporaryDirectory() as d:
            baski.kaydet(Path(d) / "s.baski", self.b.en, self.b.boy, self.b.damlalar)
            cv2.imwrite(f"{d}/ekran.png", np.full((780, 390, 3), (20, 20, 230), np.uint8))
            benzet.ana([f"{d}/s.baski", f"{d}/v.png", "--vitrin", "masa", "--vitrin-en", "320", "--telefon-ekrani", f"{d}/ekran.png"])
            r = cv2.imread(f"{d}/v.png")
        self.assertEqual(r.shape, (240, 320, 3))
        m, y, k = (r[..., i].astype(int) for i in range(3))
        kırmızı = np.argwhere((k > 120) & (k > 2 * y) & (k > 2 * m))
        self.assertGreater(len(kırmızı), 1500)                      # telefon karenin %3-4'ünü kaplar
        self.assertTrue(np.all(np.abs(kırmızı.mean(0) - (135, 270)) < 12), kırmızı.mean(0))
        self.assertGreater(np.median(r[60:200, 90:200]), 120)       # ortada aydınlık kâğıt


if __name__ == "__main__":
    benzet.bellek_ayarı()
    cv2.setNumThreads(2)
    unittest.main()
