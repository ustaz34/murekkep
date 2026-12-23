"""Vitrin fotoğraflarındaki eşyalar: fincan, dolma kalem, telefon.

Her eşya işaretli bir uzaklık alanıdır; ışın, alanın söylediği kadar adım atarak yüzeye yaklaşır
(küre izleme). Dönel biçimler (fincan, kalem) bir profil çokgeninden, kulp ve klips düzlemsel bir
eğriden kurulur; ikisinin uzaklığı da önceden hesaplanmış iki boyutlu bir tablodan okunur.
"""

import cv2
import numpy as np

from .araclar import F, bulut, karaisim_rengi, onaltılık, srgb_çöz, örnekle, yumuşak_basamak, ızgara_aç
from .isik import ggx, kaynak_noktaları, ışık_ölçeği


# ---------------------------------------------------------------- biçimler

class Tablo:
    """İki boyutlu uzaklık tablosu. Dışına taşan noktada kenara olan uzaklık eklenir. Hafifçe
    yumuşatılır: yansımalar yüzeyin eğimindeki küçük basamakları bile ele verir."""

    def __init__(self, x0, x1, y0, y1, adım, işlev):
        self.x0, self.x1, self.y0, self.y1, self.adım = x0, x1, y0, y1, adım
        nx, ny = int((x1 - x0) / adım) + 1, int((y1 - y0) / adım) + 1
        X, Y = np.meshgrid(x0 + np.arange(nx) * adım, y0 + np.arange(ny) * adım)
        self.t = cv2.GaussianBlur(işlev(X, Y).astype(F), (0, 0), 1.3, borderType=cv2.BORDER_REPLICATE)

    def oku(self, x, y):
        d = örnekle(self.t, (x - self.x0) / self.adım, (y - self.y0) / self.adım)
        tx = np.maximum(np.maximum(self.x0 - x, x - self.x1), 0)
        ty = np.maximum(np.maximum(self.y0 - y, y - self.y1), 0)
        return d + np.hypot(tx, ty)


def _parçalara_uzaklık(X, Y, A, B):
    en = np.full(X.shape, np.inf)
    for a, b in zip(A, B):
        ab = b - a
        t = np.clip(((X - a[0]) * ab[0] + (Y - a[1]) * ab[1]) / max(ab @ ab, 1e-12), 0, 1)
        en = np.minimum(en, np.hypot(X - a[0] - t * ab[0], Y - a[1] - t * ab[1]))
    return en


def eğri(noktalar, bölme=8):
    """Noktalardan geçen yumuşak eğri (Catmull-Rom)."""
    p = np.asarray(noktalar, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, 1, bölme, endpoint=False)[:, None]
    par = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        par.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(par + [p[-1:]])


class Torna:
    """(r, z) profil çokgeninin z ekseni çevresinde dönmesiyle oluşan katı."""

    def __init__(self, profil, yuvarlama=0.35, adım=0.2):
        p = np.asarray(profil, float)
        self.r_en, z0, z1 = p[:, 0].max(), p[:, 1].min(), p[:, 1].max()
        self.z0, self.z1, self.yuvarlama, self.profil = z0, z1, yuvarlama, p
        A, B = p, np.roll(p, -1, 0)
        yüzey = ~((A[:, 0] == 0) & (B[:, 0] == 0))                 # eksen üstündeki kenar yüzey değildir

        def f(X, Y):
            d = _parçalara_uzaklık(X, Y, A[yüzey], B[yüzey])
            iç = np.zeros(X.shape, bool)
            for a, b in zip(A, B):
                k = (a[1] > Y) != (b[1] > Y)
                with np.errstate(divide="ignore", invalid="ignore"):
                    iç ^= k & (X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0])
            return np.where(iç, -d, d)

        self.t = Tablo(0, self.r_en + 6, z0 - 6, z1 + 6, adım, f)

    def uzaklık(self, q):
        return self.t.oku(np.hypot(q[..., 0], q[..., 1]), q[..., 2]) - self.yuvarlama

    def kutu(self):
        r, y = self.r_en + self.yuvarlama, self.yuvarlama
        return np.array([-r, -r, self.z0 - y]), np.array([r, r, self.z1 + y])

    def halkalar(self, n=48):
        """Gölge için: dış yüzeyi saran halkalar."""
        z = np.linspace(self.z0, self.z1, 26)
        p = self.profil
        r = np.zeros_like(z)
        for a, b in zip(p, np.roll(p, -1, 0)):
            alt, üst = min(a[1], b[1]) - 1e-9, max(a[1], b[1]) + 1e-9
            i = (z >= alt) & (z <= üst)
            t = np.clip((z[i] - a[1]) / (b[1] - a[1]), 0, 1) if abs(b[1] - a[1]) > 1e-9 else np.zeros(i.sum())
            r[i] = np.maximum(r[i], np.maximum(a[0] + t * (b[0] - a[0]), 0 if abs(b[1] - a[1]) > 1e-9 else max(a[0], b[0])))
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        r = r + self.yuvarlama
        return [np.stack([np.outer(r, np.cos(a)), np.outer(r, np.sin(a)), np.repeat(z[:, None], n, 1)], -1)]


