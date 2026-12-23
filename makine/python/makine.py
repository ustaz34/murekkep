#!/usr/bin/env python3
"""Mürekkep makinesi, Python ile. Tarifi belgeler/makine.md dosyasındadır.

    python3 makine.py ham.img                                uçbirimde çalıştırır
    python3 makine.py ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
    python3 makine.py --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)

Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaştırıp aşağı iner, PgUp geri çıkar.
"""
import os, re, select, sys, termios, time, tty
from array import array
from zlib import crc32

BELLEK = 1 << 23

# ------------------------------------------------------------------------------ makine


def kırp(v):
    """Taşan bitleri atar; geriye işaretli 32 bitlik sayı kalır."""
    return (v + 0x80000000 & 0xFFFFFFFF) - 0x80000000


def böl(x, y):
    """Sıfıra doğru kesen bölme; sıfıra bölüm 0'dır."""
    b = abs(x) // abs(y) if y else 0
    return b if (x < 0) == (y < 0) else -b


class Makine:
    def __init__(self, görüntü, aygıtlar):
        self.M = bytearray(BELLEK)                  # bellek
        self.W = memoryview(self.M).cast("i")       # aynı bellek, sözcük sözcük
        self.R = [0] * 65536                        # yazmaçlar
        self.yığın = []                             # dönüş yığını
        self.pc = self.f = 0                        # pc burada bayt değil sözcük sayar
        self.sayaç = 0
        self.durdu = False
        self.aygıtlar = aygıtlar
        self.M[: len(görüntü)] = görüntü

    def kes(self, neden):
        """4 adresinde yazılı işe geçer; orada bir şey yazmıyorsa makine durur."""
        if self.W[1] == 0:
            self.durdu = True
        else:
            self.yığın.clear()
            self.pc, self.f, self.R[0] = self.W[1] & 65535, 0, neden

    def yürüt(self, n):
        """En çok n komut yürütür. Sık geçen komutlar öne alınmıştır: Python sırayla bakar."""
        M, W, R, yığın, pc, f = self.M, self.W, self.R, self.yığın, self.pc, self.f
        for _ in range(n):
            k = W[pc]
            pc = pc + 1 & 0x1FFFFF
            self.sayaç += 1
            a = f + (k >> 8 & 255)
            x = R[f + (k >> 16 & 255)]
            y = k >> 24 if k & 128 else R[f + (k >> 24 & 255)]
            match k & 31:
                case 3: R[a] = kırp(x + y)                                      # TOPLA
                case 25:                                                        # SIFIRSA
                    if R[a] == 0: pc = pc + (k >> 16) & 0x1FFFFF
                case 26:                                                        # DOLUYSA
                    if R[a] != 0: pc = pc + (k >> 16) & 0x1FFFFF
                case 15: R[a] = int(x == y)                                     # EŞİT
                case 18: R[a] = M[x + y & 0x7FFFFF]                             # OKU
                case 22: R[a] = W[k >> 16 & 65535]                              # GENELDEN
                case 23: W[k >> 16 & 65535] = R[a]                              # GENELE
                case 1: R[a] = k >> 16                                          # AL
                case 16: R[a] = int(x < y)                                      # KÜÇÜK
                case 29:                                                        # DÖN
                    R[f] = y
                    if not yığın:
                        self.durdu = True
                        break
                    pc, f = yığın.pop()
                case 27 | 28 as no:                                             # ÇAĞIR, ÇAĞIRT
                    yığın.append((pc, f))
                    pc, f = (k >> 16 if no == 27 else x) & 65535, a
                    if len(yığın) > 4096 or f > 65024:
                        self.pc, self.f = pc, f
                        self.kes(2)
                        pc, f = self.pc, self.f
                        if self.durdu: break
                case 9: R[a] = x & y                                            # VE
                case 20: R[a] = W[(x + 4 * y & 0x7FFFFF) >> 2]                  # OKU4
                case 24: pc = pc + (k >> 16) & 0x1FFFFF                         # GİT
                case 17: R[a] = int(x <= y)                                     # ENÇOK
                case 5: R[a] = kırp(x * y)                                      # ÇARP
                case 4: R[a] = kırp(x - y)                                      # ÇIKAR
                case 10: R[a] = x | y                                           # VEYA
                case 12: R[a] = kırp(x << (y & 31))                             # SOLA
                case 21: W[(x + 4 * y & 0x7FFFFF) >> 2] = R[a]                  # YAZ4
                case 2: R[a] = W[pc]; pc = pc + 1 & 0x1FFFFF                    # UZUN
                case 14: R[a] = kırp((x & 0xFFFFFFFF) >> (y & 31))              # İNDİR
                case 11: R[a] = x ^ y                                           # AYRI
                case 19: M[x + y & 0x7FFFFF] = R[a] & 255                       # YAZ
                case 13: R[a] = x >> (y & 31)                                   # SAĞA
                case 8: R[a] = kırp(x * y >> 16)                                # KESİR
                case 6: R[a] = kırp(böl(x, y))                                  # BÖL
                case 7: R[a] = y and x - y * böl(x, y)                          # KALAN
                case 30:                                                        # KOPYALA
                    p, q = R[a] & 0x7FFFFF, x & 0x7FFFFF
                    boy = min(R[f + (k >> 24 & 255)], BELLEK - p, BELLEK - q)
                    if boy > 0: M[p:p + boy] = M[q:q + boy]
                case 31:                                                        # DOLDUR
                    p = R[a] & 0x7FFFFF
                    boy = min(R[f + (k >> 24 & 255)], BELLEK - p)
                    if boy > 0: M[p:p + boy] = bytes([x & 255]) * boy
                case 0:                                                         # AYGIT
                    b, no = f + (k >> 16 & 255), k >> 24 & 255
                    if no == 0: self.durdu = True
                    else: R[a] = kırp(self.aygıtlar.yanıtla(self, no, R[b], R[b + 1], R[b + 2]))
                    if self.durdu: break
        self.pc, self.f = pc, f


