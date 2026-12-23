#!/usr/bin/env python3
"""sina.py — sair.mjs'nin tamsayı ağının bağımsız ikinci bir uygulaması (yalnızca Python, numpy yok).

Amaç: "bit bit aynı" sözünü sınamak. Bu dosya sair.bin'i kendisi okur, ağı ve örneklemeyi
belgelerdeki kurallarla yeniden yazar; aynı girdiler için sair.mjs ile aynı gizli durumları,
aynı logit'leri, aynı log-olasılıkları ve aynı tohumla aynı harf dizisini üretmelidir.

    node sina_js.mjs > js.txt && python3 sina.py > py.txt && cmp js.txt py.txt
ya da kısaca:
    python3 sina.py --karsilastir        (node'u kendisi çağırır)

32 bitlik taşma, her işlemden sonra s32() ile benzetilir; kesir() 64 bitlik ara değerle
⌊x·y / 65536⌋'dır (Python tamsayıları sınırsız olduğundan doğrudan yazılır).
"""
import os, subprocess, sys

BURASI = os.path.dirname(os.path.abspath(__file__))


def s32(x):
    x &= 0xFFFFFFFF
    return x - (1 << 32) if x & 0x80000000 else x


def kesir(x, y):
    return s32((x * y) >> 16)


class Ag:
    def __init__(s, b):
        assert b[:5] == bytes([0xDE, 0x41, 0xDD, 0x52, 1])
        p = 5
        s.H, V, F = b[p], b[p + 1], b[p + 2]; p += 3
        s.I = sum(b[p:p + F]); p += F
        bicim = [tuple(b[p + 3 * i:p + 3 * i + 3]) for i in range(3)]; p += 9
        biKes, boKes, tanhAdim, s.tanhN = b[p:p + 4]; p += 4
        H, G = s.H, 3 * s.H
        q = p * 8

        def ac(n, bc):
            nonlocal q
            bit, carpan, kay = bc
            o = []
            for _ in range(n):
                k = ((b[q >> 3] | (b[(q >> 3) + 1] << 8)) >> (q & 7)) & ((1 << bit) - 1)
                o.append(k * carpan - kay); q += bit
            q = (q + 7) & ~7
            return o
        s.Wi = ac(G * s.I, bicim[0]); s.Wh = ac(G * H, bicim[1]); s.Wo = ac(32 * H, bicim[2])
        p = q >> 3
        ei, eh, eo = b[p:p + G], b[p + G:p + 2 * G], b[p + 2 * G:p + 2 * G + 32]; p += 2 * G + 32
        sb = lambda x: x - 256 if x > 127 else x
        s.Bi = [sb(x) << (16 - biKes) for x in b[p:p + G]]; p += G
        s.Bo = [sb(x) << (16 - boKes) for x in b[p:p + 32]]; p += 32

        def cizelge(n):
            nonlocal p
            t = [b[p + 2 * i] | (b[p + 2 * i + 1] << 8) for i in range(n)]; p += 2 * n
            return t
        s.T = cizelge(s.tanhN + 1); s.E = cizelge(33); s.L = cizelge(33)
        assert p == len(b)
        s.kay = 16 - tanhAdim; s.maske = (1 << s.kay) - 1

        def olcek(e):
            M = 2 * s.E[32 - 2 * (e & 15)]; k = (e >> 4) - 12
            return M << k if k >= 0 else M >> -k
        s.Si = [olcek(e) for e in ei]; s.Sh = [olcek(e) for e in eh]; s.So = [olcek(e) for e in eo]

    def tanh(s, x):
        a = -x if x < 0 else x
        k = a >> s.kay
        t = s.T[s.tanhN] if k >= s.tanhN else s.T[k] + (((s.T[k + 1] - s.T[k]) * (a & s.maske)) >> s.kay)
        return -t if x < 0 else t

    def sig(s, x):
        return (65536 + s.tanh(x >> 1)) >> 1

    def us2(s, d):
        a = -d; n = a >> 16
        if n > 16: return 0
        k = (a >> 11) & 31; r = a & 2047
        return (s.E[k] - (((s.E[k] - s.E[k + 1]) * r) >> 11)) >> n

    def log2(s, v):
        p = 0
        while (v >> (p + 1)) > 0: p += 1
        w = v >> (p - 13) if p >= 13 else v << (13 - p)
        k = (w - 8192) >> 8; r = w & 255
        return ((p - 16) << 16) + s.L[k] + (((s.L[k + 1] - s.L[k]) * r) >> 8)

    def adim(s, h, g):
        H, G, I = s.H, 3 * s.H, s.I
        gi = (g[0], 32 + g[1], 45 + g[2], 50 + g[3])
        E = [0] * G; Y = [0] * G
        for i in range(G):
            w = s.Wi[i * I:(i + 1) * I]
            E[i] = s32((w[gi[0]] + w[gi[1]] + w[gi[2]] + w[gi[3]]) * s.Si[i] + s.Bi[i])
            t = sum(a * b for a, b in zip(s.Wh[i * H:(i + 1) * H], h))
            Y[i] = kesir(s32(t), s.Sh[i])
        for k in range(H):
            r = s.sig(s32(E[k] + Y[k])); z = s.sig(s32(E[H + k] + Y[H + k]))
            n = s.tanh(s32(E[2 * H + k] + kesir(r, Y[2 * H + k])))
            h[k] = s32(n + kesir(z, s32(h[k] - n)))
        return [s32(kesir(s32(sum(a * b for a, b in zip(s.Wo[c * H:(c + 1) * H], h))), s.So[c]) + s.Bo[c])
                for c in range(32)]

    def logp(s, logit, c):
        en = max(logit)
        top = sum(s.us2(kesir(l - en, 94548)) for l in logit)
        return kesir(logit[c] - en, 94548) - s.log2(top)

    def ornekle(s, logit, izin, sicaklik, r):
        en = max(l for l, i in zip(logit, izin) if i)
        K = 94548 * 100 // sicaklik
        w = [s.us2(kesir(l - en, K)) if i else 0 for l, i in zip(logit, izin)]
        u = rastgele(r) % sum(w)
        for c, x in enumerate(w):
            u -= x
            if u < 0: return c
        return 31


