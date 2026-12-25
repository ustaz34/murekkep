// Kesin model, 2. sürüm: Kalem taslağının birebir karşılığı (sekizlik basamaklar, ortalanmış olasılıklar)
#include "model.h"
u32 (*OZ)[NOZ];
static i32 Kv[65536], Lv[65536]; static int KA = -1;
static void tablolar(int A) { if (KA == A) return; KA = A; i32 *K = Kv + 32768, *L = Lv + 32768; memset(Kv, 0, sizeof Kv); memset(Lv, 0, sizeof Lv); i32 u = 0, j = 0;
  for (int x = 0; x < 32000; x++) { i32 a = u >> 7, z = x * A; K[x] = a; K[-x] = -a; while (j <= a) { L[j] = z; L[-j] = -z; j++; } u += (0x200000 - (mf(u, u) >> 7)) >> 8; } }
#define KAYIT 2048
static i32 *R; static u32 *T; static u8 Sn[2][256]; static float LGT[65537]; static i32 *AP; static int hz;
int SER[32]; // serbest deney anahtarları
double olc(const u8 *B, int n, const Par *P, float *bayt) {
  if (!hz) { hz = 1; R = aligned_alloc(64, 4 * KAYIT * NB); T = aligned_alloc(64, 32 << 20); AP = malloc(4 << 22); for (int i = 1; i <= 65536; i++) LGT[i] = -log2(i / 65536.0); LGT[0] = 40; }
  int UST = SER[0] ? SER[0] : 15; for (int s = 0; s < 256; s++) { int k = s >> 4, m = s & 15; Sn[0][s] = (k + (k < UST)) << 4 | (m + 1) >> 1; Sn[1][s] = ((k + 1) >> 1) << 4 | (m + (m < UST)); }
  tablolar(P->A); i32 *K = Kv + 32768, *L = Lv + 32768; const int N = P->n, C0 = P->serbest[0], CA = P->serbest[1], CS = P->serbest[2]; // sayaç başı, artışı, ölçek kayması
  memset(T, 0, (size_t)P->boy * 4);
  for (int i = 0; i < N; i++) { i32 *c = R + i * KAYIT; for (int j = 0; j < KAYIT; j++) c[j] = P->W0;
    for (int s = 0; s < 256; s++) { int k = s >> 4, m = s & 15; i32 v = SER[1] == 0 ? (i32)((u32)((m - k) * (1 << 21) / (m + k + 1)) << 10) : SER[1] == 1 ? 0 : SER[1] == 2 ? (m - k) * (1 << 26) : SER[1] == 3 ? (m - k) * (1 << 27) : (i32)((u32)(((m > 0) - (k > 0)) * 0x100000) << 10); c[s] = (v & ~1023) + C0; } }
  static u8 yer[256]; memset(yer, 0, 256); if (P->ham == 0) for (int i = 0; i < 48; i++) yer[P->agac[i]] = i + 8;
  if (P->apm) for (int c = 0; c < 1 << 16; c++) for (int j = 0; j < 33; j++) { int x = (j - 16) * 128; AP[c * 64 + j] = K[x] << 6; }
  const u32 birim = P->boy / 2; const i32 esik = P->esik; const int enust = P->enust; u32 *a[NB]; i32 x[NB]; u32 h[NB]; double top = 0; int say = 0, atla = 0;
  for (int i = 0; i < n; i++) { const u32 *O = OZ[i]; float t0 = 0; int v = B[i];
    for (int c = 0; c < N; c++) { u32 z = c * 0x4000; for (int q = 0; q < P->uz[c]; q++) z = (z + O[P->oz[c][q]]) * 0x2F0B4C47u; h[c] = z ^ z >> 15; }
    u32 yol; int tur; u32 d; // kalan basamaklar (en üstteki önce)
    if (P->ham) { d = 7; yol = v; tur = 3; } else { d = 0; if (v == ' ') { yol = 0; tur = 1; } else if (yer[v]) { yol = yer[v]; tur = 2; } else { yol = 7 << 9 | v; tur = 4; } }
    u32 dizi = O[7];
    for (int b = tur * 3 - 3; b >= 0; b -= 3) { int bas = yol >> b & 7, dolu = 0; u32 dk = d * 0x3D4D51CBu;
      for (int c = 0; c < N; c++) { u32 z = h[c] + dk; u32 *q = T + (z >> 8) % birim * 2;
        if ((*q ^ z) & 255) { u32 *o = (u32 *)((uintptr_t)q ^ 8); if ((*o ^ z) & 255) { int sq = *q >> 8 & 255, so = *o >> 8 & 255; int yq, yo; if (SER[2] == 0) { yq = (sq & 15) + (sq >> 4); yo = (so & 15) + (so >> 4); } else if (SER[2] == 1) { yq = *q >> 8; yo = *o >> 8; } else if (SER[2] == 2) { yq = *q; yo = *o; } else if (SER[2] == 3) { yq = sq % 15; yo = so % 15; } else if (SER[2] == 4) { yq = *q >> 1; yo = *o >> 1; } else { yq = q[1] + q[0]; yo = o[1] + o[0]; }
              if (yo < yq) q = o; q[0] = z & 255; q[1] = 0; dolu--; } else q = o; } dolu++; a[c] = q; }
      int w1 = 1024 + (d & 15) * 64 + (P->ham ? O[0] : dizi & 7) * 8, w2 = 256 + dolu * 4 + O[8], w3 = 512 + (dizi & 511);
      for (int g = 1, r = 2; r >= 0; r--) { i32 dot = 0; int w = w1 + g;
        for (int c = 0; c < N; c++) { i32 *k = R + c * KAYIT; i32 y = L[k[((u8 *)a[c])[g]] >> 16]; x[c] = y; dot += mf(y, k[w] + k[w2] + k[w3]); }
        i32 q = K[dot >> 16], p = q + 32767; int bit = bas >> r & 1; i32 ps = p, *e0 = 0;
        if (P->apm) { i32 yy = dot >> 16; if (yy > 2047) yy = 2047; if (yy < -2047) yy = -2047; yy += 2048; u32 cx = P->apm == 1 ? (d & 63) << 6 | (dizi & 7) << 3 | g : P->apm == 2 ? ((d * 8 + g) << 8 ^ O[0]) : (((d * 8 + g) * 0x9E3779B1u + O[P->apm]) * 0x2F0B4C47u >> 16); int kes = yy >> 7, ku = yy & 127; e0 = AP + (cx & 65535) * 64 + kes; i32 pa;
          if (P->apmh > 100) { pa = (e0[0] * (128 - ku) + e0[1] * ku) >> 13; if (ku > 63) e0++; } else { if (ku > 63) e0++; pa = e0[0] >> 6; } int pay = P->secim[0]; ps = (p * (4 - pay) + (pa + 32767) * pay) >> 2; if (ps < 1) ps = 1; if (ps > 65535) ps = 65535; }
        float mal = LGT[bit ? ps : 65536 - ps]; top += mal; t0 += mal; say++;
        i32 hd = (bit << 16) - 32767, e = hd - q;
        if (mf(e, e) > esik) { const u8 *S = Sn[bit]; hd *= 1 << 7;
          if (e0) *e0 += ((bit ? 1 << 21 : -(1 << 21)) - *e0) >> (P->apmh % 100);
          for (int c = 0; c < N; c++) { i32 *k = R + c * KAYIT; i32 y = mf(x[c], e); k[w] += y; k[w2] += y; k[w3] += y; u8 *t = (u8 *)a[c] + g; u32 s = *t; *t = S[s]; i32 z = k[s]; int m = z & 1023; k[s] = z + (i32)((u32)(CS == 1 ? (hd - (z >> 9)) / m : ((hd >> 1) - (z >> 10)) / m) << 10) + (m < enust) * CA; } } else atla++;
        g = g * 2 + bit; }
      d = d * 8 + bas; }
    if (bayt) bayt[i] = t0; }
  ((Par *)P)->serbest[6] = say; ((Par *)P)->serbest[7] = atla; return top / 8;
}
