from deney import *
A=son('y3_son.log'); print(A)
t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k):
    f=kur(ad,*k); r=subprocess.run([f,'yazi.bin','0','0','1',A[2],A[3],A[0],A[1]],capture_output=True); v=float(r.stdout.split(b'\t')[0]); print('%-46s %+.1f  %s'%(ad,v-t,' '.join(l for l in r.stderr.decode('latin1').split('\n') if 'SAY' in l)),flush=True); return v-t
YENI=[("uint8_t *kova[UZMAN]; uint32_t h[UZMAN];","uint8_t *kova[UZMAN]; uint32_t h[UZMAN]; int yeni = 0;"),
("memset(a, 0, 8); *a = h[i]; dolu -= 4;","memset(a, 0, 8); *a = h[i]; dolu -= 4; yeni |= 1 << i;")]
SAY=[("    return toplam;\n}","    fprintf(stderr, \"SAY yeni %.3f guncelleme %.3f karar/harf %.2f\\n\", (double)sy / (sb * UZMAN), (double)sg / sk, (double)sk / BOY);\n    return toplam;\n}"),
("static float bedel","static long sy, sb, sg, sk; static float bedel"),
("int32_t *w2 = kayıt[dolu]","sb++; sy += __builtin_popcount(yeni); int32_t *w2 = kayıt[dolu]"),
("if (kesir(a, a)) {","sk++; if (kesir(a, a)) { sg++;")]
dene('sayım',YENI+SAY)
G0=("girdi[i] = ters[kayıt[durum[i]][i] >> 20]; }","girdi[i] = yeni >> i & 1 ? 0 : ters[kayıt[durum[i]][i] >> 20]; }")
dene('yeni: girdi 0',YENI+[G0])
SMY=("*q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);","if (!(yeni >> i & 1)) *q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);")
dene('yeni: girdi 0, SM öğrenmez',YENI+[G0,SMY])
# yol her zaman yazılır
YAZ=("                g = g * 2 + bit;","                for (int i = 0; i < UZMAN; i++) if (yeni >> i & 1) kova[i][g] = geçiş[bit][0];\n                g = g * 2 + bit;")
dene('yeni: girdi 0, SM öğrenmez, yol hep yazılır',YENI+[G0,SMY,YAZ])
dene('yalnız yol hep yazılır',YENI+[YAZ])
