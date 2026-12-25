// Kesin model, 3. sürüm: Kalem'deki sadeleştirilmiş kurulumla birebir
#include "model.h"
u32 (*OZ)[NOZ];
static i32 Kv[65536], Lv[4096]; static int KA = -1;
static void tablolar(int A) { if (KA == A) return; KA = A; i32 *K = Kv + 32768, *L = Lv + 2048; memset(Kv, 0, sizeof Kv); memset(Lv, 0, sizeof Lv); i32 u = 0;
  for (int x = 0; x < 24576; x++) { i32 a = u >> 8; K[x] = a; K[-x] = -a; a >>= 4; if (!L[a]) { i32 z = x * A; L[a] = z; L[-a] = -z; } u += (0x400000 - (mf(u, u) >> 8)) >> 10; } }
#define KAYIT 8192
static i32 *R; static u32 *T; static u8 Sn[2][256]; static float LGT[65537]; static i32 *AP; static int hz;
int SER[32]; double REF[4096], SIM[4096]; int refvar; double PAY; // erken kesme: başvuru eğrisi
double olc(const u8 *B, int n, const Par *P, float *bayt) {
  if (!hz) { hz = 1; R = aligned_alloc(64, 4 * KAYIT * NB); T = aligned_alloc(64, 32 << 20); AP = malloc(4 << 22); for (int i = 1; i <= 65536; i++) LGT[i] = -log2(i / 65536.0); LGT[0] = 40; }
  int UST = SER[0] ? SER[0] : 15; for (int s = 0; s < 256; s++) { int k = s >> 4, m = s & 15; Sn[0][s] = (k + (k < UST)) << 4 | (m + 1) >> 1; Sn[1][s] = ((k + 1) >> 1) << 4 | (m + (m < UST)); }
  tablolar(P->A); i32 *K = Kv + 32768, *L = Lv + 2048; const int N = P->n; memset(T, 0, (size_t)P->boy * 4);
  for (int j = 0; j < KAYIT * N; j++) R[j] = P->W0;
  static u8 yer[256]; memset(yer, 0, 256); if (P->ham == 0) for (int i = 0; i < 48; i++) yer[P->agac[i]] = i + 8;
  if (P->apm) for (int c = 0; c < 1 << 16; c++) for (int j = 0; j < 33; j++) { int x = (j - 16) * 512; AP[c * 64 + j] = K[x] << 6; }
  const u32 birim = P->boy / 2; const i32 esik = P->esik; u32 *a[NB]; i32 x[NB]; u32 h[NB]; double top = 0; int say = 0, atla = 0;
  for (int i = 0; i < n; i++) { const u32 *O = OZ[i]; float t0 = 0; int v = B[i];
    if (!(i & 2047)) { SIM[i >> 11] = top; if (refvar && i > n / 8 && top > REF[i >> 11] + PAY * 8) return 1e9; }
    for (int c = 0; c < N; c++) { u32 z = c * 0x2000 + 0x180000 - (P->ham ? O[0] * 4 : 0); for (int q = 0; q < P->uz[c]; q++) z = (z + O[P->oz[c][q]]) * 0x2F0B4C47u; h[c] = z ^ z >> 15; }
    u32 yol; int tur; u32 d; if (P->ham) { d = 7; yol = v; tur = 3; } else { d = 0; if (v == ' ') { yol = 0; tur = 1; } else if (yer[v]) { yol = yer[v]; tur = 2; } else { yol = 7 << 9 | v; tur = 4; } }
    u32 dizi = O[7], kip = O[8];
    for (int b = tur * 3 - 3; b >= 0; b -= 3) { int bas = yol >> b & 7, dolu = 0; u32 dk = d * 0x2F0B4C47u;
      for (int c = 0; c < N; c++) { u32 z = h[c] + dk; u32 *q = T + (z >> 8) % birim * 2;
        if ((*q ^ z) & 255) { u32 *o = (u32 *)((uintptr_t)q ^ 8); if ((*o ^ z) & 255) { int sq = *q >> 8 & 255, so = *o >> 8 & 255; if ((so & 15) + (so >> 4) < (sq & 15) + (sq >> 4)) q = o; q[0] = z & 255; q[1] = 0; dolu--; } else q = o; } dolu++; a[c] = q; }
      int w1 = 1024 + (d & 15) * 64 + (dizi & 7) * 8, w2 = 256 + dolu * 4 + kip, w3 = 512 + (dizi & 511);
      int w4 = 0;
      if (!P->ham) { u32 im = O[33]; int kb = O[86] > 3 ? 3 : O[86], u5 = O[66];
        switch (SER[10]) { case 1: w2 = 256 + dolu; break; case 2: w2 = 256 + (dolu << 2 | kb); break; case 3: w2 = 256 + (dolu << 3 | u5); break; case 4: w2 = 256 + dolu * 4 + kip + 64 * (d > 0) ; break; case 5: w2 = 256 + dolu * 4 + kip + 64 * (d & 7); break; case 6: w2 = 256 + dolu * 8 + (dizi & 7); break; }
        switch (SER[11]) { case 1: w3 = 1024*3 + (dizi & 4095); break; case 2: w3 = 1024 * 3 + (O[26] & 511); break; case 3: w3 = 1024 * 3 + (O[26] & 4095); break; case 4: w3 = 1024 * 3 + ((im & 31) << 5 | (im >> 8 & 31)); break; case 5: w3 = 3072 + (dizi & 511) * 4 + kip; break; case 6: w3 = 3072 + (O[0] & 255); break; case 7: w3 = 3072 + (O[55] & 255); break; case 8: w3 = 3072 + (dizi & 511) * 8 + d % 8; break; }
        switch (SER[11]) { case 19: w3 = 3072 + ((dizi & 255) * 2 | (d > 0)); break; case 20: w3 = 3072 + ((dizi & 127) * 4 | (d > 0) + (d > 7)); break; case 21: w3 = 3072 + ((dizi * 9 + (d > 0) * 256) & 511); break; case 22: w3 = 3072 + ((dizi + (d > 0) * 256) & 511); break; case 23: w3 = 3072 + ((dizi & 63) * 8 + (d > 0) * 4 + kip) ; break; case 24: w3 = 3072 + ((dizi & 63) * 8 + (d & 1) * 4 + kip) ; break; case 25: w3 = 3072 + (dizi & 511 ^ (d > 0) * 384); break; case 9: w3 = 3072 + ((dizi & 63) << 3 | (d & 7)); break; case 10: w3 = 3072 + ((dizi & 511) << 2 | (d & 3)); break; case 11: w3 = 3072 + ((dizi & 63) << 3 | (d & 7)) * 4 + kip; break; case 12: w3 = 3072 + ((dizi & 4095)); break; case 13: w3 = 3072 + ((dizi & 511) * 2 | (d > 0)); break; case 14: w3 = 3072 + ((dizi & 511) * 4 | (d > 0) + (d > 7)); break; case 15: w3 = 3072 + ((dizi & 63) * 4 + kip) * 8 + (d & 7); break; case 16: w3 = 3072 + (dizi & 511 ^ (d & 7) << 6); break; case 17: w3 = 3072 + ((dizi & 511) + (d & 7) * 73) % 2048; break; case 18: w3 = 3072 + ((dizi & 511) * 3 + kip) % 1536; break; }
        switch (SER[12]) { case 6: w1 = 1024 + (d & 63) * 8; break; case 7: w1 = 1024 + ((d & 15) * 64 + kip * 8); break; case 8: w1 = 1024 + (d > 63 ? 16 : d) * 64 + (dizi & 7) * 8; break;  case 1: w1 = 1024 + (d & 15) * 64; break; case 2: w1 = 1024 + (d & 15) * 64 + u5 * 8; break; case 3: w1 = 1024 + (d & 15) * 64 + kip * 8; break; case 4: w1 = 1024 + (d & 63) * 64 % 4096 + (dizi & 7) * 8 ; w3 += 4096; break; case 5: w1 = 1024 + (d & 15) * 64 + (O[68-3] >> 5) * 8; break; }
        switch (SER[13]) { case 1: w4 = 7168 + (O[65] & 255); break; case 2: w4 = 7168 + (O[66] & 7); break; case 3: w4 = 7168 + O[0]; break; case 4: w4 = 7168 + (O[55] & 255); break; case 5: w4 = 7168 + (O[26] & 511); break; case 6: w4 = 7168 + ((im & 31) << 5 | (im >> 8 & 31)); break; case 7: w4 = 7168 + d; if (d > 900) w4 = 7168; break; } }
      if (P->ham) { if (SER[3] & 1) w1 = 1024 + (d & 15) * 64 + O[0] * 8; if (SER[3] >> 4) { int k = SER[3] >> 4; w3 = 512 + (k == 1 ? (O[4] & 31) | O[0] << 5 : k == 2 ? (O[4] & 31) | (O[8 + 0] & 15) << 5 : k == 3 ? (O[45] & 31) | O[0] << 5 : k == 4 ? (O[45] & 127) | O[0] << 7 : k == 5 ? (O[1] & 31) | O[0] << 5 : k == 6 ? (O[45] & 7) | (O[46] & 7) << 3 | (O[47] & 7) << 6 : k == 7 ? (O[48] & 127) | O[0] << 7 : 0); } if (SER[3] & 2) w2 = 256 + dolu * 4 + O[0]; }
      for (int g = 1, r = 2; r >= 0; r--) { i32 dot = 0; int w = w1 + g;
        for (int c = 0; c < N; c++) { i32 *k = R + c * KAYIT; i32 y = L[k[((u8 *)a[c])[g]] >> 20]; x[c] = y; dot += mf(y, k[w] + k[w2] + k[w3] + (w4 ? k[w4] : 0)); }
        i32 q = K[dot >> 16], p = q + 32767; int bit = bas >> r & 1; i32 ps = p, *e0 = 0;
        if (P->apm) { i32 yy = dot >> 16; if (yy > 8191) yy = 8191; if (yy < -8191) yy = -8191; yy += 8192; u32 cx = P->apm == 2 ? ((d * 8 + g) << 8 ^ O[0]) : (((d * 8 + g) * 0x9E3779B1u + O[P->apm]) * 0x2F0B4C47u >> 16); int kes = yy >> 9, ku = yy & 511; e0 = AP + (cx & 65535) * 64 + kes; i32 pa = (e0[0] * (512 - ku) + e0[1] * ku) >> 15; if (ku > 255) e0++; int pay = P->secim[0]; ps = (p * (4 - pay) + (pa + 32767) * pay) >> 2; if (ps < 1) ps = 1; if (ps > 65535) ps = 65535; }
        float mal = LGT[bit ? ps : 65536 - ps]; top += mal; t0 += mal; say++;
        i32 hd = (bit << 16) - 32767, e = hd - q;
        if (mf(e, e) > esik) { const u8 *S = Sn[bit]; hd *= 1 << 6; if (e0) *e0 += ((bit ? 1 << 21 : -(1 << 21)) - *e0) >> P->apmh;
          for (int c = 0; c < N; c++) { i32 *k = R + c * KAYIT; i32 y = mf(x[c], e); k[w] += y; k[w2] += y; k[w3] += y; if (w4) k[w4] += y; u8 *t = (u8 *)a[c] + g; u32 s = *t; *t = S[s]; i32 z = k[s]; int m = z & 1023; k[s] = z + (i32)((u32)((hd - (z >> 10)) / m) << 10) + (m < 1023); } } else atla++;
        g = g * 2 + bit; }
      d = d * 8 + bas; }
    if (bayt) bayt[i] = t0; }
  ((Par *)P)->serbest[6] = say; ((Par *)P)->serbest[7] = atla; return top / 8;
}
