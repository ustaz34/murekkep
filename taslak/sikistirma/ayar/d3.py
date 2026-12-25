from deney import *
A=son('y1.txt.log'); t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k): r=olc(kur(ad,*k),A)-t; print('%-46s %+.1f'%(ad,r),flush=True); return r
def apm(baglam,hiz,karisim,boy='65536'):
    return [("static float bedel","static int32_t apm[%s][33]; static float bedel"%boy),
    ("int32_t t[260] = {0}","for (int i = 0; i < %s; i++) for (int j = 0; j < 33; j++) { int q = (j - 16) * 1024; apm[i][j] = eğri[q] + 0x8000 << 8; } int32_t t[260] = {0}"%boy),
    ("int32_t a = eğri[x >> 16]; int bit = basamak >> k & 1;",
     """int32_t a = eğri[x >> 16]; int bit = basamak >> k & 1; int q = x >> 16; if (q > 16383) q = 16383; if (q < -16384) q = -16384; q += 16384; int32_t *m = &apm[(%s) %% %s][q >> 10]; int f = q & 1023;
        int pa = ((m[0] >> 8) * (1024 - f) + (m[1] >> 8) * f >> 10); int pk = %s; if (pk < 1) pk = 1; if (pk > 65535) pk = 65535; toplam += bedel[bit ? pk : 65536 - pk]; m[f >> 9] += ((bit << 24) - m[f >> 9]) >> %d;"""%(baglam,boy,karisim.replace('P','(a + 0x8000)').replace('S','pa'),hiz)),
    ("toplam += bedel[bit ? a + 0x8000 : 0x8000 - a];","")]
G="(d * 8 + g)"
dene('apm c1+g, hiz 6, yari', apm("t['a'] * 64 + (d & 7) * 8 + g",6,'(P + S) / 2'))
dene('apm c1+g, hiz 6, 3/4', apm("t['a'] * 64 + (d & 7) * 8 + g",6,'(P + 3 * S) / 4'))
dene('apm d+g (0. derece), hiz 6, yari', apm("d * 8 + g",6,'(P + S) / 2'))
dene('apm ozet c1c2 d g', apm("(uint32_t)((t['a'] | t['b'] << 8) * KARMA + d * 8 + g) * KARMA >> 14",6,'(P + S) / 2','262144'))
dene('apm S (sozcuk) d g', apm("(uint32_t)(t['S'] * KARMA + d * 8 + g) * KARMA >> 14",6,'(P + S) / 2','262144'))
dene('apm dolu d g', apm("(dolu << 9) + (d & 63) * 8 + g",6,'(P + S) / 2','262144'))