# ------------------------------------------------------------------------------ aygıtlar


class Başsız:
    """Ekransız çalışmanın aygıtları: olay yoktur, saat her karede 20 ms ilerler."""
    kare = son_kare = yer = 0
    saklanan = b""

    def yanıtla(self, makine, no, s0, s1, s2):
        yer = s0 & BELLEK - 1
        if no == 1: return self.ekran(makine, yer)
        if no == 2: return self.saat()[s0] if 0 <= s0 < 3 else 0
        if no == 3: return self.olay()
        if no == 7 and s1 > 0: self.sakla(bytes(makine.M[yer:yer + s1]))
        if no == 8:
            konan = self.saklanan[:max(0, min(s1, BELLEK - yer))]
            makine.M[yer:yer + len(konan)] = konan
            return len(konan)
        if no == 9: return 512
        if no == 10: sys.stderr.buffer.write(bytes([s0 & 255]))
        return 0

    def ekran(self, makine, yer):
        self.kare += 1
        self.yer = yer
        makine.durdu = self.kare == self.son_kare
        return 20 * self.kare

    def saat(self): return 20 * self.kare, 19659, 43200000 + 20 * self.kare
    def olay(self): return 0
    def sakla(self, veri): self.saklanan = veri


def pbm(resim):
    """Ekranı PBM dosyası yapar; PBM'de baytın en soldaki noktası en yüksek bitidir."""
    ters = bytes(int(f"{b:08b}"[::-1], 2) for b in range(256))
    satırlar = (resim[y * 48:y * 48 + 45] for y in range(512))
    return b"P4\n360 512\n" + b"".join(satırlar).translate(ters)


# ------------------------------------------------------------------------------ uçbirim

TUŞLAR = {"\x1b[D": 1, "\x1b[C": 2, "\x1b[A": 3, "\x1b[B": 4, "\x1b[15~": 5, "\x1b[3~": 127, "\x7f": 8, "\r": 10}
BRAILLE = (1, 8), (2, 16), (4, 32), (64, 128)


