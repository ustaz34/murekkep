"""Kâğıdın kenarını tutan parmak (başparmak): kâğıda da kameraya da engel."""

import cv2
import numpy as np

from .araclar import F, bulut, karaisim_rengi, onaltılık, örnekle, yumuşak_basamak

# renk kartlarındaki iki ten örneğinin (açık: 194, 150, 130; koyu: 115, 82, 68) oranlarına uygun
TENLER = ("#dbb09a", "#c79a83", "#ab7f69", "#7f5a49", "#e2c0ad")


class Parmak:
    """Uç bölümü kâğıdın içine uzanan, yuvarlak kesitli bir başparmak; dünya düzleminde kurulur."""

    def __init__(self, kamera, yüzey, ışık, rng, güç=1.0):
        self.a = a = 0.15
        en, boy = yüzey.en, yüzey.boy
        girinti = rng.uniform(13, 24) * (0.7 + 0.45 * güç)
        # uç noktası ve parmağın geldiği yön (dışarıdan içeri). Elin geri kalanı çizilmez, bu yüzden
        # parmağın kökü karenin dışında kalan bir kenar seçilir.
        en_iyi = None
        for kenar in rng.permutation(4):
            t = rng.uniform(0.18, 0.82)
            uç, açı = (((-en / 2 + girinti, boy * (0.5 - t)), 180.0), ((en / 2 - girinti, boy * (0.5 - t)), 0.0),
                       ((en * (t - 0.5), -boy / 2 + girinti), 270.0), ((en * (t - 0.5), boy / 2 - girinti), 90.0))[kenar]
            açı = np.deg2rad(açı + rng.normal(0, 16))
            kök = np.array(uç) + 74.0 * np.array([np.cos(açı), np.sin(açı)])
            p, _ = kamera.izdüşür(np.array([[*kök, 7.0]]))
            içeride = float(min(p[0, 0], p[0, 1], kamera.w - p[0, 0], kamera.h - p[0, 1]))    # > 0: kökü görünüyor
            if en_iyi is None or içeride < en_iyi[0]:
                en_iyi = (içeride, uç, açı)
            if içeride < -20:
                break
        _, uç, açı = en_iyi
        self.uç, self.d = np.array(uç), np.array([np.cos(açı), np.sin(açı)])
        R = rng.uniform(8.8, 11.0)
        L, G = 95.0, 40.0
        self.L, self.G = L, G
        w, h = int(L / a), int(G / a)
        s = ((np.arange(w) + 0.5) * a - 12.0)[None].astype(F)       # parmak boyunca, uçtan dışarı
        q = ((np.arange(h) + 0.5) * a - G / 2)[:, None].astype(F)
        # genişlik: uçta yuvarlak, boğumda hafif şişkin
        gen = R * (1 + 0.05 * np.exp(-((s - 31) / 7) ** 2) - 0.05 * np.exp(-((s - 17) / 7) ** 2))
        uçta = np.clip(1 - s / (R * 1.05), 0, None)
        ρ = np.sqrt((q / gen) ** 2 + uçta ** 2)
        ρ = np.maximum(ρ + 0.004 * bulut(rng, h, w, 60, 2), 0)
        z = np.sqrt(np.clip(1 - ρ ** 2.2, 0, 1)) * R * 0.92
        self.örtme = yumuşak_basamak(1.02, 0.985, ρ).astype(F)
        # tırnak: uçtan 1,5-13 mm, hafif düz ve parlak
        tq, ts = q / (R * 0.66), (s - 7.0) / 6.8
        tır = yumuşak_basamak(1.0, 0.93, (np.abs(tq) ** 2.6 + np.abs(ts) ** 2.8) ** (1 / 2.7))
        ay = yumuşak_basamak(0.0, 0.10, 0.72 - np.hypot(tq * 0.9, (ts - 1.25)))
        uç_beyaz = yumuşak_basamak(-0.80, -0.92, ts)
        z = z + 0.35 * tır
        # deri çizgileri ve boğum kırışıkları
        çizgi = 0.035 * bulut(rng, h, w, 3.0 / a, 2, 0.7, ölçek_y=1.0 / a)
        for k in range(5):
            m = 29 + 1.9 * k + rng.normal(0, 0.4)
            eğri = m + 0.9 * np.sin(q / 5.5 + rng.uniform(0, 6)) + 0.6 * (q / R) ** 2
            çizgi -= 0.16 * np.exp(-((s - eğri) / 0.35) ** 2) * (np.abs(q) < R * rng.uniform(0.5, 0.95))
        z = z + çizgi * (1 - tır)
        zz = cv2.GaussianBlur(z.astype(F), (0, 0), 1.5)
        gx, gy = np.gradient(zz, a, axis=1), np.gradient(zz, a, axis=0)
        N = np.stack([-gx, -gy, np.ones_like(gx)], -1)
        N /= np.linalg.norm(N, axis=-1, keepdims=True)
        # ışık yönü parmağın yerel eksenlerinde
        y, e = np.deg2rad(ışık.yön), np.deg2rad(ışık.yükseklik)
        l = np.array([np.cos(e) * np.cos(y), np.cos(e) * np.sin(y)])
        dd, yan = self.d, np.array([self.d[1], -self.d[0]])         # yerel x = d, yerel y (aşağı) = yan
        lyer = np.array([l @ dd, l @ yan, np.sin(e)])
        nl = N @ lyer.astype(F)
        # deri: ışık derinin içinde yayılır; geçiş yumuşar ve kızarır
        ana, dol = karaisim_rengi(ışık.kelvin), karaisim_rengi(ışık.dolgu_kelvin)
        sar = np.stack([np.clip((nl + k) / (1 + k), 0, 1) for k in (0.42, 0.22, 0.14)], -1)
        ton = onaltılık(TENLER[int(rng.integers(0, len(TENLER)))]) * 1.02
        kız = np.array([1.05, 0.84, 0.85], F)
        deri = ton * (1 + 0.05 * bulut(rng, h, w, 40, 3))[..., None]
        uca = np.exp(-np.clip(s, 0, None) / 9.0)[..., None] * 0.45
        deri = deri * (1 - uca) + deri * kız * uca
        tır_renk = 0.86 * ton * np.array([1.08, 0.90, 0.92], F) + 0.05
        tır_renk = tır_renk * (1 - 0.30 * ay[..., None]) + np.array([0.80, 0.70, 0.66], F) * 0.30 * ay[..., None]
        tır_renk = tır_renk * (1 - uç_beyaz[..., None]) + np.array([0.78, 0.72, 0.64], F) * uç_beyaz[..., None]
        renk = deri * (1 - tır[..., None]) + tır_renk * tır[..., None]
        renk *= (1 - 0.35 * np.exp(-((((np.abs(tq) ** 2.6 + np.abs(ts) ** 2.8) ** (1 / 2.7)) - 1.02) / 0.05) ** 2))[..., None]
        ao = (0.55 + 0.45 * yumuşak_basamak(0.0, 0.55, z / R))[..., None]
        g = renk * (sar * ana / max(np.sin(e), 0.3) * 0.95 + ışık.dolgu * dol * ao)
        h_ = lyer + np.array([0, 0, 1.0])
        h_ /= np.linalg.norm(h_)
        par = np.clip(N @ h_.astype(F), 0, 1)
        g += (par ** 40 * 0.05 * (1 - tır) + par ** 160 * 0.30 * tır)[..., None] * ana
        self.renk = g.astype(F)
        self.kamera = kamera
        # gölge: parmağın kâğıda değdiği yerde koyu, ışıktan uzağa doğru yumuşak
        göl = np.zeros((h + 200, w + 200), F)
        göl[100:100 + h, 100:100 + w] = self.örtme
        kay = -np.array([lyer[0], lyer[1]]) / max(lyer[2], 0.3) * 5.0 / a
        M = np.array([[1, 0, kay[0]], [0, 1, kay[1]]])
        uzak = cv2.GaussianBlur(cv2.warpAffine(göl, M, (göl.shape[1], göl.shape[0])), (0, 0), 3.2 / a)
        yakın = cv2.GaussianBlur(göl, (0, 0), 1.3 / a)
        self.gölge = np.clip(0.55 * uzak + 0.35 * yakın, 0, 0.8)
        self.pay = 100
        self.boy_yükseklik = 7.0

    def _yerel(self, px, py):
        """Piksel -> parmak haritası pikseli (parmağın orta yüksekliğindeki düzlemde)."""
        D = self.kamera.ışınlar(px, py)
        C = self.kamera.C
        t = (self.boy_yükseklik - C[2]) / D[..., 2]
        x, y = C[0] + D[..., 0] * t - self.uç[0], C[1] + D[..., 1] * t - self.uç[1]
        s = x * self.d[0] + y * self.d[1]
        q = x * self.d[1] - y * self.d[0]
        return (s + 12.0) / self.a - 0.5, (q + self.G / 2) / self.a - 0.5

    def örter(self, px, py):
        i, j = self._yerel(np.ravel(px), np.ravel(py))
        return (örnekle(self.örtme, i, j, dış=cv2.BORDER_CONSTANT) > 0.4).reshape(np.shape(px))

    def boya(self, g, y0, y1, w, K):
        """Şeridin üstüne gölgeyi ve parmağı boyar."""
        adım = 16
        nx, ny = w // adım + 3, (y1 - y0) // adım + 3
        X, Y = np.meshgrid((np.arange(nx) - 0.5) * adım, y0 + (np.arange(ny) - 0.5) * adım)
        i, j = self._yerel(X, Y)
        ij = np.stack([i, j], -1).astype(F)
        s = adım * K
        M = np.array([[1 / s, 0, 0.5 / s + 0.5], [0, 1 / s, 0.5 / s + 0.5]])
        ij = cv2.warpAffine(ij, M, (g.shape[1], g.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        i, j = ij[..., 0], ij[..., 1]
        gl = cv2.remap(self.gölge, i + self.pay, j + self.pay, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        if gl.max() <= 0:
            return g
        α = cv2.remap(self.örtme, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)[..., None]
        r = cv2.remap(self.renk, i, j, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return g * (1 - gl[..., None]) * (1 - α) + r * α
