# Kâtip'in her parçası kâğıtta kaç bayt? (tümü - o parça olmadan)
import sys, re, os
sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/butce')
import boy as B
y = sys.argv[1] if len(sys.argv) > 1 else '/home/user/murekkep/kaynak/katip.kalem'
m = open(y, encoding='utf-8').read()
def tam(metin):
    l = list(B.parça); b = b'#: k\xe2tip\n' + metin.encode('cp1254')
    l = [x for x in l if x[0] != 'kâtip']
    i = [i for i, (a, _) in enumerate(l) if a == 'içindekiler'][0]
    l.insert(i, ('kâtip', b))
    return b''.join(p for _, p in l)
t = B.boy(tam(m)); yok = B.boy(b''.join(p for a, p in B.parça if a != 'kâtip'))
print('toplam', len(m), 'harf', t - yok, 'bayt; bütün sistem', t)
if len(sys.argv) > 2:
    p = re.split(r'(?m)^(?=(?:#.*\n)*iş |# -----|Buyruklar|hurufat_aç)', m)
    s = [(t - B.boy(tam(''.join(p[:i] + p[i+1:]))), len(q), (re.search(r'(?m)^iş [^(]*', q) or re.search(r'.*', q))[0][:50]) for i, q in enumerate(p) if q.strip()]
    for a, n, ad in sorted(s, reverse=True): print(f'{a:5} {n:6}  {ad}')