class Uçbirim(Başsız):
    """Ekranı Braille harfleriyle çizer (bir harf 2 × 4 nokta), tuşları ve fareyi olaya çevirir."""

    def __init__(self, dolap):
        self.dolap = dolap                          # SAKLA'nın dosyası
        if os.path.exists(dolap): self.saklanan = open(dolap, "rb").read()
        self.açılış = self.çizildi = time.monotonic()
        self.olaylar, self.eski = [], None
        self.bakış = 0                              # 0: bütün sayfa; 1, 2, …: yakından, yarım ekran aşağıdan
        self.kapat = self.kes = False

    def ekran(self, makine, yer):
        resim = bytes(makine.M[yer:yer + 24576])
        görünüş = resim, self.bakış, os.get_terminal_size()
        if görünüş != self.eski: self.çiz(*görünüş)
        self.eski = görünüş
        time.sleep(max(0, self.çizildi + 1 / 30 - time.monotonic()))
        self.çizildi = time.monotonic()
        self.tuşlara_bak()
        return self.saat()[0]

    def saat(self):
        t = time.localtime()
        ms = int((time.monotonic() - self.açılış) * 1000)
        return ms, (int(time.time()) + t.tm_gmtoff) // 86400, (t.tm_hour * 3600 + t.tm_min * 60 + t.tm_sec) * 1000

    def olay(self): return self.olaylar.pop(0) if self.olaylar else 0

    def sakla(self, veri):
        self.saklanan = veri
        open(self.dolap, "wb").write(veri)

    def çiz(self, resim, bakış, boyut):
        sütun, satır = boyut
        en = min(360, 2 * sütun, 360 if bakış else 4 * satır * 360 // 512)      # sayfanın nokta olarak eni
        boy = 512 * en // 360
        self.en, self.sol = en, (sütun - en // 2) // 2
        self.üst = max(0, min((bakış - 1) * 2 * satır, boy - 4 * satır)) & -4
        ince, aşağı = resim, [0.0] * en
        çıktı = ["\x1b[38;2;30;28;26;48;2;244;240;230m"]
        for v in range(self.üst, min(boy, self.üst + 4 * satır)):
            if v & 3 == 0: hücre = [0x2800] * (en + 1 >> 1)
            y0, y1, sağ = v * 360 // en, (v + 1) * 360 // en, 0.0
            for u in range(en):
                # noktanın altında kalan mürekkep; yuvarlama artığı sağa ve aşağı devredilir
                x0, x1 = u * 360 // en, (u + 1) * 360 // en
                dolu = sum(resim[y * 48 + (x >> 3)] >> (x & 7) & 1 for y in range(y0, y1) for x in range(x0, x1))
                t = dolu / (y1 - y0) / (x1 - x0) + sağ + aşağı[u]
                if t >= 0.5:
                    hücre[u >> 1] |= BRAILLE[v & 3][u & 1]
                    t -= 1
                sağ = aşağı[u] = t / 2
            if v & 3 == 3 or v == boy - 1:
                çıktı.append(f"\x1b[{(v - self.üst >> 2) + 1};{self.sol + 1}H" + "".join(map(chr, hücre)))
        sys.stdout.write(("\x1b[0m\x1b[2J" if not self.eski or self.eski[1:] != (bakış, boyut) else "") + "".join(çıktı))
        sys.stdout.flush()

    def tuşlara_bak(self):
        if not select.select([0], [], [], 0)[0]: return
        for t in re.findall(r"\x1b\[[<\d;]*[A-Za-z~]|[\s\S]", os.read(0, 4096).decode(errors="ignore")):
            if t[:3] == "\x1b[<":                   # fare: düğme; sütun; satır, M bastı m kalktı
                düğme, x, y = map(int, re.findall(r"\d+", t))
                x = ((x - 1 - self.sol) * 2 + 1) * 360 // self.en
                y = ((y - 1) * 4 + 2 + self.üst) * 360 // self.en
                tür = 5 if t[-1] == "m" else 4 if düğme & 32 else 3
                if düğme < 64: self.olaylar.append(tür << 24 | min(max(x, 0), 359) << 12 | min(max(y, 0), 511))
            elif t == "\x11": self.kapat = True
            elif t == "\x04": self.kes = True
            elif t == "\x1b[6~": self.bakış += 1
            elif t == "\x1b[5~": self.bakış = max(0, self.bakış - 1)
            elif t < "\x1b" and t not in "\b\t\n\r": self.olaylar.append(7 << 24 | ord(t) + 96)
            else:
                h = TUŞLAR.get(t) or t[len(t) - 1:].encode("cp1254", "ignore")[-1:] and t.encode("cp1254", "ignore")[0]
                self.olaylar += [1 << 24 | h, 0, 2 << 24 | h]       # uçbirim kalkışı bildirmez: bir kare sonra


# ------------------------------------------------------------------------------ başlangıç


def uyum(yol, sınır):
    m = Makine(open(yol, "rb").read(), Başsız())
    m.yürüt(sınır)
    print("durdu" if m.durdu else "doldu", m.sayaç, f"{crc32(m.M):08x} {crc32(array('i', m.R)):08x}", m.pc * 4, m.f)


def başsız(yol, kare, çıktı):
    b = Başsız()
    b.son_kare = kare
    m = Makine(open(yol, "rb").read(), b)
    while not m.durdu: m.yürüt(1 << 20)
    open(çıktı, "wb").write(pbm(m.M[b.yer:b.yer + 24576]))


def uçbirimde(yol):
    u = Uçbirim(yol + ".dolap")
    m = Makine(open(yol, "rb").read(), u)
    eski = termios.tcgetattr(0)
    tty.setraw(0)
    print("\x1b[?1049h\x1b[?25l\x1b[?1002;1006h\x1b[Hkaynak derleniyor…", end="", flush=True)
    try:
        while not m.durdu and not u.kapat:
            m.yürüt(50000)
            u.tuşlara_bak()
            if u.kes: u.kes = m.kes(1)
    finally:
        print("\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l", end="", flush=True)
        termios.tcsetattr(0, termios.TCSADRAIN, eski)


match sys.argv[1:]:
    case ["--uyum", *çiftler]:
        for yol, sınır in zip(çiftler[::2], çiftler[1::2]): uyum(yol, int(sınır))
    case [yol, "--kare", kare, "--cikti", çıktı]: başsız(yol, int(kare), çıktı)
    case [yol]: uçbirimde(yol)
    case _: print(__doc__)
