# satir.py dosya [dosya2 …]: her açıklama satırının/bölümünün payı (ilk dosya için)
import sys, re, os
sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/butce'); sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/sazende')
import boy as B
from pahali import koy, oku
y = sys.argv[1]; m = oku(y); diğer = [(a, oku(a)) for a in sys.argv[2:]]
tam = B.boy(koy([(y, m)] + diğer))
sat = m.split('\n')
i = 0
while i < len(sat):
    s = sat[i]; j = i
    if re.match(r'\s*#', s):
        while j < len(sat) and re.match(r'\s*#', sat[j]): j += 1
        k = sat[:i] + sat[j:]
        print(f"{tam - B.boy(koy([(y, chr(10).join(k))] + diğer)):5}  {i+1}-{j}: {s.strip()[:90]}")
        i = j; continue
    e = re.match(r'^((?:[^#"\']|"[^"]*"|\'[^\']*\')*?)\s*(#.*)$', s)
    if e and e[1].strip():
        k = sat[:i] + [e[1]] + sat[i+1:]
        print(f"{tam - B.boy(koy([(y, chr(10).join(k))] + diğer)):5}  {i+1}: … {e[2][:90]}")
    i += 1
