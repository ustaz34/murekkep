from deney import *
A=son('y1_son.log'); t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k): r=olc(kur(ad,*k),A)-t; print('%-46s %+.1f'%(ad,r),flush=True); return r
W2="*w2 = kayıt[dolu]"; W3="kayıt[((t['D'] & 511) * 2 | (d == 0)) + 1023]"; W1="kayıt + ((d & 15 | 32) * 8 + (t['D'] & 7)) * 8"
K4=[("static float bedel","static int32_t k4[16384][16]; static float bedel"),("int32_t t[260] = {0}","for (int i = 0; i < 16384; i++) for (int j = 0; j < 16; j++) k4[i][j] = A->ağırlık; int32_t t[260] = {0}")]
dene('w2: dolu,kip,d==0',K4+[(W2,"*w2 = k4[(dolu - 256) * 2 + (d == 0)]")])
dene('w2: dolu,d==0 (kipsiz)',K4+[(W2,"*w2 = k4[(dolu - 256 >> 2) * 2 + (d == 0)]")])
dene('w2: dolu,min(B,3)',K4+[(W2,"*w2 = k4[(dolu - 256 & ~3) + (t['B'] > 3 ? 3 : t['B'])]")])
dene('w2: dolu,kip,derinlik var mi',K4+[(W2,"*w2 = k4[(dolu - 256) * 2 + (t['P'] > 0)]")])
dene('w2: dolu, d&63',K4+[(W2,"*w2 = k4[(dolu - 256 >> 2) * 64 + (d & 63)]")])
dene('w2: dolu,kip,g',K4+[(W2,"*w2 = k4[(dolu - 256) * 8]"),("int32_t *w = w1[g]","w2 += 16; int32_t *w = w1[g]"),("w2[i]","w2_[i]"),("girdi[16] __attribute__((aligned(64))), x = 0;","girdi[16] __attribute__((aligned(64))), x = 0, *w2_ = k4[(dolu - 256) * 8 + g];")])
dene('w3: g de girsin',K4+[("w3[i]","w3_[i]"),("girdi[16] __attribute__((aligned(64))), x = 0;","girdi[16] __attribute__((aligned(64))), x = 0, *w3_ = k4[((t['D'] & 511) * 2 | (d == 0)) * 8 + g];")])
dene('w3: son 4 tür',K4+[("*w3 = "+W3,"*w3 = k4[(t['D'] & 4095) * 2 | (d == 0)]")])
dene('w3: son 2 tür + B',K4+[("*w3 = "+W3,"*w3 = k4[((t['D'] & 63) * 8 + (t['B'] & 7)) * 2 | (d == 0)]")])
dene('w1: türsüz d&63',K4+[("int32_t(*w1)[16] = "+W1,"int32_t(*w1)[16] = k4 + (d & 63) * 8")])
dene('w1: d&63 ve tür',K4+[("int32_t(*w1)[16] = "+W1,"int32_t(*w1)[16] = k4 + ((d & 63) * 8 + (t['D'] & 7)) * 8")])
