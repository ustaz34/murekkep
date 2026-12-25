import re
g0='''    döngü i = 0 .. 4: köşegen(i, c, d, h)
    oy(0, TEK_YÜZLÜ)
'''
g1='''    eğer değil çatı: döngü i = 0 .. 4: köşegen(i, c, d, h)
    oy(0, TEK_YÜZLÜ)
'''
c0="        eğer çatı\n            y = (i & 1) * 48\n"; c1="        eğer çatı & 1\n            y = (i & 1) * 48\n"
e0="gövde(d, w, -2.0, d, w, h, 0, 18)"; e1="gövde(d, w, -2.0, d, w, h, 2, 18)"
k0="gövde(r, r, r * 2, r, r, r * 5 / 2, 0, 0)"; k1="gövde(r, r, r * 2, r, r, r * 5 / 2, 2, 0)"
t0="        köşegen(i, a, b, z); köşegen(i + 1, a, b, z)\n"
t1=t0+'''        k = Köşeler
        eğer (k[4] - k[0]) * (k[7] - k[3]) < (k[5] - k[1]) * (k[6] - k[2]): Köşe_sonu = k; geç2
'''
A=[(g0,g1),(c0,c1),(e0,e1),(k0,k1)]
i0="    eğer üst >= alt: dön 0\n"
DENEMELER={ 'örtülü tavan':A,
 '+ 32 kişi':A+[("döngü k = 0 .. 48\n        a = Kuş_yönü + (k >> 1) * 86","döngü k = 0 .. 36\n        a = Kuş_yönü + (k >> 1) * 114")],
}
