#!/usr/bin/env python3
"""ngram.py — karşılaştırma: aynı bayt bütçesinde harf n-gram modeli (geliştirme aracı).

Şair'in ağıyla aynı veriyi, aynı biçimi (dizeler tersinden, dize sonu ve kıta sonu birer harf)
ve aynı sınama kıtalarını kullanır; yan bilgi (kalan hece, dize yeri, tür) VERMEZ.

Model: aradeğerli Kneser–Ney (indirim 0,75), bağlam uzunluğu en çok 6 harf. Bütçe için
budanır: 2 harften uzun bir bağlam ancak eğitimde en az `eşik` kez geçtiyse saklanır.
Saklama maliyeti cömert (n-gram lehine) bir tahmindir:
  her (bağlam, harf) girdisi: 5 bit harf + 6 bit nicemli olasılık = 11 bit
  her bağlam: 16 bit karma anahtar + 8 bit geri çekilme ağırlığı + 8 bit girdi sayısı = 32 bit
(Olasılıklar ölçülürken nicemlenmez; yani n-gram'ın sonucu gerçekte biraz daha kötü olur.)

    python3 ngram.py [--butce 12800]
"""
import argparse, collections, math, os, re, zlib

ALFABE = "¶\n abcçdefgğhıijklmnoöprsştuüvyz"
KOD = {c: i for i, c in enumerate(ALFABE)}
NMAX = 7


def derlem_oku(yol):
    """egit.py'deki ile aynı."""
    with open(yol, encoding="utf-8") as f:
        metin = f.read()
    siirler = []
    for parca in re.split(r"^# ", metin, flags=re.M)[1:]:
        bas, _, govde = parca.partition("\n")
        p = [q.strip() for q in bas.split("|")]
        siirler.append((p[0], p[1], [k.split("\n") for k in govde.strip().split("\n\n")]))
    return siirler


def ayir(siirler, oran=0.08):
    """egit.py'deki ile aynı ayırma (şiir adının CRC-32'si)."""
    egitim, sinama = [], []
    for s in siirler:
        (sinama if zlib.crc32(s[1].encode()) % 1000 < oran * 1000 else egitim).append(s)
    dizeler = {d for _, _, ks in egitim for k in ks for d in k}
    sinama = [(t, a, [k for k in ks if not any(d in dizeler and " " in d for d in k)])
              for t, a, ks in sinama]
    return egitim, [s for s in sinama if s[2]]


def diziler(siirler):
    return [[0] + [KOD[c] for c in "\n".join(d[::-1] for d in k)] + [0] for _, _, ks in siirler for k in ks]


def say(D):
    C = [collections.defaultdict(collections.Counter) for _ in range(NMAX)]
    for d in D:
        for i in range(1, len(d)):
            for n in range(NMAX):
                if i - n < 0: break
                C[n][tuple(d[i - n:i])][d[i]] += 1
    return C


def kn_sayimlari(C, N):
    """Kneser–Ney: alt düzeylerde 'kaç farklı bağlamın ardından geldi' sayıları."""
    K = [None] * N; K[N - 1] = C[N - 1]
    for n in range(N - 2, -1, -1):
        t = collections.defaultdict(collections.Counter)
        for b, c in C[n + 1].items():
            for s in c: t[b[1:]][s] += 1
        for b, c in C[n].items():
            if b and b[0] == 0: t[b] = c      # kıta başı bağlamları için gerçek sayımlar
        K[n] = t
    return K


def degerlendir(C, T, N, esik, D=0.75):
    K = kn_sayimlari(C, N)
    sakla = [set(K[0]), set(K[1])] + [{b for b in K[n] if sum(C[n][b].values()) >= esik}
                                      for n in range(2, N)]
    girdi = sum(len(K[n][b]) for n in range(N) for b in sakla[n])
    baglam = sum(len(s) for s in sakla)
    bayt = (girdi * 11 + baglam * 32) / 8
    top = 0.0; m = 0
    for d in T:
        for i in range(1, len(d)):
            p = 1 / 32
            for n in range(N):
                if i - n < 0: break
                b = tuple(d[i - n:i])
                if b not in sakla[n]: break
                c = K[n][b]; tt = sum(c.values()); u = len(c)
                p = (max(c.get(d[i], 0) - D, 0) + D * u * p) / tt
            top -= math.log2(p); m += 1
    return top / m, bayt, girdi, baglam


def ana():
    a = argparse.ArgumentParser()
    a.add_argument("--butce", type=float, default=12800)
    a.add_argument("--derlem", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "derlem.txt"))
    A = a.parse_args()
    egitim, sinama = ayir(derlem_oku(A.derlem))
    E, T = diziler(egitim), diziler(sinama)
    C = say(E)
    print(f"sınama: {sum(len(d) - 1 for d in T)} harf")
    print("budamasız (sınırsız bellek):")
    for N in (3, 4, 5, 6, 7):
        b, by, g, bg = degerlendir(C, T, N, 1)
        print(f"  bağlam {N - 1} harf: {b:.4f} bit/harf, {by / 1024:.0f} KB ({g} girdi)", flush=True)
    print(f"{A.butce:.0f} bayt bütçeyle (her bağlam uzunluğu için bütçeye sığan en küçük eşik):")
    en = None
    for N in (3, 4, 5, 6, 7):
        for esik in (1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024, 2048):
            b, by, g, bg = degerlendir(C, T, N, esik)
            if by <= A.butce:
                print(f"  bağlam {N - 1} harf, eşik {esik}: {b:.4f} bit/harf, {by:.0f} bayt, "
                      f"{g} girdi, {bg} bağlam", flush=True)
                if en is None or b < en[0]: en = (b, N - 1, esik, by)
                break
    print(f"en iyisi: bağlam {en[1]} harf, eşik {en[2]}: {en[0]:.4f} bit/harf ({en[3]:.0f} bayt)")


if __name__ == "__main__":
    ana()
