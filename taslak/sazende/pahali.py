# Her parçanın (iş, tablo, açıklama) kâğıttaki payı: parçayı çıkarınca kaç bayt azalıyor?
import sys, re, os
sys.path.insert(0, '/tmp/claude-0/s/919849602988/scratchpad/butce')
import boy as B
def oku(y): return open(y, encoding='utf-8').read()
def yaz(l): return b''.join(p for _, p in l)
def koy(metinler):
    l = list(B.parça)
    for y, m in metinler:
        ad = os.path.splitext(os.path.basename(y))[0]
        b = b'#: ' + ad.encode('cp1254') + b'\n' + m.encode('cp1254')
        k = [i for i, (a, _) in enumerate(l) if a.translate(B.ASCII).replace('_yazisi', '') == ad]
        if k: l[k[0]] = (l[k[0]][0], b)
        else: l.insert([i for i, (a, _) in enumerate(l) if a == 'içindekiler'][0], (ad, b))
    return yaz(l)
if __name__ == "__main__":
    dosyalar = sys.argv[1:]
    M = [(y, oku(y)) for y in dosyalar]
    tam = B.boy(koy(M))
    print('bütün', tam)
    top = 0
    for i, (y, m) in enumerate(M):
        # üst düzey parçalara böl: satır başında boşluk olmayan satırla başlayan öbekler
        satırlar = m.split('\n'); parçalar = []; şu = []
        for s in satırlar:
            if şu and s and not s[0].isspace() and s[0] not in ')]' and not (şu and all(x.startswith('#') or not x for x in şu)):
                parçalar.append(şu); şu = []
            şu.append(s)
        parçalar.append(şu)
        sonuç = []
        for j, p in enumerate(parçalar):
            kalan = '\n'.join('\n'.join(q) for k, q in enumerate(parçalar) if k != j)
            mm = [(a, b) if k != i else (a, kalan) for k, (a, b) in enumerate(M)]
            f = tam - B.boy(koy(mm))
            ilk = next((x for x in p if x and not x.startswith('#')), p[0])
            sonuç.append((f, len('\n'.join(p)), ilk[:60])); top += f
        # açıklamalar
        aç = '\n'.join(re.sub(r'\s*#.*$', '', s) if '"' not in s else s for s in satırlar if not re.match(r'\s*#', s))
        mm = [(a, b) if k != i else (a, aç) for k, (a, b) in enumerate(M)]
        print(f'== {os.path.basename(y)}: açıklamaların hepsi {tam - B.boy(koy(mm))} bayt')
        for f, n, a in sonuç: print(f'{f:5} {n:6}  {a}')
    print('toplam', top)
