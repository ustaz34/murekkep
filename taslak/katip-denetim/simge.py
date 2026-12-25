# Harf çizimlerini hurufat_aç biçimine çevirir ve geri açar.
import sys
def aç(m):
    r = []; i = 0
    while i < len(m):
        en = ord(m[i]) - 48; i += 1
        if not en: r.append((0, 0, [])); continue
        üst = int(m[i], 16); alt = üst + int(m[i+1], 16); i += 2
        s = []
        for y in range(üst, alt + 1):
            w = 0
            for x in range(0, en, 4): w |= int(m[i], 16) << x; i += 1
            s.append(''.join('#' if w >> x & 1 else '.' for x in range(en)))
        r.append((en, üst, s))
    return r
def yaz(en, üst, s):
    while s and '#' not in s[0]: s = s[1:]; üst += 1
    while s and '#' not in s[-1]: s = s[:-1]
    m = chr(48 + en) + '%x%x' % (üst, len(s) - 1)
    for r in s:
        r = r.ljust(en, '.')
        for x in range(0, en, 4): m += '%x' % sum(1 << i for i, h in enumerate(r[x:x+4]) if h == '#')
    return m
if __name__ == '__main__':
    M = "=3801008100cf70818001010001000100800e70=3800100030cf7020301010100010002000cf00=2830812080afb0afb0afb0afb0afb020803081=1a4040c06081300b100e0004000b10e0e0a0a0a1b0c060=1aef1020102ff021802db021802db0e1800db001800ff0=0b040004000f106ec024802080afb02080afb02080af80eff0=1a0f00c03040202040204020404020c0300f3000e000c1?38fff7100455551004555510049ff41004fff7"
    k = aç(M)
    assert ''.join(yaz(*x) for x in k) == M or print('fark')
    for en, üst, s in k:
        print(en, üst); print('\n'.join('  ' + r for r in s))
    print(aç("43423227")); print(aç("6442020a0e180"))
