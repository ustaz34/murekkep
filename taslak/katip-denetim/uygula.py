# Adım adım değişiklikler: uygula.py <giren> <çıkan> <değişiklik dosyası.py>
import sys
g, ç, d = sys.argv[1:4]
m = open(g, encoding='utf-8').read()
def değiş(a, b, kaç=1):
    global m
    n = m.count(a)
    if n != kaç: raise SystemExit(f'{n} kez bulundu ({kaç} bekleniyordu): {a[:80]!r}')
    m = m.replace(a, b)
exec(open(d, encoding='utf-8').read())
open(ç, 'w', encoding='utf-8').write(m)
