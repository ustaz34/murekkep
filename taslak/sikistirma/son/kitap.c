#include "model.h"
static uint8_t *D; static int DN;
void derlem(const uint8_t *b, int n) { free(D); D = calloc(n + 32, 1); memcpy(D + 16, b, n); DN = n; }
double kosu(const Ayar *A, int ham, float *f) { return tart(D + 16, 0, DN, ham, A, f) / 8; }
void basvuru(int var, double p) { if (var) memcpy(başvuru, şimdiki, sizeof şimdiki); başvuru_var = var; pay = p * 8; }
void ser(int i, int v) { SER[i] = v; }
