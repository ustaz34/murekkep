// İkinci aşamayı (modelin kodu) açacak çok küçük bir modelin denemeleri
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
static uint8_t M_[8192], *M = M_ + 64; static int BOY;
typedef struct { int n; uint32_t maske[12]; int agirlik[12]; } Bag;      // maske: bit i → i+1 bayt geri; bit 31: p&3
static uint32_t say[1 << 22][2];
static double tart(const Bag *B, int tur, int art, int bas) {
    memset(say, 0, sizeof say); double top = 0; int nb = 1 << 22;
    for (int p = 0; p < BOY; p++) for (int d = 1, k = 7; k >= 0; k--) {
        uint32_t *z[12]; double a = bas, b = bas; int bit = M[p] >> k & 1;
        for (int i = 0; i < B->n; i++) {
            uint32_t h = i + 1; uint32_t m = B->maske[i];
            if (m >> 31) h = h * 4 + (p & 3); h = h * 257 + d;
            for (int j = 0; j < 24; j++) if (m >> j & 1) h = (h + M[p - 1 - j] + j * 256) * 0x2F0B4C47u, h ^= h >> 15;
            h *= 0x9E3779B1u; z[i] = say[h >> 10];
            int w = B->agirlik[i]; double wk = w;
            uint32_t n0 = z[i][0], n1 = z[i][1];
            if (tur & 1) if ((!n0) != (!n1)) wk *= 2;                 // tek yönlüyse daha güvenilir
            a += wk * n1; b += wk * n0;
        }
        double q = a / (a + b); q = q < 1 / 4096. ? 1 / 4096. : q > 4095 / 4096. ? 4095 / 4096. : q;
        top -= log2(bit ? q : 1 - q);
        for (int i = 0; i < B->n; i++) { z[i][bit] += art; uint32_t *o = &z[i][!bit]; if (tur & 2) *o = *o >> 1; else if (*o > 1) *o = (*o + 1) >> 1; }
        d = d * 2 + bit;
    }
    return top / 8;
}
static uint64_t zar_ = 88172645463325252ull; static unsigned zar(unsigned n) { zar_ ^= zar_ << 13; zar_ ^= zar_ >> 7; zar_ ^= zar_ << 17; return (zar_ >> 20) % n; }
int main(int c, char **v) {
    FILE *f = fopen(v[1], "rb"); BOY = fread(M, 1, 8000, f); int n = atoi(v[2]), deneme = atoi(v[3]); if (c > 4) zar_ ^= atoi(v[4]) * 7919;
    int tur = c > 5 ? atoi(v[5]) : 0;
    Bag B = {.n = n}; for (int i = 0; i < n; i++) B.maske[i] = i ? 1u << 31 | (1 << (i - 1)) : 1u << 31, B.agirlik[i] = 1 + i;
    double en = 1e9; int art = 2, bas = 1;
    for (int t = 0; t < deneme; t++) {
        Bag Y = B; int a2 = art, b2 = bas; if (t) { int k = 1 + zar(3); while (k--) { int i = zar(n), s = zar(10); if (s < 6) Y.maske[i] ^= zar(5) ? 1u << zar(zar(2) ? 8 : 16) : 1u << 31; else if (s < 9) { Y.agirlik[i] = 1 << zar(6); if (!zar(3)) Y.agirlik[i] = 1 + zar(24); } else if (zar(2)) a2 = 1 + zar(6); else b2 = 1 + zar(4); } }
        double y = tart(&Y, tur, a2, b2); if (y < en) { en = y; B = Y; art = a2; bas = b2; }
    }
    printf("%d bağlam: %.0f bayt (%.1f%%)  art %d bas %d ", n, en, 100 * en / BOY, art, bas); for (int i = 0; i < n; i++) { printf(" ["); if (B.maske[i] >> 31) printf("k"); for (int j = 0; j < 24; j++) if (B.maske[i] >> j & 1) printf(" %d", j + 1); printf("]*%d", B.agirlik[i]); } printf("\n");
}
