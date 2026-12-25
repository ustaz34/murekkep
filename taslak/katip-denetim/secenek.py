# Seçenekleri tek tek tartar: secenek.py <dosya> <seçenekler.py>   (S = [(ad, eski, yeni), …])
import sys
sys.argv, d, s = ['pay.py', sys.argv[1]], sys.argv[1], sys.argv[2]
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('pay.py', encoding='utf-8').read())
taban = t - yok
print('taban', taban)
ad_uz = {}
exec(open(s, encoding='utf-8').read())
for ad, eski, yeni in S:
    if m.count(eski) != 1: print('!!', ad, m.count(eski), 'kez'); continue
    print(f'{B.boy(tam(m.replace(eski, yeni))) - t:+5}  {ad}')
