# Birleştirme yamaları: özel kopyadaki dosyalara uygulanır (ajanların dosyaları depoda değişirken bile)
import re,sys
K=(sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/919849602988/scratchpad/agac')+'/kaynak/'
def oku(a): return open(K+a,encoding='utf-8').read()
def yaz(a,s): open(K+a,'w',encoding='utf-8').write(s)
o=oku('okuma.kalem'); s=oku('sayfa.kalem')
if 'iş kıvır' in o:
    i=o.index("# Üst_yaprak'ı sağ alt köşesinden"); j=o.index('\n\n',o.index('iş kıvır'))+2
    kıvır=o[i:j]; o=o[:i]+o[j:]
    o=o.replace('    Üst_yaprak = yer(EKRAN_BOYU)\n    Alt_yaprak = yer(EKRAN_BOYU)\n','')
    yaz('okuma.kalem',o)
    s=s.replace('''iş kare()
    sesi_besle()
''','''iş kare()
    eğer Çevrilen: yaprağı_oynat()
    sesi_besle()
''')
    s=s.replace('''iş kare()
    eğer''',kıvır+'''# Bundan sonra çizilecek sayfa bir yaprak çevrilerek gelsin: yön -1 ileri, 1 geri.
iş çevir(yön): Çevrilen = yön; kopyala(Alt_yaprak + (yön < 0) * EKRAN_BOYU, EKRAN, EKRAN_BOYU)

iş yaprağı_oynat()
    yön = Çevrilen; Çevrilen = 0
    desen = Desen; kip = Kip; hedef = Hedef
    Hedef = EKRAN
    yeni = Alt_yaprak + (yön > 0) * EKRAN_BOYU
    kopyala(yeni, EKRAN, EKRAN_BOYU)
    f = EN
    eğer yön > 0: f = -28
    hız = 0
    döngü f >= -28 ve f <= EN
        kıvır(f)
        z = Zaman
        Zaman = aygıt(1, EKRAN)
        hız += küçüğü(Zaman - z, 40) * yön
        f += hız * küçüğü(Zaman - z, 40) >> 7
    kopyala(EKRAN, yeni, EKRAN_BOYU)
    Desen = desen; Kip = kip; Hedef = hedef

iş kare()
    eğer''',1)
    s=s.replace('''Kesilince = 0 ''','''Çevrilen = 0                 # yeni sayfa yaprak çevrilerek açılacaksa yönü
Alt_yaprak = yer(EKRAN_BOYU * 2); Üst_yaprak = Alt_yaprak + EKRAN_BOYU
Kesilince = 0 ''')
    s=s.replace('''    Tampon = 0; Hedef = EKRAN; Kip = ÖRTER
''','''    Tampon = 0; Hedef = EKRAN; Kip = ÖRTER; Çevrilen = 0
''')
    yaz('sayfa.kalem',s)
