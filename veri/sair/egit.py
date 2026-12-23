#!/usr/bin/env python3
"""egit.py — Şair'in eğitimi: derlem.txt → sair.bin

Şair, harf harf yazan küçük bir yinelemeli sinir ağıdır (GRU). Ağırlıkları eğitim sırasında
birkaç bite sıkıştırılır (düz geçişli kestirici, "straight-through estimator"): eğitimin her
adımında ağ, kâğıda basılacak olan tamsayı ağırlıklarla çalışır. Satır ölçekleri 8 bitlik
logaritmik kodlara, eğilimler (bias) 1/16'lık adımlara yuvarlanır. Sonuçta ağın bütün
sayıları tamsayıdır; sair.mjs onları yalnızca 32 bitlik tamsayı işlemleriyle çalıştırır.

Kullanım:
    python3 egit.py                       # öntanımlı ayarlarla eğit, sair.bin yaz
    python3 egit.py --bit 3 --H 74 --devir 60 --cikti deneme.bin

Gerekenler: Python 3, PyTorch (işlemci sürümü yeter), numpy. gcc varsa hizli_gru.c derlenip
kullanılır (2-3 kat hız); yoksa PyTorch'un kendi GRU'su kullanılır. Sonuç tohum ve iş
parçacığı sayısı aynı olduğunda yinelenebilir.

Ağın gördüğü biçim (sair.mjs ile aynı):
  * Her dize TERSİNDEN yazılır: ağ dizenin son harfiyle başlar. Böylece kafiye en başta
    seçilir, dizenin geri kalanı ona göre doldurulur.
  * Harfler: 0 = kıta sonu (¶), 1 = dize sonu, 2 = boşluk, 3.. = a b c ç d e f g ğ h ı i j k l
    m n o ö p r s ş t u ü v y z.
  * Her adımda ağa dört bilgi girer: son harf, dizede kalan hece sayısı (0..12), dizenin
    kıtadaki yeri (0..3; dörtlük değilse 4), şiirin türü (0 türkü/mani, 1 âşık, 2 tekke).
"""
import argparse, ctypes, gzip, math, os, random, re, struct, subprocess, sys, tempfile, time, zlib
import numpy as np
import torch
import torch.nn.functional as Fn

BURASI = os.path.dirname(os.path.abspath(__file__))
ALFABE = "¶\n abcçdefgğhıijklmnoöprsştuüvyz"
KOD = {c: i for i, c in enumerate(ALFABE)}
UNLU = set("aeıioöuü")
V = 32
OBEKLER = (32, 13, 5, 3)          # girdi öbekleri: harf, kalan hece, dize yeri, tür
YAN_BILGI = True                  # False: ağa yalnızca harf girer (karşılaştırma deneyleri için)
TUR = {"turku": 0, "asik": 1, "tekke": 2}


def hece(s):
    return sum(c in UNLU for c in s)

# ------------------------------------------------------------------ derlem

def derlem_oku(yol):
    """[(tür, ad, [[dize, ...], ...]), ...]"""
    acik = gzip.open if yol.endswith(".gz") else open
    with acik(yol, "rt", encoding="utf-8") as f:
        metin = f.read()
    siirler = []
    for parca in re.split(r"^# ", metin, flags=re.M)[1:]:
        bas, _, govde = parca.partition("\n")
        p = [q.strip() for q in bas.split("|")]
        siirler.append((p[0], p[1], [k.split("\n") for k in govde.strip().split("\n\n")]))
    return siirler


def ayir(siirler, oran=0.08):
    """Şiir düzeyinde ayırma (adın CRC-32'sine göre, her zaman aynı). Sınama kıtalarından,
    eğitimde aynen geçen bir dizeyi taşıyanlar atılır: ezberden ölçüm şişmesin."""
    egitim, sinama = [], []
    for s in siirler:
        (sinama if zlib.crc32(s[1].encode()) % 1000 < oran * 1000 else egitim).append(s)
    dizeler = {d for _, _, ks in egitim for k in ks for d in k}
    sinama = [(t, a, [k for k in ks if not any(d in dizeler and " " in d for d in k)])
              for t, a, ks in sinama]
    return egitim, [s for s in sinama if s[2]]


