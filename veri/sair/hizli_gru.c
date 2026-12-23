/* hizli_gru.c — eğitim için GRU'nun ileri ve geri geçişi (yalnızca geliştirme aracı).
 * PyTorch'un işlemci üzerindeki GRU'sundan bu boyutlarda 2-3 kat hızlıdır; egit.py varsa
 * kendisi derler (gcc -O3 -march=native), yoksa PyTorch'un GRU'sunu kullanır.
 * Yerleşim: h[t][b][H]; kapı sırası r, z, n (3H); H 16'nın katı olmalı (egit.py doldurur).
 * Girdi tek-sıcak (one-hot) özelliklerin dizinleri olarak verilir: idx[t][b][F]. */
#include <math.h>
#include <string.h>
#include <stdlib.h>
#include <immintrin.h>
/* P[K][N] matrisini 48 ya da 16 sütunluk şeritlere dizer: [şerit][K][en] */
static void paketle(const float *P, int K, int N, float *o) {
    for (int n = 0; n < N; ) {
        int en = N - n >= 48 ? 48 : 16;
        for (int k = 0; k < K; k++) { memcpy(o, P + (size_t)k * N + n, en * 4); o += en; }
        n += en;
    }
}
/* Y[B][N] = X[B][K] · P (şeritlenmiş); N 16'nın katı */
static void carp(const float *X, const float *Pp, float *Y, int B, int K, int N) {
    for (int n = 0; n < N; ) {
        int en = N - n >= 48 ? 48 : 16;
        int b = 0;
        if (en == 48) {
            for (; b + 8 <= B; b += 8) {
                __m512 a[8][3];
                for (int i = 0; i < 8; i++) for (int j = 0; j < 3; j++) a[i][j] = _mm512_setzero_ps();
                const float *p = Pp; const float *x = X + (size_t)b * K;
                for (int k = 0; k < K; k++, p += 48) {
                    __m512 p0 = _mm512_loadu_ps(p), p1 = _mm512_loadu_ps(p + 16), p2 = _mm512_loadu_ps(p + 32);
                    #define S(i) { __m512 v = _mm512_set1_ps(x[(size_t)i * K + k]); \
                        a[i][0] = _mm512_fmadd_ps(v, p0, a[i][0]); a[i][1] = _mm512_fmadd_ps(v, p1, a[i][1]); a[i][2] = _mm512_fmadd_ps(v, p2, a[i][2]); }
                    S(0) S(1) S(2) S(3) S(4) S(5) S(6) S(7)
                    #undef S
                }
                for (int i = 0; i < 8; i++) for (int j = 0; j < 3; j++) _mm512_storeu_ps(Y + (size_t)(b + i) * N + n + 16 * j, a[i][j]);
            }
        }
        for (; b < B; b++) {
            for (int j = 0; j < en; j += 16) {
                __m512 a = _mm512_setzero_ps(); const float *p = Pp + j, *x = X + (size_t)b * K;
                for (int k = 0; k < K; k++, p += en) a = _mm512_fmadd_ps(_mm512_set1_ps(x[k]), _mm512_loadu_ps(p), a);
                _mm512_storeu_ps(Y + (size_t)b * N + n + j, a);
            }
        }
        Pp += (size_t)K * en; n += en;
    }
}
/* idx[t][b][F]; WiT[I][3H]; WhT[H][3H]; b3[3H]; h[T+1][B][H] (h[0] = 0).
 * Geri geçiş için r, z, n ve Wh·h'nin n bölümü (yn) saklanır: [T][B][H]. */
