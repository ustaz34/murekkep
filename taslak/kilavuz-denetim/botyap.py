# botyap.py: yılanı yolunu arayarak oynatan sürümü üretir (yalnız sınama için)
s=open('yeni/ornekler/yilan.kalem',encoding='utf8').read()
ara='''Uzak = yer(4096)
Sıra = yer(4096)
iş yolu_bul(h, n, yem)
    döngü i = 0 .. 768: Uzak[i] = 9999
    Uzak[yem] = 0; Sıra[0] = yem
    baş = 0; son = 1
    döngü baş < son
        p = Sıra[baş]; baş += 1
        döngü i = 0 .. 4
            q = p + [-1, 1, -32, 32][i]
            eğer değil dolu(q, n) ve Uzak[q] == 9999
                Uzak[q] = Uzak[p] + 1
                Sıra[son] = q; son += 1
    iyi = 0; en_az = 99999
    döngü i = 0 .. 4
        q = h + [-1, 1, -32, 32][i]
        eğer değil dolu(q, n) ve q != Yılan[1]
            u = Uzak[q]
            çık_yolu = 0
            döngü j = 0 .. 4: çık_yolu += değil dolu(q + [-1, 1, -32, 32][j], n)
            eğer u == 9999: u -= çık_yolu
            eğer u < en_az: en_az = u; iyi = q - h
    dön iyi

iş oyun()'''
assert s.count('iş oyun()')==1
s=s.replace('iş oyun()',ara)
a='        eğer Tutuyor\n'
assert s.count(a)==1
s=s.replace(a,'''        eğer An + Geçen * (n + 80) / 99 > 127
            q = yolu_bul(h, n, yem)
            eğer q: istek = q
'''+a)
open('g/bot2.kalem','w',encoding='utf8').write(s)