class Kulp:
    """x-z düzleminde bir eğri boyunca uzanan, y yönünde yassılmış ya da genişlemiş kol."""

    def __init__(self, noktalar, yarıçap, genişlik=1.0, adım=0.2):
        self.e = e = eğri(noktalar, 28)
        self.r, self.g = yarıçap, genişlik
        m = yarıçap * max(1, genişlik) + 6
        self.t = Tablo(e[:, 0].min() - m, e[:, 0].max() + m, e[:, 1].min() - m, e[:, 1].max() + m, adım,
                       lambda X, Y: _parçalara_uzaklık(X, Y, e[:-1], e[1:]))

    def uzaklık(self, q):
        d = self.t.oku(q[..., 0], q[..., 2])
        return (np.sqrt(d * d + (q[..., 1] / self.g) ** 2) - self.r) * F(min(1.0, self.g))

    def kutu(self):
        e, r = self.e, self.r
        return (np.array([e[:, 0].min() - r, -r * self.g, e[:, 1].min() - r]),
                np.array([e[:, 0].max() + r, r * self.g, e[:, 1].max() + r]))

    def halkalar(self, n=14):
        e = self.e[::10] if len(self.e) > 40 else self.e
        t = np.gradient(e, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        x = e[:, 0, None] - t[:, 1, None] * np.cos(a) * self.r
        z = e[:, 1, None] + t[:, 0, None] * np.cos(a) * self.r
        return [np.stack([x, np.repeat((np.sin(a) * self.r * self.g)[None], len(e), 0), z], -1)]


class Levha:
    """Köşeleri yuvarlak, kenarları pahlı ince kutu (telefon). Merkezi z = kalınlık/2'dedir."""

    def __init__(self, en, boy, kalınlık, köşe, pah=1.2):
        self.a, self.b, self.c, self.köşe, self.pah = en / 2, boy / 2, kalınlık / 2, köşe, pah

    def uzaklık(self, q):
        x, y = np.abs(q[..., 0]) - (self.a - self.köşe), np.abs(q[..., 1]) - (self.b - self.köşe)
        d2 = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - self.köşe
        dz = np.abs(q[..., 2] - self.c) - self.c
        u, v = d2 + self.pah, dz + self.pah
        return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - self.pah

    def kutu(self):
        return np.array([-self.a, -self.b, 0.0]), np.array([self.a, self.b, 2 * self.c])

    def halkalar(self, n=40):
        k = np.array([[self.a - self.köşe, self.b - self.köşe]])
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        yön = np.stack([np.cos(a), np.sin(a)], 1)
        p = np.sign(yön + 1e-9) * k + yön * self.köşe
        return [np.stack([np.column_stack([p, np.full(n, z)]) for z in (0.6, 2 * self.c)])]


class Nesne:
    """Parçalardan (biçim, boya) oluşan, masada duran bir eşya. R'nin sütunları yerel eksenlerdir.
    örnek: piksel başına örnek x örnek ışın; ince parıltılı biçimler basamaklanmasın diye 2 olabilir."""

    def __init__(self, parçalar, konum=(0, 0, 0), R=None, ad="", örnek=1):
        self.parçalar, self.konum, self.ad, self.örnek = parçalar, np.asarray(konum, float), ad, örnek
        self.R = np.eye(3) if R is None else np.asarray(R, float)
        self.dışbükey = len(parçalar) == 1 and isinstance(parçalar[0][0], Levha)    # kendi üstüne gölge düşüremez

    def uzaklık(self, q):
        d = self.parçalar[0][0].uzaklık(q)
        for b, _ in self.parçalar[1:]:
            d = np.minimum(d, b.uzaklık(q))
        return d

    def hangi(self, q):
        return np.argmin([b.uzaklık(q) for b, _ in self.parçalar], 0)

    def kutu(self):
        k = [b.kutu() for b, _ in self.parçalar]
        return np.min([a for a, _ in k], 0), np.max([b for _, b in k], 0)

    def dünyaya(self, q):
        return np.asarray(q) @ self.R.T + self.konum

    def halkalar(self):
        return [self.dünyaya(h) for b, _ in self.parçalar for h in b.halkalar()]


def döndür_z(derece):
    a = np.deg2rad(derece)
    return np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1.0]])


def yatır(derece, dönme=0.0):
    """Yerel z eksenini masaya yatırır; `derece` eksenin masadaki yönü, `dönme` kendi çevresinde."""
    a = np.deg2rad(derece)
    z = np.array([np.cos(a), np.sin(a), 0.0])
    x = np.array([0, 0, 1.0])
    y = np.cross(z, x)
    d = np.deg2rad(dönme)
    return np.stack([x * np.cos(d) + y * np.sin(d), -x * np.sin(d) + y * np.cos(d), z], 1)


# ---------------------------------------------------------------- gölge