void ileri(int T, int B, int H, int F, const int *idx, const float *WiT, const float *WhT, const float *b3,
           float *h, float *R, float *Z, float *Nn, float *Yn) {
    int G = 3 * H; float *Pp = aligned_alloc(64, ((size_t)H * G * 4 + 63) / 64 * 64);
    float *Y = aligned_alloc(64, ((size_t)B * G * 4 + 63) / 64 * 64);
    paketle(WhT, H, G, Pp);
    for (int t = 0; t < T; t++) {
        const float *hp = h + (size_t)t * B * H; float *hn = h + (size_t)(t + 1) * B * H;
        carp(hp, Pp, Y, B, H, G);
        for (int b = 0; b < B; b++) {
            float e[G] __attribute__((aligned(64))); const int *ix = idx + ((size_t)t * B + b) * F;
            memcpy(e, b3, G * 4);
            for (int f = 0; f < F; f++) { const float *w = WiT + (size_t)ix[f] * G; for (int i = 0; i < G; i++) e[i] += w[i]; }
            const float *y = Y + (size_t)b * G; size_t o = ((size_t)t * B + b) * H;
            float *r = R + o, *z = Z + o, *n = Nn + o, *yn = Yn + o; const float *p = hp + (size_t)b * H; float *q = hn + (size_t)b * H;
            for (int i = 0; i < H; i++) r[i] = 1.0f / (1.0f + expf(-(e[i] + y[i])));
            for (int i = 0; i < H; i++) z[i] = 1.0f / (1.0f + expf(-(e[H + i] + y[H + i])));
            for (int i = 0; i < H; i++) { yn[i] = y[2 * H + i]; n[i] = tanhf(e[2 * H + i] + r[i] * yn[i]); }
            for (int i = 0; i < H; i++) q[i] = n[i] + z[i] * (p[i] - n[i]);
        }
    }
    free(Pp); free(Y);
}
/* gH[T][B][H] → gWiT (üstüne eklenir), gb3, dY[T][B][3H]; gWh = dYᵀ·h dışarıda hesaplanır. */
void geri(int T, int B, int H, int F, int I, const int *idx, const float *Wh, const float *h, const float *R, const float *Z,
          const float *Nn, const float *Yn, const float *gH, float *gWiT, float *gb3, float *dY) {
    int G = 3 * H; float *Pp = aligned_alloc(64, ((size_t)H * G * 4 + 63) / 64 * 64);
    float *C = calloc((size_t)B * H, 4), *D = aligned_alloc(64, ((size_t)B * H * 4 + 63) / 64 * 64);
    paketle(Wh, G, H, Pp);
    for (int t = T - 1; t >= 0; t--) {
        for (int b = 0; b < B; b++) {
            size_t o = ((size_t)t * B + b) * H;
            const float *r = R + o, *z = Z + o, *n = Nn + o, *yn = Yn + o, *p = h + o, *g = gH + o;
            float *c = C + (size_t)b * H, *y = dY + ((size_t)t * B + b) * G; float dn[H] __attribute__((aligned(64)));
            for (int i = 0; i < H; i++) {
                float d = g[i] + c[i];
                float a = d * (1 - z[i]) * (1 - n[i] * n[i]);
                dn[i] = a; y[2 * H + i] = a * r[i];
                y[i] = a * yn[i] * r[i] * (1 - r[i]);
                y[H + i] = d * (p[i] - n[i]) * z[i] * (1 - z[i]);
                c[i] = d * z[i];
            }
            const int *ix = idx + ((size_t)t * B + b) * F;
            for (int f = 0; f < F; f++) { float *w = gWiT + (size_t)ix[f] * G;
                for (int i = 0; i < 2 * H; i++) w[i] += y[i];
                for (int i = 0; i < H; i++) w[2 * H + i] += dn[i]; }
            for (int i = 0; i < 2 * H; i++) gb3[i] += y[i];
            for (int i = 0; i < H; i++) gb3[2 * H + i] += dn[i];
        }
        carp(dY + (size_t)t * B * G, Pp, D, B, G, H);
        for (size_t i = 0; i < (size_t)B * H; i++) C[i] += D[i];
    }
    free(Pp); free(C); free(D);
}
