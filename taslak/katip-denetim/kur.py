# Kâtip'i, sınamasını ve çekirdekteki tek sözcüklük düzeltmeyi verilen ağaca koyar: python3 kur.py <ağaç> <kalem>
import sys, os
B = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/'
ağaç, kalem = sys.argv[1:3]
def koy(yol, içerik):                       # yarım dosya kimsenin eline geçmesin
    geçici = yol + '.yeni'
    with open(geçici, 'w', encoding='utf-8') as d: d.write(içerik)
    os.chmod(geçici, os.stat(yol).st_mode & 0o777)
    os.replace(geçici, yol)
def aynıysa(yol, ilk, yeni):
    şimdi = open(yol, encoding='utf-8').read()
    if şimdi == yeni: print(yol, 'zaten yeni'); return
    assert şimdi == ilk, yol + ' başkası değiştirmiş, dokunmadım'
    koy(yol, yeni); print(yol, 'kondu')
oku = lambda y: open(B + y, encoding='utf-8').read()
aynıysa(ağaç + '/kaynak/katip.kalem', oku('katip.ilk.kalem'), oku(kalem))
aynıysa(ağaç + '/testler/katip.test.mjs', oku('katip.test.ilk.mjs'), oku('yeni.test.mjs'))
ç = ağaç + '/kaynak/cekirdek.kalem'
s = open(ç, encoding='utf-8').read()
eski, yeni = 'eğer Boş > YER_SONU: Boş = a; aygıt(0)\n', 'eğer Boş > YER_SONU: Boş = a; yer(boy)                  # yığın taşar, makine keser\n'
if yeni in s: print(ç, 'zaten düzeltilmiş')
else:
    assert s.count(eski) == 1, 'çekirdek değişmiş, elle bakmalı'
    koy(ç, s.replace(eski, yeni)); print(ç, 'düzeltildi')