def kodla(tur, kita):
    """Bir kıtayı ağın girdi dizinlerine (T×4) ve hedef harflere (T) çevirir."""
    x, y, kal, yer = [0], [], [], []
    n = len(kita)
    for i, d in enumerate(kita):
        k = min(hece(d), 12)
        y_ = i if n == 4 else 4
        kal.append(k); yer.append(y_)
        for ch in reversed(d):
            y.append(KOD[ch]); x.append(KOD[ch])
            if ch in UNLU: k -= 1
            kal.append(k); yer.append(y_)
        y.append(1 if i < n - 1 else 0)
        if i < n - 1: x.append(1)
    m = len(x)
    X = np.array([x, [32 + q for q in kal[:m]], [45 + q for q in yer[:m]], [50 + TUR[tur]] * m],
                 dtype=np.int32).T
    if not YAN_BILGI: X = X[:, :1].copy()
    return X, np.array(y, dtype=np.int64)


def hazirla(siirler):
    return [kodla(t, k) for t, _, ks in siirler for k in ks]


def yigin(L):
    T = max(len(e[1]) for e in L); B = len(L)
    F = 4 if YAN_BILGI else 1
    x = np.zeros((T, B, F), dtype=np.int32); x[:, :] = (0, 32, 45, 50)[:F]
    y = np.full((T, B), -100, dtype=np.int64)
    for b, (xx, yy) in enumerate(L):
        x[:len(yy), b] = xx; y[:len(yy), b] = yy
    return torch.from_numpy(x), torch.from_numpy(y)


def yiginlar(L, B, rs, karistir=True):
    s = sorted(range(len(L)), key=lambda i: len(L[i][1]) + (rs.random() * 8 if karistir else 0))
    g = [s[i:i + B] for i in range(0, len(s), B)]
    if karistir: rs.shuffle(g)
    return [[L[i] for i in q] for q in g]

# ------------------------------------------------------------------ GRU çekirdeği

_C = None

def cekirdek():
    """hizli_gru.c'yi derleyip yükler; olmazsa None."""
    global _C
    if _C is not None: return _C or None
    _C = False
    kaynak = os.path.join(BURASI, "hizli_gru.c")
    with tempfile.TemporaryDirectory(prefix="sair_") as d:   # yüklendikten sonra silinir
        so = os.path.join(d, "hizli_gru.so")
        try:
            subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-shared", "-fPIC", "-o", so,
                            kaynak, "-lmvec", "-lm"], check=True, capture_output=True)
            _C = ctypes.CDLL(so)
        except Exception as e:
            print("hizli_gru.c derlenemedi, PyTorch GRU'su kullanılacak:", e)
    return _C or None


def _p(t): return ctypes.c_void_p(t.data_ptr())


class _HizliGRU(torch.autograd.Function):
    @staticmethod
    def forward(c, idx, Wi, Wh, b):
        L = cekirdek(); T, B, F = idx.shape; H = Wh.shape[1]
        WiT = Wi.t().contiguous(); WhT = Wh.t().contiguous(); Whc = Wh.contiguous(); b = b.contiguous()
        h = torch.zeros(T + 1, B, H); R, Z, N, Y = (torch.empty(T, B, H) for _ in range(4))
        L.ileri(T, B, H, F, _p(idx), _p(WiT), _p(WhT), _p(b), _p(h), _p(R), _p(Z), _p(N), _p(Y))
        c.s = (idx, Whc, h, R, Z, N, Y, Wi.shape[1]); return h[1:]

    @staticmethod
    def backward(c, g):
        L = cekirdek(); idx, Wh, h, R, Z, N, Y, I = c.s; T, B, F = idx.shape; H = Wh.shape[1]
        g = g.contiguous(); gWiT = torch.zeros(I, 3 * H); gb = torch.zeros(3 * H)
        dY = torch.empty(T, B, 3 * H)
        L.geri(T, B, H, F, I, _p(idx), _p(Wh), _p(h), _p(R), _p(Z), _p(N), _p(Y), _p(g), _p(gWiT), _p(gb), _p(dY))
        return None, gWiT.t(), dY.view(-1, 3 * H).t() @ h[:-1].reshape(-1, H), gb