class NesneGölgesi:
    """Eşyaların gölgesi. Her ışık noktası için karaltı masa düzlemine izdüşürülür ve saklanır;
    herhangi bir noktanın gölgesi, ışığın o noktadan geçip masaya vardığı yerde okunur."""

    def __init__(self, nesneler, x0, y0, en, boy, adım=1.0):
        self.halkalar = [h for n in nesneler for h in n.halkalar()]
        self.x0, self.y0, self.adım = x0, y0, adım
        self.w, self.h = int(en / adım), int(boy / adım)
        self.bellek = {}

    def _maske(self, l):
        ad = tuple(np.round(l, 2).tolist())
        if ad not in self.bellek:
            m = np.zeros((self.h, self.w), np.uint8)
            for h in self.halkalar:
                t = l[2] / np.maximum(l[2] - h[..., 2], 1e-3)
                x, y = l[0] + (h[..., 0] - l[0]) * t, l[1] + (h[..., 1] - l[1]) * t
                p = np.stack([(x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5], -1)
                p = np.rint(p * 16).clip(-2 ** 20, 2 ** 20).astype(np.int32)
                for i in range(len(p) - 1):
                    cv2.fillConvexPoly(m, cv2.convexHull(p[i:i + 2].reshape(-1, 1, 2)), 255, cv2.LINE_AA, 4)
            self.bellek[ad] = m
        return self.bellek[ad]

    def geçirme(self, P, L):
        m = self._maske(L)
        t = L[2] / np.maximum(L[2] - P[..., 2], 1e-3)
        x, y = L[0] + (P[..., 0] - L[0]) * t, L[1] + (P[..., 1] - L[1]) * t
        g = örnekle(m, (x - self.x0) / self.adım - 0.5, (self.y0 - y) / self.adım - 0.5, dış=cv2.BORDER_CONSTANT)
        return 1 - g.astype(F) / 255


# ---------------------------------------------------------------- yansıyan ortam

class Ortam:
    """Eşyaların yansıttığı oda: ışığın geldiği yanda bir pencere, tavan, duvarlar. Açılar derecedir;
    en: pencerenin yarı genişliği, kayma: ortasının ışık yönüne göre kayması."""

    def __init__(self, ışık, pencere=5.0, en=38.0, alt=8.0, üst=54.0, bölme=(3, 2), kayma=0.0):
        self.renk_ışık = karaisim_rengi(ışık.dolgu_kelvin)
        dolgu = ışık.dolgu * self.renk_ışık
        W, H = 720, 180                                            # yarım küre: 0,5° / piksel
        az = (np.arange(W) + 0.5) * 0.5 - 180
        el = (np.arange(H) + 0.5) * 0.5
        AZ, EL = np.meshgrid(az, el)
        taban = 0.55 + 0.55 * yumuşak_basamak(20, 70, EL) + 0.25 * np.cos(np.deg2rad(AZ))
        g = taban[..., None] * dolgu * np.array([1.02, 1.0, 0.97], F)
        # pencere, bölmeleriyle
        px, py = (AZ - kayma) / en, (EL - (alt + üst) / 2) / ((üst - alt) / 2)
        cam = (np.abs(px) < 1) & (np.abs(py) < 1)
        fx, fy = (px + 1) / 2 * bölme[0], (py + 1) / 2 * bölme[1]
        çıta = (np.abs(fx - np.rint(fx)) * 2 * en / bölme[0] < 1.6) | (np.abs(fy - np.rint(fy)) * (üst - alt) / bölme[1] < 1.4)
        m = cv2.GaussianBlur((cam & ~çıta).astype(F), (0, 0), 0.8)[..., None]
        g = g * (1 - m) + m * pencere * karaisim_rengi(ışık.dolgu_kelvin * 1.1) * (0.75 + 0.25 * yumuşak_basamak(alt, üst, EL))[..., None]
        self.g = g.astype(F)
        self.yön = ışık.yön
        self.bulanık = {}

    def oku(self, R, α):
        """R yönünden gelen ışınım; α büyüdükçe bulanık."""
        s = round(float(max(α, 0.02)) * 2 * 57.3 * 0.55 / 0.5, 1)    # yaklaşık yansıma lobu, piksel
        if s not in self.bulanık:
            q = np.concatenate([self.g[:, -240:], self.g, self.g[:, :240]], 1)
            self.bulanık[s] = cv2.GaussianBlur(q, (0, 0), s, borderType=cv2.BORDER_REPLICATE)
        az = (np.degrees(np.arctan2(R[..., 1], R[..., 0])) - self.yön + 180) % 360
        el = np.degrees(np.arcsin(np.clip(R[..., 2], 0, 1)))
        return örnekle(self.bulanık[s], az / 0.5 - 0.5 + 240, el / 0.5 - 0.5)


# ---------------------------------------------------------------- çizim

def izle(nesne, C, D, t0, t1, adım=90):
    """Yerel eksenlerde küre izleme. Döner: t (bulunamayan ışında sonsuz)."""
    n = len(D)
    sonuç = np.full(n, np.inf, F)
    boy = np.linalg.norm(D, axis=1)
    i, t = np.nonzero(t1 > t0)[0], t0.copy()
    for _ in range(adım):
        if len(i) == 0:
            break
        d = nesne.uzaklık((C + D[i] * t[i, None]).astype(F))
        değdi = d < 0.02
        sonuç[i[değdi]] = t[i[değdi]]
        t[i] += np.maximum(d, 0.01) * 0.96 / boy[i]
        i = i[~değdi & (t[i] < t1[i])]
    return sonuç


def _normal(nesne, q, e=0.2):
    k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F)
    n = sum(v[None] * nesne.uzaklık(q + v * F(e))[:, None] for v in k)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _kendi_gölgesi(nesne, q, d, uzak, adım=22):
    """q'dan d yönünde (yerel) kendi üstüne düşen yumuşak gölge, 0 kapalı .. 1 açık."""
    açık = np.ones(len(q), F)
    t = np.full(len(q), 0.8, F)
    i = np.arange(len(q))
    for _ in range(adım):
        if len(i) == 0:
            break
        h = nesne.uzaklık(q[i] + d[i] * t[i, None])
        açık[i] = np.minimum(açık[i], np.clip(h * 10 / t[i] + 0.15, 0, 1))
        t[i] += np.clip(h, 0.5, 14)
        i = i[(açık[i] > 0.01) & (t[i] < uzak)]
    return açık


