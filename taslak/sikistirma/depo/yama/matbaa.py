# matbaa.kalem'deki görüntüyü_kur'u sıkıştıranla değiştirir (yalnız özel kopyada)
import sys
p=sys.argv[1]; a=open(p,encoding='utf-8').read()
i=a.index('# Kâğıda basılacak açılış belleğini kurar'); j=a.index('    dön g\n',i)+len('    dön g\n')
yeni='''# Kâğıda basılacak açılış belleğini dolaptaki kaynaklardan kurar, adresini döndürür; boyu üçüncü
# sözcüğündedir. Baştaki sözcükleri tohum.kalem anlatır. Bellek yetmezse 0 döner.
iş görüntüyü_kur()
    g = yer(0x20000)
    d = yer(0x8000)
    ayrı_derle(["çekirdek", "derleyici", "açılış"], 3, 0x38000, 0x78000, 0xe00, d)
    kod = d + 8
    m = yer(Kayıtlar + Kayıtlar[1] - DOLAP + 0x4000)               # sıkışacaklar: model, veri, kaynak
    ayrı_derle(["model"], 1, 0x30000, 0x34000, 8, m)
    ayrı_derle(["model"], 1, 0x30000, 0x30000 + m[0], 8, m)        # verisi kodunun ardında
    n = m[0] + m[1]
    yazı = m + 8 + n
    kopyala(yazı, kod + d[0], d[1])
    son = dosyaları_diz(yazı + d[1])
    ayrı_derle(["filiz", "tohum"], 2, 44, 0x4000, 8, g + 36)
    g[0] = 11 << 16 | 27
    g[4] = 0x200000 - d[1]
    g[5] = g[4] + son - yazı
    g[6] = 0x38000 + d[0]
    g[7] = 0x30000 + n
    n = 44 + g[9]
    g[8] = 1; g[9] = 0; g[10] = n
    boy = sıkıştır(g + n, m + 8, yazı, son, kod, kod + d[0])
    Boş = d
    eğer değil boy: dön 0
    g[3] = n + boy + 3 & -4
    dön g
'''
open(p,'w',encoding='utf-8').write(a[:i]+yeni+a[j:])
