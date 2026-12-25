#!/usr/bin/env python3
"""Mürekkep makinesi, Python ile. Tarifi belgeler/makine.md dosyasındadır.

    python3 makine.py ham.img                                uçbirimde çalıştırır
    python3 makine.py ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
    python3 makine.py --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)

Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
"""
import os, re, sys, time
from array import array
from select import select
from zlib import crc32

BELLEK = 1 << 23

# ---------------------------------------------------------------- makine


def kırp(v):
    """Taşan bitleri atar; geriye işaretli 32 bitlik sayı kalır."""
    return (v + 0x80000000 & 0xFFFFFFFF) - 0x80000000


def böl(x, y):
    """Sıfıra doğru keserek böler; sıfıra bölüm 0'dır."""
    b = abs(x) // abs(y) if y else 0
    return b if (x < 0) == (y < 0) else -b


class Makine:
    def __init__(self, görüntü, aygıtlar):
        self.M = bytearray(BELLEK)
        self.W = memoryview(self.M).cast("i")       # aynı bellek, sözcük sözcük
        self.R = [0] * 65536                        # yazmaçlar
        self.yığın = []
        self.pc = self.f = self.sayaç = 0           # pc bayt değil sözcük sayar
        self.durdu = False
        self.aygıtlar = aygıtlar
        self.M[: len(görüntü)] = görüntü

    def kes(self, neden):
        """4 adresinde yazılı işe geçer; orada 0 yazıyorsa makine durur."""
        self.durdu = self.W[1] == 0
        if not self.durdu:
            self.yığın.clear()
            self.pc, self.f, self.R[0] = self.W[1] & 65535, 0, neden

    def yürüt(self, n):
        """En çok n komut yürütür. Python sırayla baktığı için sık geçen komutlar öndedir."""
        M, W, R, yığın, pc, f, i = self.M, self.W, self.R, self.yığın, self.pc, self.f, 0
        for i in range(1, n + 1):
            k = W[pc]
            pc = pc + 1 & 0x1FFFFF
            a = f + (k >> 8 & 255)
            x = R[f + (k >> 16 & 255)]
            y = k >> 24 if k & 128 else R[f + (k >> 24 & 255)]
            match k & 31:
                case 3: R[a] = kırp(x + y)                              # TOPLA
                case 25:                                                # SIFIRSA
                    if R[a] == 0: pc = pc + (k >> 16) & 0x1FFFFF
                case 26:                                                # DOLUYSA
                    if R[a] != 0: pc = pc + (k >> 16) & 0x1FFFFF
                case 15: R[a] = int(x == y)                             # EŞİT
                case 18: R[a] = M[x + y & 0x7FFFFF]                     # OKU
                case 22: R[a] = W[k >> 16 & 65535]                      # GENELDEN
                case 23: W[k >> 16 & 65535] = R[a]                      # GENELE
                case 1: R[a] = k >> 16                                  # AL
                case 16: R[a] = int(x < y)                              # KÜÇÜK
                case 29:                                                # DÖN
                    R[f] = y
                    if not yığın:
                        self.durdu = True
                        break
                    pc, f = yığın.pop()
                case 27 | 28 as no:                                     # ÇAĞIR, ÇAĞIRT
                    yığın.append((pc, f))
                    pc, f = (k >> 16 if no == 27 else x) & 65535, a
                    if len(yığın) > 4096 or f > 65024:
                        self.pc, self.f = pc, f
                        self.kes(2)
                        pc, f = self.pc, self.f
                        if self.durdu: break
                case 9: R[a] = x & y                                    # VE
                case 20: R[a] = W[(x + 4 * y & 0x7FFFFF) >> 2]          # OKU4
                case 24: pc = pc + (k >> 16) & 0x1FFFFF                 # GİT
                case 17: R[a] = int(x <= y)                             # ENÇOK
                case 5: R[a] = kırp(x * y)                              # ÇARP
                case 4: R[a] = kırp(x - y)                              # ÇIKAR
                case 10: R[a] = x | y                                   # VEYA
                case 12: R[a] = kırp(x << (y & 31))                     # SOLA
                case 21: W[(x + 4 * y & 0x7FFFFF) >> 2] = R[a]          # YAZ4
                case 2:                                                 # UZUN
                    R[a] = W[pc]
                    pc = pc + 1 & 0x1FFFFF
                case 14: R[a] = kırp((x & 0xFFFFFFFF) >> (y & 31))      # İNDİR
                case 11: R[a] = x ^ y                                   # AYRI
                case 19: M[x + y & 0x7FFFFF] = R[a] & 255               # YAZ
                case 13: R[a] = x >> (y & 31)                           # SAĞA
                case 8: R[a] = kırp(x * y >> 16)                        # KESİR
                case 6: R[a] = kırp(böl(x, y))                          # BÖL
                case 7: R[a] = y and x - y * böl(x, y)                  # KALAN
                case 30:                                                # KOPYALA
                    p, q = R[a] & 0x7FFFFF, x & 0x7FFFFF
                    boy = max(0, min(R[f + (k >> 24 & 255)], BELLEK - p, BELLEK - q))
                    M[p:p + boy] = M[q:q + boy]
                case 31:                                                # DOLDUR
                    p = R[a] & 0x7FFFFF
                    boy = max(0, min(R[f + (k >> 24 & 255)], BELLEK - p))
                    M[p:p + boy] = bytes([x & 255]) * boy
                case 0:                                                 # AYGIT
                    b, no = f + (k >> 16 & 255), k >> 24 & 255
                    if no == 0: self.durdu = True
                    else: R[a] = kırp(self.aygıtlar.yanıtla(self, no, x, R[b + 1], R[b + 2]))
                    if self.durdu: break
        self.pc, self.f = pc, f
        self.sayaç += i