class NesneRessamı:
    """Eşyaları, altlarındaki görüntü çizildikten sonra karenin üstüne çizer."""

    def __init__(self, kamera, nesneler, ışık, engeller, ortam, ışın, n=18):
        self.kam, self.nesneler, self.ışık, self.engeller, self.ortam = kamera, nesneler, ışık, engeller, ortam
        self.L = kaynak_noktaları(ışık, n)
        self.ref = ışık_ölçeği(ışık, self.L)
        PX, PY = np.meshgrid((np.arange(ışın.nx) - 3 + 0.5) * ışın.adım, (np.arange(ışın.ny) - 3 + 0.5) * ışın.adım)
        self.ışın, self.PX, self.PY = ışın, PX, PY
        self.D = kamera.ışınlar(PX, PY).astype(F)

    def derinlik(self, z):
        """Netsizlik için derinlik haritasına eşyaları ekler (ışın ızgarasında)."""
        z = z.copy()
        for n in self.nesneler:
            t = self._vuruş(n, self.D.reshape(-1, 3))[0].reshape(z.shape)
            z = np.minimum(z, t)
        return z.astype(F)

    def _vuruş(self, n, D):
        """Dünya ışınları -> (t, yerel C, yerel D)."""
        C, Dy = ((self.kam.C - n.konum) @ n.R).astype(F), (D @ n.R.astype(F)).astype(F)
        a, b = n.kutu()
        with np.errstate(divide="ignore", invalid="ignore"):
            ta, tb = (a - 0.5 - C) / Dy, (b + 0.5 - C) / Dy
        t0 = np.nanmax(np.minimum(ta, tb), 1).astype(F)
        t1 = np.nanmin(np.maximum(ta, tb), 1).astype(F)
        return izle(n, C, Dy, np.maximum(t0, 1), t1), C, Dy

    def çiz(self, ışık_g, σ_ince, pad, K=2):
        """ışık_g: (h, w, 3) doğrusal görüntü; yerinde değiştirilir."""
        w, h = self.kam.w, self.kam.h
        zemin = cv2.resize(ışık_g, (w // 4, h // 4), interpolation=cv2.INTER_AREA)   # yansıma ve sekme ışığı buradan okunur
        self.zemin = zemin
        self.zemin_yum = cv2.GaussianBlur(zemin, (0, 0), w / 4 / 60, borderType=cv2.BORDER_REPLICATE)
        self.ort = zemin.reshape(-1, 3).mean(0)
        boy = 128
        for y0 in range(0, h, boy):
            y1 = min(h, y0 + boy)
            a0, a1 = y0 - pad, y1 + pad
            D = None
            g = np.zeros(((a1 - a0) * K, w * K, 4), F)
            derin = np.full(g.shape[:2], np.inf, F)
            for n in self.nesneler:
                k = self._kare(n)
                if k is None or k[3] <= a0 or k[1] >= a1:
                    continue
                if D is None:
                    D = ızgara_aç(self.D, self.ışın.adım * K, 3, a0 * K, a1 * K, w * K)
                s = slice(max(0, k[1] - a0) * K, (min(k[3], a1) - a0) * K), slice(k[0] * K, k[2] * K)
                Dn = D[s].reshape(-1, 3)
                t, C, Dy = self._vuruş(n, Dn)
                var = np.nonzero(np.isfinite(t) & (t < derin[s].ravel()))[0]
                if len(var) == 0:
                    continue
                renk = self._gölgele(n, (C + Dy[var] * t[var, None]).astype(F), Dn[var])
                q = g[s].reshape(-1, 4)
                q[var, :3], q[var, 3] = renk, 1
                g[s] = q.reshape(g[s].shape)
                z = derin[s].ravel()
                z[var] = t[var]
                derin[s] = z.reshape(derin[s].shape)
            if D is None or g[..., 3].max() <= 0:
                continue
            g = cv2.GaussianBlur(g, (0, 0), σ_ince, borderType=cv2.BORDER_REFLECT)[pad * K:-pad * K]
            g = cv2.resize(g, (w, y1 - y0), interpolation=cv2.INTER_AREA)
            ışık_g[y0:y1] = ışık_g[y0:y1] * (1 - g[..., 3:]) + g[..., :3]

    def _kare(self, n):
        """Eşyanın karede kapladığı dikdörtgen."""
        a, b = n.kutu()
        k = np.array([[x, y, z] for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])])
        p, z = self.kam.izdüşür(n.dünyaya(k))
        x0, y0 = np.floor(p.min(0)).astype(int) - 3
        x1, y1 = np.ceil(p.max(0)).astype(int) + 3
        x0, x1 = max(0, x0), min(self.kam.w, x1)
        return None if x1 <= x0 or y1 <= 0 or y0 >= self.kam.h else (x0, y0, x1, y1)

    def _alttan(self, P, R, α):
        """Aşağı yansıyan ışının masada (ya da kâğıtta) gördüğü renk: çizilmiş görüntüden okunur."""
        t = P[:, 2] / np.maximum(-R[:, 2], 1e-3)
        q = P + R * t[:, None]
        q[:, 2] = 0
        p, _ = self.kam.izdüşür(q)
        içi = (p[:, 0] > 4) & (p[:, 1] > 4) & (p[:, 0] < self.kam.w - 4) & (p[:, 1] < self.kam.h - 4) & (t < 1500)
        r = örnekle(self.zemin if α < 0.12 else self.zemin_yum, (p[:, 0] / 4 - 0.5).clip(-1e6, 1e6), (p[:, 1] / 4 - 0.5).clip(-1e6, 1e6))
        return np.where(içi[:, None], r, self.ort)

    def _gölgele(self, n, q, D):
        """q: yerel vuruş noktaları, D: dünya ışın yönü -> ışınım."""
        çıktı = np.empty((len(q), 3), F)
        for i in range(0, len(q), 400000):
            çıktı[i:i + 400000] = self._gölgele_parça(n, q[i:i + 400000], D[i:i + 400000])
        return çıktı

    def _gölgele_parça(self, n, q, D):
        Ny = _normal(n, q)
        parça = n.hangi(q)
        renk, f0, α = np.zeros((len(q), 3), F), np.zeros((len(q), 3), F), np.zeros(len(q), F)
        ışıma = np.zeros((len(q), 3), F)
        for i, (_, boya) in enumerate(n.parçalar):
            m = parça == i
            if m.any():
                b = boya(q[m], Ny[m])
                renk[m], f0[m], α[m] = b["renk"], b.get("f0", 0.04), b.get("alfa", 0.1)
                if "ışıma" in b:
                    ışıma[m] = b["ışıma"]
                if "normal" in b:
                    Ny[m] = b["normal"]
        P, N = n.dünyaya(q).astype(F), (Ny @ n.R.T).astype(F)
        V = -D / np.linalg.norm(D, axis=1, keepdims=True)
        ı = self.ışık
        ana, dol = karaisim_rengi(ı.kelvin), karaisim_rengi(ı.dolgu_kelvin)
        yay, par = np.zeros(len(q), F), np.zeros((len(q), 3), F)
        for l in self.L:
            d = l.astype(F) - P
            r = np.linalg.norm(d, axis=1)
            d /= r[:, None]
            nl = np.clip((N * d).sum(1), 0, 1)
            g = F(1.0 / self.ref / len(self.L)) / (r * r)
            aydınlık = np.nonzero(nl > 0)[0]
            açık = np.zeros(len(q), F)
            if n.dışbükey:
                açık[aydınlık] = 1
            elif len(aydınlık):
                açık[aydınlık] = _kendi_gölgesi(n, q[aydınlık] + Ny[aydınlık] * F(0.4), (d[aydınlık] @ n.R).astype(F), 160)
            for e in self.engeller(n):
                açık = açık * e.geçirme(P, l)
            g = g * açık
            yay += g * nl
            s, vh = ggx(N, V, d, np.maximum(α, 0.06))
            par += (np.pi * g * s)[:, None] * (f0 + (1 - f0) * ((1 - vh) ** 5)[:, None])
        # ortam: yukarıdan gökyüzü, aşağıdan masanın sektirdiği ışık; yakındaki yüzeyler kapatır
        kap = np.zeros(len(q), F)
        for k, h in enumerate((1.5, 5.0, 14.0)):
            kap += np.clip(1 - n.uzaklık(q + Ny * F(h)) / h, 0, 1) * (0.42, 0.32, 0.26)[k]
        p, _ = self.kam.izdüşür(np.column_stack([P[:, :2], np.zeros(len(P))]))
        sek = örnekle(self.zemin_yum, (p[:, 0] / 4 - 0.5).clip(-1e6, 1e6), (p[:, 1] / 4 - 0.5).clip(-1e6, 1e6))
        yuk = (0.5 + 0.5 * N[:, 2])[:, None]
        ort = (yuk * ı.dolgu * dol + (1 - yuk) * sek * 0.8) * (1 - kap)[:, None]
        g = renk * (yay[:, None] * ana + ort) + par * ana + ışıma
        # yansıma
        nv = np.clip((N * V).sum(1), 0, 1)
        R = 2 * nv[:, None] * N - V
        fr = f0 + (np.maximum(1 - α[:, None], f0) - f0) * ((1 - nv) ** 5)[:, None]
        yans = np.empty((len(q), 3), F)
        for a in np.unique(np.round(α, 2)):
            m = np.round(α, 2) == a
            yans[m] = np.where((R[m, 2] > 0)[:, None], self.ortam.oku(R[m], a), 0)
            alt = m & (R[:, 2] <= 0)
            if alt.any():
                yans[alt] = self._alttan(P[alt], R[alt], a)
        g += fr * yans * (1 - 0.75 * kap)[:, None]
        return g


