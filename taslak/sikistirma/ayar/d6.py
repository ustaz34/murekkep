from deney import *
A=son('y1_son.log'); t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k): r=olc(kur(ad,*k),A)-t; print('%-46s %+.1f'%(ad,r),flush=True); return r
U="w[i] += y; w2[i] += y; w3[i] += y;"
dene('w2 yarı hız',[(U,"w[i] += y; w2[i] += y >> 1; w3[i] += y;")])
dene('w1 yarı hız',[(U,"w[i] += y >> 1; w2[i] += y; w3[i] += y;")])
dene('w3 yarı hız',[(U,"w[i] += y; w2[i] += y; w3[i] += y >> 1;")])
dene('w2 çift hız',[(U,"w[i] += y; w2[i] += y * 2; w3[i] += y;")])
dene('w1 çift hız',[(U,"w[i] += y * 2; w2[i] += y; w3[i] += y;")])
dene('w3 çift hız',[(U,"w[i] += y; w2[i] += y; w3[i] += y * 2;")])
dene('sayaç eşiksiz',[("if (kesir(a, a)) {","int gun = kesir(a, a) != 0; {"),("int32_t y = kesir(girdi[i], a);","int32_t y = gun ? kesir(girdi[i], a) : 0;")])
dene('durum eşiksiz',[("if (kesir(a, a)) {","if (!kesir(a, a)) { for (int i = 0; i < UZMAN; i++) kova[i][g] = geçiş[bit][durum[i]]; } else {")])
