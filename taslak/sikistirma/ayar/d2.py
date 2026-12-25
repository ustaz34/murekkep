from deney import *
A=son('y1.txt.log'); t=olc(kur('temel'),A); print('temel',t,A[0].decode('cp1254'))
def dene(ad,*k): r=olc(kur(ad,*k),A)-t; print('%-46s %+.1f'%(ad,r),flush=True); return r
# uzman basina baslangic agirligi: ilk kosunun kullanim agirlikli ortalamasi, ikinci kosuda baslangic
ORT=[("static float bedel","static double agT[3][16], agN; static int32_t bas[3][16]; static int tur_; static float bedel"),
("kayıt[i][j] = A->ağırlık;","kayıt[i][j] = tur_ ? bas[i < 256 ? 0 : i < 1023 ? 1 : i < 2048 ? 2 : 0][j] : A->ağırlık; if (tur_) for (int i = 0; i < 256; i++) for (int j = 0; j < 16; j++) kayıt[i][j] = A->ağırlık;"),
("int32_t a = eğri[x >> 16]; int bit","if (!tur_) { agN++; for (int i = 0; i < UZMAN; i++) agT[0][i] += w[i], agT[1][i] += w2[i], agT[2][i] += w3[i]; } int32_t a = eğri[x >> 16]; int bit"),
("        if (pay) pay[p - 1] = toplam - ilk;\n    }\n    return toplam;\n}","    }\n    if (!tur_) { for (int k = 0; k < 3; k++) { for (int i = 0; i < 16; i++) bas[k][i] = KESIR; for (int i = 0; i < UZMAN; i++) fprintf(stderr, \"%.1f \", bas[k][i] / 65536.0); fprintf(stderr, \"\\n\"); } tur_ = 1; return tart(A, 1e18, 0); }\n    return toplam;\n}")]
def ort(ifade): return [(x,y.replace('KESIR',ifade)) for x,y in ORT]
dene('uzman başına, üç küme ayrı', ort('agT[k][i] / agN'))
dene('uzman başına, ortak', ort('(agT[0][i] + agT[1][i] + agT[2][i]) / agN / 3'))
dene('ortak, 3/4', ort('(agT[0][i] + agT[1][i] + agT[2][i]) / agN / 4'))
dene('ortak, yarı yarıya temelle', ort('((agT[0][i] + agT[1][i] + agT[2][i]) / agN / 3 + A->ağırlık) / 2'))