# ---------------------------------------------------------------- eşyalar

def _kahve_yüzü(rng, n=960, a=12):
    """Kahvenin yüzü (80 x 80 mm, n x n): (köpük izi, [kabarcık, kabarcık parıltısı]).

    Köpük, bardağın kıyısına sürülmüş, karıştırmayla dönerken uzamış ince bir zardır; kabarcıklar
    kıyıda birbirine tutunur, birkaçı ortada tek başına durur."""
    X, Y = np.meshgrid((np.arange(n) + 0.5) / a - 40, (np.arange(n) + 0.5) / a - 40)
    r, t = np.hypot(X, Y), np.arctan2(Y, X)
    döner = bulut(rng, 512, 1024, 200, 4, 0.6, ölçek_y=22)
    sarmal = (t / (2 * np.pi) + 0.30 * np.log1p(r / 9)) % 1.0
    iz = örnekle(np.hstack([döner, döner[:, ::-1]]), sarmal * 2047, r / 40 * 511)       # eklem yeri aynalı: çizgi kalmaz
    kıyı = yumuşak_basamak(24, 37.5, r + 2.5 * iz)
    tane = 0.75 + 0.25 * bulut(rng, n, n, 5, 2)
    köpük = np.clip((0.04 * yumuşak_basamak(0.2, 2.0, iz) + 0.27 * kıyı * yumuşak_basamak(0.1, 1.9, iz)) * tane, 0, 0.6)
    b = np.zeros((n, n, 2), np.uint8)
    öbek = rng.uniform(0, 2 * np.pi, 3)
    for i in range(110):
        R = float(np.clip(rng.lognormal(-0.75, 0.55), 0.18, 1.5))
        if i < 96:
            ç, ρ = öbek[i % 3] + rng.normal(0, 0.24) * (1 + i % 3), 37.6 - R - abs(rng.normal(0, 0.9))
        else:
            ç, ρ = rng.uniform(0, 2 * np.pi), rng.uniform(5, 34)
            R *= 0.7
        c = (int((ρ * np.cos(ç) + 40) * a * 16), int((ρ * np.sin(ç) + 40) * a * 16))
        q = np.zeros((n, n), np.uint8)
        cv2.circle(q, c, int(R * a * 16), 70, -1, cv2.LINE_AA, 4)
        cv2.circle(q, c, int(R * a * 16), 190, max(1, int(0.16 * a)), cv2.LINE_AA, 4)
        b[..., 0] = np.maximum(b[..., 0], q)
        cv2.circle(b, (c[0] - int(0.35 * R * a * 16), c[1] + int(0.35 * R * a * 16)), int(max(0.10, 0.17 * R) * a * 16), (int(b[min(n - 1, c[1] // 16), min(n - 1, c[0] // 16), 0]), 255), -1, cv2.LINE_AA, 4)
    return köpük.astype(F), cv2.GaussianBlur(b.astype(F) / 255, (0, 0), 0.7)


def fincan(konum, yön=0.0, dış="#23305a", iç="#efe9dd", dolu=True, tohum=0):
    """Sırlı seramik kupa; taban halkasının yarıçapı 36 mm (kahve izininkiyle aynı)."""
    yan = eğri([(38.2, 2.0), (39.7, 6.5), (40.7, 16), (41.15, 34), (41.35, 58), (41.65, 80), (41.85, 89), (41.6, 91.0), (40.9, 92.1),
                (40.2, 92.4), (39.5, 92.0), (38.95, 90.6), (38.6, 87), (38.2, 60), (37.7, 32), (36.5, 16), (33.5, 9.8), (27, 7.2)], 14)
    profil = [(0, 3.0), (32.5, 3.0), (33.6, 0.3), (36.6, 0.3), *yan, (0, 6.6)]
    gövde = Torna(profil, 0.35)
    kulp = Kulp([(39.5, 73), (49, 77), (61, 73.5), (67.5, 61), (66.5, 45), (58, 31), (47, 24.5), (39.5, 23)], 4.0, 1.75)
    rng = np.random.default_rng(tohum)
    benek = yumuşak_basamak(2.1, 3.2, bulut(rng, 1024, 1024, 2.6, 1)) * 0.75
    dalga = bulut(rng, 512, 512, 90, 3)
    cd, ci = onaltılık(dış), onaltılık(iç)

    def boya(q, n):
        r = np.hypot(q[:, 0], q[:, 1])
        a = np.arctan2(q[:, 1], q[:, 0])
        içte = yumuşak_basamak(40.6, 40.0, r) * (q[:, 2] > 5)
        i, j = a / (2 * np.pi) % 1, q[:, 2] * 4 + r
        b, d = örnekle(benek, i * 1023, j % 1023), örnekle(dalga, i * 511, j % 511)
        renk = cd * (1 + 0.10 * d[:, None])
        renk = renk * (1 - b[:, None]) + onaltılık("#c9a77a") * 0.6 * b[:, None]
        # sır, dudakta incelir ve alttaki kil görünür; tabana yakın yerde sır biter
        dudak = np.exp(-((q[:, 2] - 91.6) / 1.1) ** 2)[:, None]
        renk = renk * (1 - 0.75 * dudak) + onaltılık("#9c6b43") * 0.75 * dudak
        renk = renk * (1 - içte[:, None]) + ci * (1 + 0.03 * d[:, None]) * içte[:, None]
        çıplak = (yumuşak_basamak(4.2, 3.4, q[:, 2] + 0.5 * d) * (r > 30))[:, None]
        renk = renk * (1 - çıplak) + onaltılık("#b08a62") * çıplak
        return dict(renk=renk.astype(F), f0=0.045, alfa=np.where(çıplak[:, 0] > 0.5, 0.6, 0.07))

    parçalar = [(gövde, boya), (kulp, boya)]
    if dolu:
        z = 76.0
        köpük, kabarcık = _kahve_yüzü(rng)

        def kahve_boya(q, n):
            r = np.hypot(q[:, 0], q[:, 1])
            i, j = (q[:, 0] + 40) * 12 - 0.5, (q[:, 1] + 40) * 12 - 0.5
            k, b = örnekle(köpük, i, j)[:, None], örnekle(kabarcık, i, j)
            kenar = 0.8 * np.exp(-(38.0 - r) / 1.0)[:, None]                # sıvı inceldikçe kızıla çalar
            renk = onaltılık("#140904") * (1 - kenar) + onaltılık("#7a4218") * kenar
            renk = renk * (1 - k) + onaltılık("#a06a35") * k
            renk = renk * (1 - b[:, :1]) + onaltılık("#c08d58") * b[:, :1] + 0.5 * b[:, 1:]
            n2 = n.copy()
            e = np.exp(-(38.0 - r) / 0.9)[:, None]                 # sıvı kenarda yukarı tırmanır
            n2[:, :2] -= q[:, :2] / np.maximum(r, 1)[:, None] * e * 0.9
            n2 /= np.linalg.norm(n2, axis=1, keepdims=True)
            return dict(renk=renk.astype(F), f0=0.022, alfa=0.03, normal=n2)

        parçalar.append((Torna([(0, z - 12), (37.6, z - 12), (37.95, z), (0, z)], 0.05), kahve_boya))
    return Nesne(parçalar, (*konum, 0.0), döndür_z(yön), "fincan")


def dolma_kalem(konum, yön=0.0, dönme=35.0):
    """Kapağı takılı, siyah lake dolma kalem; halkaları ve klipsi altın yaldızlı."""
    gövde_yanı = eğri([(0, 0), (1.4, 0.08), (2.8, 0.45), (4.0, 1.5), (4.7, 3.4), (4.98, 6.5), (5.35, 18), (5.7, 40), (5.8, 60), (5.8, 71.8)], 10)
    kapak_yanı = eğri([(6.42, 81.5), (6.47, 95), (6.27, 112), (5.97, 124), (5.75, 128.2)], 10)
    tepe = eğri([(5.6, 130.8), (5.35, 133.2), (4.5, 135.6), (2.9, 137.3), (1.3, 137.9), (0, 138.0)], 8)
    profil = [*gövde_yanı, (6.35, 72.0), (6.55, 73.2), (6.55, 80.6), *kapak_yanı, (6.0, 128.6), (6.0, 130.4), *tepe]
    gövde = Torna(profil, 0.12, 0.1)
    klips = Kulp([(4.8, 129.6), (7.6, 130.0), (9.3, 128.4), (9.2, 122), (8.6, 108), (8.05, 97), (8.0, 93.5)], 0.75, 1.9, 0.1)
    top = Kulp([(8.0, 95), (8.0, 93.0)], 1.35, 1.0, 0.1)
    altın = np.array([0.94, 0.70, 0.34], F)

    def lake(q, n):
        z = q[:, 2]
        a = ((z > 71.9) & (z < 74.4)) | ((z > 77.6) & (z < 81.5)) | ((z > 128.3) & (z < 130.7))
        a = a[:, None]
        return dict(renk=np.where(a, 0.02, np.array([0.006, 0.007, 0.012], F)).astype(F), f0=np.where(a, altın, F(0.045)),
                    alfa=np.where(a[:, 0], 0.14, 0.04))

    def yaldız(q, n):
        return dict(renk=np.full((len(q), 3), 0.02, F), f0=altın, alfa=0.14)

    R = yatır(yön, dönme)
    return Nesne([(gövde, lake), (klips, yaldız), (top, yaldız)], (*konum, 6.5), R, "dolma_kalem")


def telefon_nesnesi(konum, yön=0.0, görüntü=None, yükseklik=0.0, parlaklık=0.85, en=71.5, boy=147.5):
    """Masada duran telefon. görüntü: ekranda gösterilecek (H, W, 3) 8 bit RGB resim. Boyu eninin 1,7
    katından uzunsa telefonda çekilmiş bütün ekrandır. Değilse makinenin kendi siyah beyaz ekranıdır;
    okuyucu sayfasında olduğu gibi kâğıt renginde, üstte durur."""
    kalın, kenar = 7.9, 2.0
    ew, eh = en - 2 * kenar, boy - 2 * kenar
    oran = eh / ew
    if görüntü is None:
        görüntü = np.full((512, 360, 3), 236, np.uint8)
    H, W = görüntü.shape[:2]
    px = 1080
    tuval = np.zeros((int(px * oran), px, 3), np.uint8)
    k = px / W
    if H / W <= 1.7:                                            # kenar boşluğu, kâğıt ve mürekkep renkleri: okuyucu/stil.css
        k *= 0.923
        g = görüntü.astype(F) / 255
        görüntü = np.rint(np.array([247, 242, 231], F) * g + np.array([22, 19, 15], F) * (1 - g)).astype(np.uint8)
    r = cv2.resize(görüntü, (int(W * k), int(H * k)), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_NEAREST)
    fazla = max(0, r.shape[0] - tuval.shape[0]) // 2
    r = r[fazla:fazla + tuval.shape[0], :px]
    # kalan yer kenar rengiyle dolar; üstte kamera deliğinin, altta tutma çizgisinin payı kalır
    y, x = min(int(0.82 * (tuval.shape[0] - r.shape[0])), 150), (px - r.shape[1]) // 2
    tuval[:y], tuval[y:] = np.median(r[0], 0), np.median(r[-1], 0)
    tuval[y:y + r.shape[0], x:x + r.shape[1]] = r
    ekran = cv2.GaussianBlur(srgb_çöz(tuval.astype(F) / 255), (0, 0), 1.3)
    ekran = ekran * np.array([1.12, 1.0, 0.88], F) * F(parlaklık)       # telefon, beyazını odanın ışığına yarı yarıya uydurur

    def boya(q, n):
        x, y = np.abs(q[:, 0]) - (en / 2 - 11.0), np.abs(q[:, 1]) - (boy / 2 - 11.0)
        kıyı = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - 11.0
        üstte = (kıyı < -1.0) & (q[:, 2] > kalın - 0.8)              # düz cam; pah ve yanlar metal
        x, y = np.abs(q[:, 0]) - (ew / 2 - 7.5), np.abs(q[:, 1]) - (eh / 2 - 7.5)
        d = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - 7.5
        cam = np.hypot(q[:, 0], q[:, 1] - (eh / 2 - 4.4)) > 1.65           # ön kamera deliği
        m = (yumuşak_basamak(0.06, -0.06, d) * üstte * cam)[:, None]
        r = örnekle(ekran, (q[:, 0] / ew + 0.5) * px - 0.5, (0.5 - q[:, 1] / eh) * tuval.shape[0] - 0.5)
        metal = (~üstte)[:, None]
        # alt yüz: ortada şarj girişi, iki yanında hoparlör ve mikrofon delikleri
        altta = (n[:, 1] < -0.7) & ~üstte
        z = q[:, 2] - kalın / 2
        delik = np.hypot(np.maximum(np.abs(q[:, 0]) - 3.2, 0), z) - 1.35
        yan = np.abs(q[:, 0])
        delik = np.minimum(delik, np.where((yan > 9) & (yan < 23.5), np.hypot((yan - 9.5 + 1.35) % 2.7 - 1.35, z) - 0.72, 9.0))
        delik = (yumuşak_basamak(0.10, -0.10, delik) * altta)[:, None]
        f0 = np.where(metal, np.array([0.40, 0.41, 0.44], F), F(0.045)) * (1 - 0.97 * delik)
        return dict(renk=np.where(metal, F(0.03), F(0.004)).astype(F) * (1 - 0.8 * delik) * np.ones((len(q), 3), F),
                    f0=f0.astype(F), alfa=np.where(metal[:, 0], 0.30, 0.02), ışıma=(r * m).astype(F))

    return Nesne([(Levha(en, boy, kalın, 11.0), boya)], (*konum, yükseklik), döndür_z(yön), "telefon", örnek=2)
