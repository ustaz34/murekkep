// Python'dan kullanmak için: derlem kur, ölç
#include "model3s.c"
#include "ozellik.h"
static u8 *D; static int DN;
void derlem(const u8 *b, int n, int kod, const u8 *sn) { D = realloc(D, n + 16); memcpy(D, b, n); memset(D + n, 0, 16); DN = n; OZ = realloc(OZ, sizeof(*OZ) * (size_t)(n + 1)); if (kod) kod_ozellikleri(D, n); else metin_ozellikleri(D, n, sn); }
double kosu(Par *P, float *bayt) { return olc(D, DN, P, bayt); }
void ozellik(int k, u32 *c) { for (int i = 0; i < DN; i++) c[i] = OZ[i][k]; }
void ser(int i, int v) { SER[i] = v; }
void ref_al(int var, double pay) { if (var) memcpy(REF, SIM, sizeof REF); refvar = var; PAY = pay; }