def gru(idx, Wi, Wh, b):
    """GRU (PyTorch tanımı, b_hn = 0). idx: T×B×4 girdi dizinleri → T×B×H."""
    H = Wh.shape[1]
    if cekirdek():
        Hp = (H + 15) // 16 * 16; d = Hp - H
        if d:
            Wi = Fn.pad(Wi.view(3, H, -1), (0, 0, 0, d)).reshape(3 * Hp, -1)
            Wh = Fn.pad(Wh.view(3, H, H), (0, d, 0, d)).reshape(3 * Hp, Hp)
            b = Fn.pad(b.view(3, H), (0, d)).reshape(3 * Hp)
        return _HizliGRU.apply(idx, Wi, Wh, b)[:, :, :H]
    T, B, F = idx.shape
    x = torch.zeros(T, B, Wi.shape[1]); x.scatter_(2, idx.long(), 1.0)
    h0 = torch.zeros(1, B, H)
    return torch._VF.gru(x, h0, [Wi, Wh, b, torch.zeros_like(b)], True, 1, 0.0, True, False, False)[0]

# ------------------------------------------------------------------ nicemleme

class _Yuvarla(torch.autograd.Function):
    @staticmethod
    def forward(c, v): return torch.round(v)
    @staticmethod
    def backward(c, g): return g


class _Isaret(torch.autograd.Function):
    @staticmethod
    def forward(c, v): return torch.where(v >= 0, 1.0, -1.0)
    @staticmethod
    def backward(c, g): return g


yuvarla = _Yuvarla.apply

# bit sayısı → (tamsayı düzeylere çeviren işlev, dosya kodu: değer = kod·çarpan − kaydırma)
BICIM = {
    1: (lambda v: _Isaret.apply(v), 2, 1),                       # −1, +1
    2: (lambda v: 2 * yuvarla(1.99 * v - 0.5) + 1, 2, 3),        # −3, −1, 1, 3
    3: (lambda v: 2 * yuvarla(3.99 * v - 0.5) + 1, 2, 7),        # −7 … 7 (tekler)
    4: (lambda v: yuvarla(7.49 * v), 1, 7),                      # −7 … 7
}
UCLU = (lambda v: yuvarla(1.49 * v), 1, 1)                       # −1, 0, 1 (2 bitte saklanır)


def us2_cizelge():
    return [min(65535, round(65536 * 2 ** (-k / 32))) for k in range(33)]


def olcek_tamsayi(e):
    """8 bitlik ölçek kodu → 16.16 tamsayı ölçek (sair.mjs ile aynı hesap)."""
    E = us2_cizelge()
    M = 2 * E[32 - 2 * (e & 15)]
    p = (e >> 4) - 12
    return M << p if p >= 0 else M >> (-p)


OLCEK_TABLO = torch.tensor([olcek_tamsayi(e) / 65536 for e in range(256)], dtype=torch.float64).float()


def olcek(ls):
    """log2 ölçek parametresi → 8 bitlik koda yuvarlanmış ölçek (düz geçişli)."""
    e = yuvarla(torch.clamp(16 * ls + 192, 0, 255))
    kesin = 2 ** ((e - 192) / 16)
    return kesin + (OLCEK_TABLO[e.detach().long()] - kesin).detach(), e.detach().long()


def egilim(b, kesir):
    m = 2 ** kesir
    return yuvarla(torch.clamp(b * m, -128, 127)) / m

# ------------------------------------------------------------------ model

class Sair:
    def __init__(s, H, bit, bit_girdi, uretec):
        s.H, s.bit, s.bit_girdi = H, bit, bit_girdi
        I = sum(OBEKLER); G = 3 * H
        s.niceleyici = BICIM[bit] if bit > 0 else UCLU
        s.niceleyici_g = (BICIM[bit_girdi] if bit_girdi > 0 else UCLU)
        bas = {1: 1.0, 2: 0.7, 3: 0.5, 4: 0.5}
        def ilk(n, m, b): return ((torch.rand(n, m, generator=uretec) * 2 - 1) * bas[max(b, 1)]).requires_grad_()
        s.Vi, s.Vh, s.Vo = ilk(G, I, bit_girdi), ilk(G, H, bit), ilk(V, H, bit)
        # başlangıç ölçekleri (tamsayı düzey başına), log2 cinsinden
        bol = {1: 1, 2: 3, 3: 7, 4: 7}
        ort = {1: 1.0, 2: 1.0, 3: 2.5, 4: 2.5}
        def ls(n, a, b): return torch.full((n,), math.log2(a * ort[max(b, 1)] / bol[max(b, 1)])).requires_grad_()
        s.li = ls(G, 0.45, bit_girdi); s.lh = ls(G, 1 / math.sqrt(H), bit); s.lo = ls(V, 2.2 / math.sqrt(H), bit)
        s.bi = torch.zeros(G); s.bi[H:2 * H] = 1.0; s.bi.requires_grad_()
        s.bo = torch.zeros(V, requires_grad=True)

    def agirliklar(s):
        return [s.Vi, s.Vh, s.Vo]

    def digerleri(s):
        return [s.li, s.lh, s.lo, s.bi, s.bo]

    def tamsayi(s):
        """Kâğıda basılacak tamsayılar: (Qi, Qh, Qo, ei, eh, eo, bi, bo)"""
        qi = s.niceleyici_g[0](s.Vi); qh = s.niceleyici[0](s.Vh); qo = s.niceleyici[0](s.Vo)
        return qi, qh, qo

    def ileri(s, x):
        qi, qh, qo = s.tamsayi()
        si, _ = olcek(s.li); sh, _ = olcek(s.lh); so, _ = olcek(s.lo)
        Wi = qi * si[:, None]; Wh = qh * sh[:, None]; Wo = qo * so[:, None]
        h = gru(x, Wi, Wh, egilim(s.bi, 4))
        return h @ Wo.t() + egilim(s.bo, 3)

    def bayt(s):
        H = s.H; I = sum(OBEKLER); G = 3 * H
        b = lambda n: max(n, 1) if n != 0 else 2
        return ((G * I * b(s.bit_girdi) + 7) // 8 + (G * H * b(s.bit) + 7) // 8 + (V * H * b(s.bit) + 7) // 8
                + 2 * G + V + G + V)


