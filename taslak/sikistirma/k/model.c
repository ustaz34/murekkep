#include "model.h"
u32 (*OZ)[NOZ];
static i32 Kv[65536], Lv[65536]; static int Kson = -1, KA = -1; // lojistik ve tersi
static void tablolar(int A, int son) { if (Kson == son && KA == A) return; Kson = son; KA = A;
  i32 *K = Kv + 32768, *L = Lv + 32768; i32 p = 1 << 29; int j = 0;
  for (int x = 0; x < 32768; x++) { i32 q = p >> 14; K[x] = q; K[-x] = 65536 - q; while (j <= q - 32768) { L[j] = x * A; L[-j] = -x * A; j++; } p += mf(p, 65536 - son - q) >> 8; }
  while (j < 32768) { L[j] = L[j - 1]; L[-j] = -L[j]; j++; } }
#define GEN 16384
typedef struct { i32 sm[256]; i32 w[GEN]; } Kayit;
static Kayit *R; static u32 *T; static u8 Sn[2][256]; static int hz; static float LGT[65537];
static i32 *AP;
double olc(const u8 *B, int n, const Par *P, float *bayt) {
  if (!hz) { hz = 1; R = aligned_alloc(64, sizeof(Kayit) * NB); T = aligned_alloc(64, 32 << 20); AP = malloc(4 << 22);
    for (int s = 0; s < 256; s++) { int k = s >> 4, m = s & 15; Sn[0][s] = (k + (k < 15)) << 4 | (m + 1) >> 1; Sn[1][s] = ((k + 1) >> 1) << 4 | (m + (m < 15)); }
    for (int i = 1; i <= 65536; i++) LGT[i] = -log2(i / 65536.0); LGT[0] = 40; }
  tablolar(P->A, P->son); i32 *K = Kv + 32768, *L = Lv + 32768; int N = P->n;
  memset(T, 0, (size_t)P->boy * 4);
  for (int i = 0; i < N; i++) { for (int s = 0; s < 256; s++) { int k = s >> 4, m = s & 15; R[i].sm[s] = (i32)(((i64)(m - k) << 31) / (2*(m + k) + P->smc) * 2) & ~1023; if ((m-k)*2 >= 2*(m+k)+P->smc) abort(); } for (int j = 0; j < GEN; j++) R[i].w[j] = P->W0; }
  // ağaç
  static u32 kod[256]; static int boy[256]; int bas[9]; bas[0] = 0; for (int k = 0; k < 8; k++) bas[k + 1] = bas[k] + (1 << P->ek[k]);
  for (int v = 0; v < 256; v++) { if (P->ham) { boy[v] = 8; kod[v] = v; } else { boy[v] = 11; kod[v] = 7 << 8 | v; for (int k = 0; k < 7; k++) for (int j = 0; j < 1 << P->ek[k]; j++) if (P->agac[bas[k] + j] == v) { boy[v] = 3 + P->ek[k]; kod[v] = k << P->ek[k] | j; } } }
  if (P->apm) for (int i = 0; i < 1 << 22; i++) AP[i] = 0;
  if (P->apm) for (int c = 0; c < 1 << 16; c++) for (int j = 0; j < 33; j++) { int x = (j - 16) * 128; if (x > 32767) x = 32767; AP[c * 64 + j] = K[x] << 6; }
  const int SEV = P->sev, SON = (1 << SEV) - 1, KAYD = SEV == 3 ? 2 : 1; const u32 birim = P->boy / KAYD; const i32 esik = P->esik; const int enust = P->enust;
  u32 *a[NB]; i32 x[NB]; u32 h[NB]; double top = 0; int say = 0, atla = 0; int o7 = 0;
  for (int i = 0; i < n; i++) {
    const u32 *O = OZ[i];
    for (int c = 0; c < N; c++) { u32 z = c * 0x4000; for (int q = 0; q < P->uz[c]; q++) z = (z + O[P->oz[c][q]]) * 0x2F0B4C47u; if (P->karma == 1) z ^= z >> 15; else if (P->karma == 2) z ^= z >> 16; h[c] = z; }
    int L_ = boy[B[i]]; u32 kd = kod[B[i]]; u32 d = 1; int g = SON + 1; int dolu = 0; float t0 = 0;
    int s1 = O[7] & 7, s2 = O[7] >> 3 & 7, s3 = O[7] >> 6 & 7;
    for (int b = L_ - 1; b >= 0; b--) {
      if (g > SON) { g = 1; dolu = 0; u32 dk = d * 0x3D4D51CBu;
        for (int c = 0; c < N; c++) { u32 z = h[c] + dk; u32 ix = (z >> 8) % birim; u32 *q = T + ix * KAYD;
          if (P->serbest[1]) { int yol = P->serbest[1] & 15, tur = P->serbest[1] >> 4; if ((*q ^ z) & 255) { u32 *iyi = 0; int ye = 1 << 30; for (int y = 0; y < yol; y++) { u32 *r = T + (ix ^ y) * KAYD; if (!((*r ^ z) & 255)) { iyi = r; break; } int s0 = *r >> 8 & 255, yr; yr = tur == 0 ? (s0 >> 4) + (s0 & 15) : tur == 1 ? ((s0 >> 4) + s0 & 15) : tur == 2 ? s0 % 15 : tur == 3 ? s0 : tur == 4 ? (s0 >> 4 > (s0 & 15) ? s0 >> 4 : s0 & 15) : tur == 5 ? s0 % 14 : s0 % 17; if (yr < ye) { ye = yr; iyi = r; } } q = iyi; } }
          if (P->denet) { if ((*q ^ z) & 255) { *q = z & 255; if (KAYD == 2) q[1] = 0; } else dolu++; } else dolu += (*q != 0); a[c] = q; } }
      int w1, w2, w3;
      if (P->ham) { w1 = d << 2 | O[0]; w2 = 1024 + dolu + O[1] % 32 * 16 ; w3 = 2048 + (O[33] & 31) * 32 + (O[34] & 31); }
      else { w1 = (d & 255) << 3 | s1; w2 = 2048 + (dolu << 2 | O[8]); w3 = 2048 + 256 + (s1 << 6 | s2 << 3 | s3);
        if (P->secim[1] == 1) w2 = 2048 + (dolu << 2 | O[8]) + (b < L_ - 3) * 128; }
      i32 dot = 0;
      for (int c = 0; c < N; c++) { i32 *w = R[c].w; u32 s = ((u8 *)a[c])[g]; i32 v = R[c].sm[s]; i32 y = L[P->stbit == 16 ? v >> 16 : (v >> (32 - P->stbit)) * (1 << (16 - P->stbit))]; x[c] = y; dot += mf(y, w[w1] + w[w2] + w[w3]); }
      i32 di = dot >> 16; i32 p = K[di]; int bit = kd >> b & 1; i32 ps = p;
      i32 *e0 = 0; if (P->apm) { i32 yy = di; if (yy > 2047) yy = 2047; if (yy < -2047) yy = -2047; yy += 2048; u32 cx = P->apm == 1 ? (d & 255) << 3 | s1 : P->apm == 2 ? ((d & 255) << 8 | O[0]) : ((d * 0x9E3779B1u + O[P->apm]) * 0x2F0B4C47u >> 16); e0 = AP + (cx & 65535) * 64 + (yy >> 7) + ((yy & 127) > 63); ps = (p + (e0[0] >> 6)) >> 1; if (P->serbest[0]) ps = (p + 3 * (e0[0] >> 6)) >> 2; }
      if (ps < 1) ps = 1; if (ps > 65535) ps = 65535;
      float mal = LGT[bit ? ps : 65536 - ps]; top += mal; t0 += mal; say++;
      i32 e = (bit << 16) - p;
      if (mf(e, e) > esik) { const u8 *S = Sn[bit]; i32 hedef = bit ? 1 << 21 : -(1 << 21);
        if (e0) e0[0] += ((bit << 22) - e0[0]) >> P->apmh;
        for (int c = 0; c < N; c++) { i32 *w = R[c].w; i32 y = mf(x[c], e); w[w1] += y; w[w2] += y; w[w3] += y; u8 *t = (u8 *)a[c] + g; u32 s = *t; *t = S[s]; i32 v = R[c].sm[s]; int k = v & 1023; R[c].sm[s] = v + (int)((u32)((hedef - (v >> 10)) * 2 / (2 * k + 3)) << 10) + (k < enust); } }
      else atla++;
      d = d * 2 + bit; g = g * 2 + bit; if (!P->ham && b == L_ - 3) g = SON + 1;
    }
    if (bayt) bayt[i] = t0;
  }
  ((Par *)P)->serbest[6] = say; ((Par *)P)->serbest[7] = atla; (void)o7;
  return top / 8;
}
