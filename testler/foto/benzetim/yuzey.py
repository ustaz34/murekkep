"""Kâğıdın uzaydaki biçimi.

Dünya düzeni (mm): X sağa, Y kâğıdın üstüne doğru, Z masadan yukarı. Kâğıt koordinatları u sağa,
v aşağı; sıfır noktası kâğıdın sol üst köşesi. Düz kâğıtta X = u - en/2, Y = boy/2 - v, Z = 0.

Kâğıt esner değil, bükülür: ana biçim genel bir silindirdir (açılabilir yüzey), yay uzunluğu
korunur. Üstüne kenar kıvrımları, kat izleri, buruşukluk ve dalga eklenir; bunların kâğıdı düzlemde
kısaltması da (½∫h'² kadar) hesaba katılır. 100 mm'de yarım milimetreyi, yani iki gözeyi bulur.
"""

from dataclasses import dataclass, field

import cv2
import numpy as np

from .araclar import F, bulut, örnekle, üreteç


@dataclass
class YüzeyAyarı:
    bükülme: float = 0.0          # derece; bir uçtan ötekine toplam dönme (eksi: ortası çukur)
    bükülme_yönü: float = 0.0     # derece; kıvrılmanın ilerlediği yön (0: soldan sağa, 90: yukarı-aşağı)
    dalga: float = 0.0            # mm; silindire paralel dalganın genliği
    dalga_boyu: float = 130.0     # mm
    kıvrımlar: list = field(default_factory=list)   # (yön°, kenardan uzaklık mm, açı°, uzunluk mm)
    oynaklık: float = 0.25        # mm; düzensiz, yumuşak kabarma
    katlar: list = field(default_factory=list)      # (x, y, yön°, açı°)
    buruşma: float = 0.0          # 0..1,5
    kabarma: float = 0.35         # mm; ıslanıp kuruyan yerin dalgası


def buruşma_yüksekliği(rng, gh, gw, g):
    """Buruşturulmuş kâğıt: köşeleri rastgele yükseklikte üçgen yüzeyler, aralarında keskin sırtlar."""
    toplam = np.zeros((gh, gw), F)
    X, Y = np.meshgrid(np.arange(gw, dtype=F), np.arange(gh, dtype=F))
    for L, A in ((34.0, 1.35), (15.0, 0.52), (6.0, 0.11)):
        a = L / g
        ny, nx = int(gh / a) + 5, int(gw / a) + 5
        ii, jj = np.meshgrid(np.arange(nx) - 2, np.arange(ny) - 2)
        px = ((ii + rng.uniform(-0.42, 0.42, ii.shape) + 0.5 * (jj % 2)) * a).astype(F)
        py = ((jj + rng.uniform(-0.42, 0.42, ii.shape)) * a).astype(F)
        h = (A * rng.standard_normal(ii.shape)).astype(F)
        m = 4 * a
        bölücü = cv2.Subdiv2D((int(-m), int(-m), int(gw + 2 * m), int(gh + 2 * m)))
        nokta = {}
        for x, y, z in zip(px.ravel(), py.ravel(), h.ravel()):
            if -m < x < gw + m - 1 and -m < y < gh + m - 1:
                bölücü.insert((float(x), float(y)))
                nokta[(round(float(x), 2), round(float(y), 2))] = z
        no = np.zeros((gh, gw), F)
        kat = [(0.0, 0.0, 0.0)]
        for x1, y1, x2, y2, x3, y3 in bölücü.getTriangleList():
            try:
                z = [nokta[(round(float(p), 2), round(float(q), 2))] for p, q in ((x1, y1), (x2, y2), (x3, y3))]
            except KeyError:
                continue                          # dış çerçevenin sanal köşeleri
            M = np.array([[x1, y1, 1], [x2, y2, 1], [x3, y3, 1]], np.float64)
            if abs(np.linalg.det(M)) < 1e-6:
                continue
            kat.append(tuple(np.linalg.solve(M, z)))
            üçgen = np.rint(np.array([[x1, y1], [x2, y2], [x3, y3]]) * 16).astype(np.int32)
            cv2.fillConvexPoly(no, üçgen, float(len(kat) - 1), cv2.LINE_8, 4)
        kat = np.array(kat, F)
        n = no.astype(np.int32)
        q = kat[n, 0] * X + kat[n, 1] * Y + kat[n, 2]
        toplam += np.clip(q, -4 * A, 4 * A)
    return cv2.GaussianBlur(toplam, (0, 0), 0.55 / g)