# ---------------------------------------------------------------- aygıtlar


class Başsız:
    """Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer."""

    def __init__(self, son_kare=0, dolap=None):
        self.kare, self.son_kare, self.yer = 0, son_kare, 0
        self.dolap = dolap                          # SAKLA'nın dosyası
        self.saklanan = open(dolap, "rb").read() if dolap and os.path.exists(dolap) else b""

    def yanıtla(self, m, no, s0, s1, s2):
        yer = s0 & 0x7FFFFF
        if no == 1: return self.ekran(m, yer)
        if no == 2: return self.saat()[s0] if 0 <= s0 < 3 else 0
        if no == 3: return self.olay()
        if no == 5: self.damla(s0, s1, s2)
        if no == 7 and s1 > 0: self.sakla(bytes(m.M[yer:yer + s1]))
        if no == 8:
            konan = self.saklanan[: max(0, min(s1, BELLEK - yer))]
            m.M[yer:yer + len(konan)] = konan
            return len(konan)
        if no == 9: return 512
        if no == 10: sys.stderr.buffer.write(bytes([s0 & 255]))
        return 0

    def ekran(self, m, yer):
        self.kare, self.yer = self.kare + 1, yer
        if self.kare == self.son_kare: m.durdu = True
        return 20 * self.kare

    def saat(self): return 20 * self.kare, 19659, 43200000 + 20 * self.kare
    def olay(self): return 0
    def damla(self, x, y, çap): pass
    def sakla(self, veri): self.saklanan = veri


def pbm(resim):
    """Ekranı PBM dosyası yapar; PBM'de en soldaki nokta baytın en yüksek bitidir."""
    ters = bytes(int(f"{b:08b}"[::-1], 2) for b in range(256))
    satırlar = (resim[y * 48:y * 48 + 45].ljust(45, b"\0") for y in range(512))
    return b"P4\n360 512\n" + b"".join(satırlar).translate(ters)


# ---------------------------------------------------------------- uçbirim

TUŞLAR = {"\x1b[D": 1, "\x1b[C": 2, "\x1b[A": 3, "\x1b[B": 4, "\x1b[15~": 5, "\x1b[3~": 127, "\x7f": 8, "\r": 10}
BRAILLE = (1, 8), (2, 16), (4, 32), (64, 128)       # bir Braille harfi 2 × 4 noktadır


