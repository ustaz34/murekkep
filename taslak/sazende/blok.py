# blok.py dosya iş[,iş…] [diğer dosyalar]: verilen işlerin her deyiminin (iç bloğuyla) payı
import sys, re
sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/butce'); sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/sazende')
import boy as B
from pahali import koy, oku
y = sys.argv[1]; işler = sys.argv[2].split(','); diğer = [(a, oku(a)) for a in sys.argv[3:]]
sat = oku(y).split('\n'); tam = B.boy(koy([(y, '\n'.join(sat))] + diğer))
gir = lambda s: len(s) - len(s.lstrip())
i = 0
while i < len(sat):
    e = re.match(r'iş ([^(]+)\(', sat[i])
    if e and (e[1] in işler or işler == ['*']):
        j = i + 1
        while j < len(sat) and (not sat[j].strip() or sat[j][0] == ' '): j += 1
        while not sat[j-1].strip(): j -= 1
        print(f"{tam - B.boy(koy([(y, chr(10).join(sat[:i]+sat[j:]))] + diğer)):5} {sat[i]}")
        for k in range(i + 1, j):
            m = k + 1
            while m < j and gir(sat[m]) > gir(sat[k]): m += 1
            f = tam - B.boy(koy([(y, chr(10).join(sat[:k]+sat[m:]))] + diğer))
            print(f"{f:5}{'+' if m > k + 1 else ' '}{sat[k][:104]}")
        i = j; continue
    i += 1