class Yüzey:
    """0,5 mm adımlı ızgarada kâğıdın konumu ve normali; kâğıdın `pay` mm dışına da uzanır."""

    def __init__(self, en, boy, ayar, tohum=0, ıslaklık=None):
        self.en, self.boy, self.ayar = en, boy, ayar
        self.g, self.pay = 0.5, 24.0
        g, pay = self.g, self.pay
        rng = üreteç(tohum, "yüzey")
        gw, gh = int(round((en + 2 * pay) / g)) + 1, int(round((boy + 2 * pay) / g)) + 1
        self.gw, self.gh = gw, gh
        u = (np.arange(gw) * g - pay).astype(F)
        v = (np.arange(gh) * g - pay).astype(F)
        U, V = np.meshgrid(u, v)
        X, Y = U - en / 2, boy / 2 - V            # merkeze göre düz kâğıt
        a = ayar

        # küçük biçim bozuklukları: teğet düzlemde yer değiştirme (dx, dy) ve yükseklik h
        dx, dy, h = np.zeros_like(X), np.zeros_like(X), np.zeros_like(X)
        for yön, uzaklık, açı, uz in a.kıvrımlar:
            r = np.deg2rad(yön)
            nx, ny = np.cos(r), np.sin(r)
            uç = abs(nx) * en / 2 + abs(ny) * boy / 2
            d = X * nx + Y * ny - (uç - uzaklık)
            t = np.linspace(0, max(uz, 1.0) + 160, 4000)
            θ = np.deg2rad(açı) * np.clip(t / max(uz, 1.0), 0, 1) ** 1.3
            dt = t[1] - t[0]
            boyuna, yük = np.cumsum(np.cos(θ)) * dt - t, np.cumsum(np.sin(θ)) * dt
            k = np.clip(d, 0, t[-1])
            i = np.interp(k, t, boyuna) * (d > 0)
            dx += (i * nx).astype(F)
            dy += (i * ny).astype(F)
            h += np.interp(k, t, yük).astype(F) * (d > 0)
        küçük = np.zeros_like(h)
        if a.oynaklık > 0:
            küçük += a.oynaklık * bulut(rng, gh, gw, 110 / g, 2, 0.4)
        for x, y, yön, açı in a.katlar:
            r = np.deg2rad(yön)
            d = -(U - x) * np.sin(r) + (V - y) * np.cos(r)
            ε, ℓ = 0.7, 55.0
            m = np.sqrt(d * d + ε * ε) - ε
            küçük += (np.tan(np.deg2rad(açı / 2)) * ℓ * (1 - np.exp(-m / ℓ))).astype(F)
        if a.buruşma > 0:
            küçük += a.buruşma * 1.5 * buruşma_yüksekliği(rng, gh, gw, g)
        if ıslaklık is not None and a.kabarma > 0:
            iw = örnekle(ıslaklık, (U / 0.1 - 0.5), (V / 0.1 - 0.5), dış=cv2.BORDER_CONSTANT)
            küçük += a.kabarma * iw * bulut(rng, gh, gw, 17 / g, 2, 0.5)
        # eğimin kâğıdı düzlemde kısaltması; komşu lifler birbirini tuttuğu için yumuşatılır
        hx = np.gradient(küçük, g, axis=1)
        hy = np.gradient(küçük, g, axis=0)
        s = 9.0 / g
        ex = cv2.GaussianBlur((hx * hx / 2).astype(F), (0, 0), sigmaX=1.0, sigmaY=s)
        ey = cv2.GaussianBlur((hy * hy / 2).astype(F), (0, 0), sigmaX=s, sigmaY=1.0)
        kx, ky = np.cumsum(ex, 1) * g, np.cumsum(ey, 0) * g
        dx -= kx - kx[:, gw // 2:gw // 2 + 1]
        dy += ky - ky[gh // 2:gh // 2 + 1]
        h += küçük

        # ana silindir: s boyunca teğet açısı θ(s), P = ∫(cosθ, sinθ) ds
        r = np.deg2rad(a.bükülme_yönü)
        cx, cy = np.cos(r), -np.sin(r)            # Y yukarı olduğu için açı aşağı doğru ölçülür
        L = abs(cx) * en + abs(cy) * boy
        s = np.linspace(-L * 0.75, L * 0.75, 6001)
        ds = s[1] - s[0]
        θ = -np.deg2rad(a.bükülme) * s / L
        if a.dalga > 0:
            k = 2 * np.pi / a.dalga_boyu
            θ = θ + np.arctan(a.dalga * k * np.cos(k * s + rng.uniform(0, 6.28)) * (1 + 0.3 * np.sin(k * s * 0.37)))
        Px, Pz = np.cumsum(np.cos(θ)) * ds, np.cumsum(np.sin(θ)) * ds
        o = len(s) // 2
        Px, Pz = Px - Px[o], Pz - Pz[o]
        Xd, Yd = X + dx, Y + dy
        S = Xd * cx + Yd * cy
        T = -Xd * cy + Yd * cx
        sx, sz = np.interp(S, s, Px), np.interp(S, s, Pz)
        θS = np.interp(S, s, θ)
        sx = sx - h * np.sin(θS)
        sz = sz + h * np.cos(θS)
        P = np.stack([sx * cx - T * cy, sx * cy + T * cx, sz], -1).astype(F)

        # masaya otur: kâğıdın içindeki en alçak nokta sıfıra
        i = int(round(pay / g))
        iç = P[i:gh - i, i:gw - i, 2]
        P[..., 2] -= iç.min() - 0.12
        self.P = P
        self._düz = np.stack([X, Y, np.zeros_like(X)], -1).astype(F)
        self.D = P - self._düz
        Pu = np.stack([np.gradient(P[..., k], g, axis=1) for k in range(3)], -1)
        Pv = np.stack([np.gradient(P[..., k], g, axis=0) for k in range(3)], -1)
        N = np.cross(Pv, Pu)
        self.N = (N / np.linalg.norm(N, axis=-1, keepdims=True)).astype(F)
        self.en_yüksek = float(iç.max() - iç.min())

    def _ızgara(self, u, v):
        return (np.asarray(u, F) + self.pay) / self.g, (np.asarray(v, F) + self.pay) / self.g

    def yer(self, u, v):
        """Kâğıt koordinatı (mm) -> dünya konumu (mm), son eksen 3."""
        u, v = np.asarray(u, F), np.asarray(v, F)
        i, j = self._ızgara(u, v)
        d = örnekle(self.D, np.atleast_1d(i), np.atleast_1d(j)).reshape(u.shape + (3,))
        return d + np.stack([u - self.en / 2, self.boy / 2 - v, np.zeros_like(u)], -1)

    def yükseklik_haritası(self, x0, y0, en, boy, adım):
        """Dünya XY düzleminde (x0 soldan, y0 üstten) kâğıdın yüksekliği ve (u, v) haritası.

        Kâğıt kendi üstüne katlanmadığı sürece geçerlidir (eğim < 90°). Sabit nokta yinelemesi:
        S_xy(u, v) = (x, y) denklemi u += x - S_x, v -= y - S_y ile çözülür.
        """
        w, h = int(round(en / adım)), int(round(boy / adım))
        X, Y = np.meshgrid((x0 + (np.arange(w) + 0.5) * adım).astype(F), (y0 - (np.arange(h) + 0.5) * adım).astype(F))
        u, v = X + self.en / 2, self.boy / 2 - Y
        for _ in range(30):
            P = self.yer(np.clip(u, -self.pay, self.en + self.pay), np.clip(v, -self.pay, self.boy + self.pay))
            u = u + (X - P[..., 0])
            v = v - (Y - P[..., 1])
            u, v = np.clip(u, -self.pay * 3, self.en + 3 * self.pay), np.clip(v, -self.pay * 3, self.boy + 3 * self.pay)
        z = self.yer(np.clip(u, -self.pay, self.en + self.pay), np.clip(v, -self.pay, self.boy + self.pay))[..., 2]
        return z, u, v
