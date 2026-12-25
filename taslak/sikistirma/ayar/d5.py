from deney import *
A=son('y1.txt.log'); t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k): r=olc(kur(ad,*k),A)-t; print('%-46s %+.1f'%(ad,r),flush=True); return r
K4=[("KOVA = 0x60000","KOVA = 0x80000")]
dene('4 MB',K4)
dene('4 MB, üst bitler',[("KOVA = 0x60000","KOVA = 0x80000"),("(h[i] >> 8) % KOVA","(h[i] >> 13)")])
for e,k in ((">> 1",'eşik 2'),(">> 2",'eşik 4'),(">> 3",'eşik 8'),(">> 4",'eşik 16')): dene(k,[("if (kesir(a, a)) {","if (kesir(a, a) %s) {"%e)])
dene('eşik 0',[("if (kesir(a, a)) {","if (1) {")])
dene('eşik |a|>=512',[("if (kesir(a, a)) {","if (abs(a) >= 512) {")])
dene('öteki yarılanmaz, 3/4',[("x + (x < 240) * 16 - (a >> 1)","x + (x < 240) * 16 - (a >> 2)"),("(x >> 5) * 16","(x >> 6) * 16")])
dene('sayaç sınırı 511',[("n = *q & 1023","n = *q & 1023, lim = 511"),("(n < 1023)","(n < lim)")])
dene('başlangıç sayısı 3',[("kayıt[i][j] = A->ağırlık;","kayıt[i][j] = A->ağırlık + (i < 256);")])
dene('başlangıç sayısı 1',[("kayıt[i][j] = A->ağırlık;","kayıt[i][j] = A->ağırlık - (i < 256);")])