def kayip(model, x, y):
    return Fn.cross_entropy(model.ileri(x).reshape(-1, V), y.view(-1), ignore_index=-100)


@torch.no_grad()
def olc(model, yiginlar_):
    top = 0.0; n = 0
    for x, y in yiginlar_:
        o = model.ileri(x)
        top += Fn.cross_entropy(o.reshape(-1, V), y.view(-1), reduction="sum", ignore_index=-100).item()
        n += int((y >= 0).sum())
    return top / n / math.log(2)

# ------------------------------------------------------------------ sair.bin

def tanh_cizelge(adim, n):
    return [min(65535, round(65536 * math.tanh(k / 2 ** adim))) for k in range(n + 1)]


def log2_cizelge():
    return [min(65535, round(65536 * math.log2(1 + k / 32))) for k in range(33)]


def paketle(kodlar, bit):
    """Kodları en düşük bit önce gelecek biçimde art arda dizer."""
    out = bytearray((len(kodlar) * bit + 7) // 8)
    p = 0
    for c in kodlar:
        for i in range(bit):
            if (c >> i) & 1: out[(p + i) >> 3] |= 1 << ((p + i) & 7)
        p += bit
    return bytes(out)


@torch.no_grad()
def yaz(model, yol, tanh_adim=4, tanh_n=128):
    H = model.H; G = 3 * H
    qi, qh, qo = [t.round().long() for t in model.tamsayi()]
    _, ei = olcek(model.li); _, eh = olcek(model.lh); _, eo = olcek(model.lo)
    bi = torch.round(torch.clamp(model.bi * 16, -128, 127)).long()
    bo = torch.round(torch.clamp(model.bo * 8, -128, 127)).long()
    def bicim(bit):
        if bit == 0: return 2, 1, 1          # üçlü: 2 bitte −1, 0, 1
        _, c, k = BICIM[bit]; return bit, c, k
    bas = bytearray(b"\xde\x41\xdd\x52")    # "ŞAİR" (Windows-1254)
    bas += bytes([1, H, V, len(OBEKLER), *OBEKLER])
    govde = bytearray()
    for q, bit in ((qi, model.bit_girdi), (qh, model.bit), (qo, model.bit)):
        b, c, k = bicim(bit)
        bas += bytes([b, c, k])
        kod = ((q.flatten() + k) // c).tolist()
        assert all(0 <= x < 2 ** b for x in kod) and ((q.flatten() + k) % c == 0).all()
        govde += paketle(kod, b)
    bas += bytes([4, 3, tanh_adim, tanh_n])
    govde += bytes(ei.tolist()) + bytes(eh.tolist()) + bytes(eo.tolist())
    govde += struct.pack(f"<{G}b", *bi.tolist()) + struct.pack(f"<{V}b", *bo.tolist())
    for c in (tanh_cizelge(tanh_adim, tanh_n), us2_cizelge(), log2_cizelge()):
        govde += struct.pack(f"<{len(c)}H", *c)
    with open(yol, "wb") as f:
        f.write(bas + govde)
    return len(bas) + len(govde)

# ------------------------------------------------------------------ ana

def ana():
    a = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    a.add_argument("--derlem", default=os.path.join(BURASI, "derlem.txt"))
    a.add_argument("--cikti", default=os.path.join(BURASI, "sair.bin"))
    a.add_argument("--H", type=int, default=62, help="gizli birim sayısı")
    a.add_argument("--bit", type=int, default=4, help="ağırlık biti: 1, 2, 3, 4 (0 = üçlü)")
    a.add_argument("--bit-girdi", type=int, default=None, help="girdi ağırlıklarının biti")
    a.add_argument("--devir", type=float, default=120)
    a.add_argument("--B", type=int, default=48, help="yığın boyu (kıta)")
    a.add_argument("--lr", type=float, default=1e-2)
    a.add_argument("--lr2", type=float, default=4e-3, help="ölçek ve eğilimlerin öğrenme hızı")
    a.add_argument("--tohum", type=int, default=1)
    a.add_argument("--is", dest="is_", type=int, default=1, help="iş parçacığı")
    a.add_argument("--ara", type=int, default=10, help="kaç devirde bir ölçülsün")
    a.add_argument("--kayit", default="", help="eğitilmiş ağın PyTorch kaydı (isteğe bağlı)")
    a.add_argument("--butce", type=int, default=0,
                   help="verilirse H, sair.bin bu kadar bayta sığacak en büyük çift sayı seçilir")
    a.add_argument("--yan-bilgi", type=int, default=1,
                   help="0: ağa kalan hece, yer ve tür verilmez (karşılaştırma için; sair.mjs bu ağı açamaz)")
    A = a.parse_args()
    if A.bit_girdi is None: A.bit_girdi = A.bit
    global OBEKLER, YAN_BILGI
    if not A.yan_bilgi: OBEKLER = (32,); YAN_BILGI = False
    if A.butce:
        ek = 4 + 1 + 3 + len(OBEKLER) + 9 + 4 + 2 * (129 + 33 + 33)       # başlık ve çizelgeler
        A.H = max(h for h in range(8, 256, 2)
                  if Sair(h, A.bit, A.bit_girdi, torch.Generator()).bayt() + ek <= A.butce)
    torch.set_num_threads(A.is_); torch.manual_seed(A.tohum)
    rs = random.Random(A.tohum); ur = torch.Generator().manual_seed(A.tohum)

    egitim, sinama = ayir(derlem_oku(A.derlem))
    Eg, Si = hazirla(egitim), hazirla(sinama)
    model = Sair(A.H, A.bit, A.bit_girdi, ur)
    print(f"eğitim {sum(len(e[1]) for e in Eg)} harf, sınama {sum(len(e[1]) for e in Si)} harf; "
          f"H={A.H}, {A.bit} bit, ağırlık+ölçek+eğilim {model.bayt()} bayt", flush=True)
    sinama_y = [yigin(q) for q in yiginlar(Si, 64, rs, False)]
    opt = torch.optim.Adam([{"params": model.agirliklar()}, {"params": model.digerleri()}],
                           betas=(0.9, 0.99), eps=1e-9)
    nyig = math.ceil(len(Eg) / A.B); toplam = int(A.devir * nyig); adim = 0; t0 = time.time()
    while adim < toplam:
        for q in yiginlar(Eg, A.B, rs):
            if adim >= toplam: break
            f = adim / toplam
            k = min(1.0, adim / (0.03 * toplam + 1)) * (0.5 * (1 + math.cos(math.pi * f)) * 0.98 + 0.02)
            opt.param_groups[0]["lr"] = A.lr * k; opt.param_groups[1]["lr"] = A.lr2 * k
            x, y = yigin(q)
            l = kayip(model, x, y)
            opt.zero_grad(); l.backward()
            torch.nn.utils.clip_grad_norm_(model.agirliklar() + model.digerleri(), 1.0)
            opt.step()
            with torch.no_grad():
                for v in model.agirliklar(): v.clamp_(-1, 1)
            adim += 1
            if adim % (nyig * A.ara) == 0 or adim == toplam:
                print(f"devir {adim / nyig:.0f}: sınama {olc(model, sinama_y):.4f} bit/harf "
                      f"({time.time() - t0:.0f} sn)", flush=True)
    n = yaz(model, A.cikti)
    if A.kayit:
        torch.save({"model": {k: v for k, v in vars(model).items() if torch.is_tensor(v)}, "A": vars(A)},
                   A.kayit)
    print(f"{A.cikti}: {n} bayt")


if __name__ == "__main__":
    ana()