def rastgele(r):
    x = r[0]
    x = s32(x ^ (x << 13)); x = s32(x ^ ((x >> 17) & 0x7FFF)); x = s32(x ^ (x << 5))
    r[0] = x
    return x & 0x7FFFFFFF


def rastgele_kur(tohum):
    r = [s32(tohum ^ 0x2545F491) or 1]
    for _ in range(8): rastgele(r)
    return r


ALFABE = "¶\n abcçdefgğhıijklmnoöprsştuüvyz"


def sinama_ciktisi(yol):
    """sina_js.mjs ile aynı sınama: bir dizeyi besler, sonra 300 harf örnekler."""
    m = Ag(open(yol, "rb").read())
    out = []
    h = [0] * m.H
    metin = "kaşların karasına gül koydum arasına"
    onceki = 0
    for i, ch in enumerate(metin[::-1] + "\n"):
        c = ALFABE.index(ch)
        logit = m.adim(h, (onceki, 7, 0, 0))
        out.append(f"{i} {c} {m.logp(logit, c)} {sum(h) & 0xFFFFFFFF} {logit[c]}")
        onceki = c
    r = rastgele_kur(12345)
    izin = [1] * 32
    harfler = []
    for i in range(300):
        logit = m.adim(h, (onceki, i % 13, i % 5, i % 3))
        c = m.ornekle(logit, izin, 80, r)
        harfler.append(ALFABE[c]); onceki = c
    out.append("".join(harfler).replace("\n", "/"))
    out.append(" ".join(str(x) for x in h))
    return "\n".join(out)


if __name__ == "__main__":
    yol = os.path.join(BURASI, "sair.bin")
    py = sinama_ciktisi(yol)
    if "--karsilastir" in sys.argv:
        js = subprocess.run(["node", os.path.join(BURASI, "sina_js.mjs"), yol], capture_output=True,
                            text=True, check=True).stdout.strip()
        if js == py:
            print(f"aynı: {len(py.splitlines())} satır, {len(py)} harf (Python ve JavaScript bit bit aynı)")
        else:
            for i, (a, b) in enumerate(zip(js.splitlines(), py.splitlines())):
                if a != b: print("ilk fark, satır", i, "\n js:", a[:200], "\n py:", b[:200]); break
            sys.exit(1)
    else:
        print(py)
