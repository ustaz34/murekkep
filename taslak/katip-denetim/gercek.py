# Seçenekleri gerçek sıkıştırıcıyla (bedel.mjs) ve boy.py ile tartar: python3 gercek.py <kalem> <seçenekler.py>
import subprocess, sys, re, shutil
B = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/'
def tart(metin):
    open(B + 'agac2/kaynak/katip.kalem', 'w', encoding='utf-8').write(metin)
    open(B + 'fiyat/katip.kalem', 'w', encoding='utf-8').write(metin)
    ç = subprocess.run(['node', 'araclar/bedel.mjs'], cwd=B + 'agac2', capture_output=True, text=True).stdout
    k = int(re.search(r'kâtip\s+(\d+) harf\s+([\d.]+) bayt', ç)[2]); kaynak = int(re.search(r'kaynak (\d+)', ç)[1]); kod = int(re.search(r'verisi (\d+)', ç)[1])
    b = int(re.search(r'kâğıtta\s+(\d+) bayt', subprocess.run(['python3', '../butce/boy.py', 'fiyat/katip.kalem'], cwd=B, capture_output=True, text=True).stdout)[1])
    return k, kaynak + kod, b
if __name__ == '__main__':
    ilk = open(sys.argv[1], encoding='utf-8').read(); S = []
    exec(open(sys.argv[2], encoding='utf-8').read())
    t = tart(ilk); print('temel: kâtip %d, bütün %d, boy %d' % t)
    for ad, eski, yeni in S:
        if ilk.count(eski) != 1: print('BULUNAMADI', ilk.count(eski), ad); continue
        n = tart(ilk.replace(eski, yeni)); print('%+4d %+4d %+4d  %s' % (n[0] - t[0], n[1] - t[1], n[2] - t[2], ad), flush=True)
    open(B + 'agac2/kaynak/katip.kalem', 'w', encoding='utf-8').write(ilk)