def braille(resim, en, üst, alt):
    """Ekranı "en" nokta genişliğine indirir, üst … alt arasındaki satırlarını yazı olarak verir."""
    satırlar = [int.from_bytes(resim[y * 48:y * 48 + 48], "little") for y in range(512)]
    artık = [0.0] * en
    for v0 in range(üst, alt, 4):
        harfler = [0x2800] * (en // 2)
        for v in range(v0, min(v0 + 4, alt)):
            y, h, sağa = v * 360 // en, (v + 1) * 360 // en - v * 360 // en, 0.0
            dolular = [s for s in satırlar[y:y + h] if s]
            for u in range(en):
                # noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
                x, g = u * 360 // en, (u + 1) * 360 // en - u * 360 // en
                dolu = sum((s >> x & (1 << g) - 1).bit_count() for s in dolular)
                pay = dolu / (g * h) + sağa + artık[u]
                if pay >= 0.5:
                    harfler[u >> 1] |= BRAILLE[v & 3][u & 1]
                    pay -= 1
                sağa = artık[u] = pay / 2
        yield "".join(map(chr, harfler))


class Uçbirim(Başsız):
    """Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir."""

    def __init__(self, dolap):
        super().__init__(dolap=dolap)
        self.açılış = self.çizildi = time.monotonic()
        self.olaylar, self.damlalar, self.eski = [], [], None
        self.bakış = 0                              # 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
        self.en, self.üst, self.sol = 2, 0, 0       # sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk
        self.kes = self.kapat = False

    def ekran(self, m, yer):
        görünüş = bytes(m.M[yer:yer + 24576]), self.bakış, os.get_terminal_size()
        if görünüş != self.eski: self.çiz(*görünüş)
        self.eski = görünüş
        time.sleep(max(0, self.çizildi + 1 / 30 - time.monotonic()))
        self.çizildi = time.monotonic()
        self.tuşlara_bak()
        m.durdu = self.kes or self.kapat            # yürüt hemen bitsin, "uçbirimde" gereğini yapsın
        return self.saat()[0]

    def saat(self):
        gün, an = divmod(time.time() + time.localtime().tm_gmtoff, 86400)
        return int((time.monotonic() - self.açılış) * 1000), int(gün), int(an * 1000)

    def olay(self): return self.olaylar.pop(0) if self.olaylar else 0

    def damla(self, x, y, çap):
        renk = ' fill="#fff"' if çap < 0 else ""
        if çap: self.damlalar.append(f'<circle cx="{x}" cy="{y}" r="{abs(çap) / 2}"{renk}/>')
        else:
            with open(f"{self.dolap}-{time.time():.0f}.svg", "w") as d:
                d.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{x / 100}mm" height="{y / 100}mm" viewBox="0 0 {x} {y}">\n')
                d.write("\n".join(self.damlalar) + "\n</svg>\n")
            self.damlalar = []

    def sakla(self, veri):
        self.saklanan = veri
        with open(self.dolap, "wb") as d: d.write(veri)

    def çiz(self, resim, bakış, boyut):
        sütun, satır = boyut
        en = max(2, min(360, 2 * sütun, 360 if bakış else 4 * satır * 360 // 512) & -2)
        boy = 512 * en // 360
        üst = max(0, min((bakış - 1) * 2 * satır, boy - 4 * satır)) & -4
        self.en, self.üst, self.sol = en, üst, (sütun - en // 2) // 2
        aynı_yer = self.eski and self.eski[1:] == (bakış, boyut)
        çıktı = ["" if aynı_yer else "\x1b[0m\x1b[2J", "\x1b[38;2;30;28;26;48;2;244;240;230m"]
        for i, yazı in enumerate(braille(resim, en, üst, min(boy, üst + 4 * satır))):
            çıktı.append(f"\x1b[{i + 1};{self.sol + 1}H{yazı}")
        print(end="".join(çıktı), flush=True)

    def tuşlara_bak(self):
        if not select([0], [], [], 0)[0]: return
        for t in re.findall(r"\x1b\[[<\d;]*[A-Za-z~]|[\s\S]", os.read(0, 4096).decode(errors="ignore")):
            if p := re.fullmatch(r"\x1b\[<(\d+);(\d+);(\d+)([Mm])", t):  # fare: düğme; sütun; satır, sonra bastıysa M
                düğme, x, y = map(int, p.groups()[:3])
                x = min(max(((x - 1 - self.sol) * 2 + 1) * 360 // self.en, 0), 359)
                y = min(max(((y - 1) * 4 + 2 + self.üst) * 360 // self.en, 0), 511)
                tür = 5 if p[4] == "m" else 4 if düğme & 32 else 3
                if düğme < 64: self.olaylar.append(tür << 24 | x << 12 | y)
            elif t == "\x11": self.kapat = True
            elif t == "\x04": self.kes = True
            elif t == "\x1b[6~": self.bakış += 1
            elif t == "\x1b[5~": self.bakış = max(0, self.bakış - 1)
            elif t < "\x1b" and t not in "\b\t\n\r": self.olaylar.append(7 << 24 | ord(t) + 96)
            elif len(t) == 1 or t in TUŞLAR:
                h = TUŞLAR.get(t) or (t.encode("cp1254", "ignore") or b"?")[0]
                self.olaylar += [1 << 24 | h, 0, 2 << 24 | h]   # tuş bir kare sonra kalkmış sayılır


# ---------------------------------------------------------------- başlangıç


def uyum(yol, sınır):
    m = Makine(open(yol, "rb").read(), Başsız())
    m.yürüt(sınır)
    print("durdu" if m.durdu else "doldu", m.sayaç, f"{crc32(m.M):08x}", f"{crc32(array('i', m.R)):08x}", m.pc * 4, m.f)


def başsız(yol, kare, çıktı):
    m = Makine(open(yol, "rb").read(), Başsız(kare))
    while not m.durdu: m.yürüt(1 << 20)
    yer = m.aygıtlar.yer
    with open(çıktı, "wb") as d: d.write(pbm(m.M[yer:yer + 24576]))


def uçbirimde(yol):
    import termios, tty
    u = Uçbirim(yol + ".dolap")
    m = Makine(open(yol, "rb").read(), u)
    eski = termios.tcgetattr(0)
    tty.setraw(0)
    print(end="\x1b[?1049h\x1b[?25l\x1b[?1002;1006hKâğıttaki kaynak derleniyor…", flush=True)
    try:
        while not m.durdu:
            m.yürüt(50000)
            u.tuşlara_bak()
            if u.kes: m.kes(1)
            if u.kapat: break
            u.kes = False
    finally:
        print(end="\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l", flush=True)
        termios.tcsetattr(0, termios.TCSADRAIN, eski)


match sys.argv[1:]:
    case ["--uyum", *çiftler]:
        for yol, sınır in zip(çiftler[::2], çiftler[1::2]): uyum(yol, int(sınır))
    case [yol, "--kare", kare, "--cikti", çıktı]: başsız(yol, int(kare), çıktı)
    case [yol]: uçbirimde(yol)
    case _: print(__doc__)
