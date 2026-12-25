# Her açıklamanın kâğıttaki bedeli
import sys, re, io, contextlib
d = sys.argv[1]; sys.argv = ['pay.py', d]
with contextlib.redirect_stdout(io.StringIO()): exec(open('pay.py', encoding='utf-8').read())
print('toplam', t - yok)
l = m.split('\n'); i = 0; r = []
while i < len(l):
    if l[i].startswith('#') and not l[i].startswith('# ---'):
        j = i
        while l[j].startswith('#'): j += 1
        r.append((t - B.boy(tam('\n'.join(l[:i] + l[j:]))), ' '.join(l[i:j]))); i = j; continue
    k = re.search(r'(?<!\S) *# (?![^\n]*"\))[^\n]*$', l[i])
    if k and not l[i].startswith('#') and "'#'" not in l[i] and '" #"' not in l[i]:
        y = l[:i] + ([l[i][:k.start()].rstrip()] if l[i][:k.start()].strip() else []) + l[i+1:]
        r.append((t - B.boy(tam('\n'.join(y))), l[i].strip()))
    i += 1
print('açıklamalar', sum(a for a, _ in r))
for a, s in r: print(f'{a:4}  {s[:330]}')
