#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
static uint8_t M_[8192], *M = M_ + 64; static int BOY; static int32_t X[1 << 21];
static unsigned bag(int c, int p, int d) {
    int k = p & 3; uint8_t *m = M + p;
    switch (c) {
        case 0: return k << 8 | d;
        case 1: return (k << 8 | d) + (k ? (m[-k] & 31) << 10 : 0);
        case 2: return (k << 8 | d) + ((m[-1] & 3) << 10);
        case 3: return (k << 8 | d) + ((m[-1] & 7) << 10);
        case 4: return (k << 8 | d) + ((m[-4] & 7) << 10);
        case 5: return (k << 8 | d) + ((m[-4]) << 10);
        case 6: return (k << 8 | d) + ((m[-1]) << 10);
        case 7: return (k << 8 | d) + ((m[-3] & 128) << 3);
        case 8: return d;
        case 9: return (k << 8 | d) + ((m[-1] & 31) << 10);
    }
    return 0;
}
static double sayac(int b, int64_t ilk, int64_t art, int64_t taban, int kay) {
    static int64_t Y[1 << 21]; for (int i = 0; i < 1 << 21; i++) Y[i] = ilk; double t = 0;
    for (int p = 0; p < BOY; p++) for (int d = 1, k = 7; k >= 0; k--) { int64_t *x = Y + bag(b, p, d) * 2; int bit = M[p] >> k & 1; int64_t to = (x[0] + x[1]) >> 16; int pr = to ? x[1] / to : 0; if (pr < 1 || pr > 65535) return 1e9;
        t -= log2((bit ? pr : 65536 - pr) / 65536.); x[bit] += art; x[!bit] = (x[!bit] + taban) >> 1; if (x[bit] > 0x7fffffff) return 2e9; d = d * 2 + bit; }
    return t / 8;
}
static double tek(int b, int r) { for (int i = 0; i < 1 << 21; i++) X[i] = 0; double t = 0;
    for (int p = 0; p < BOY; p++) for (int d = 1, k = 7; k >= 0; k--) { int32_t *x = X + bag(b, p, d); int bit = M[p] >> k & 1, pr = *x + 32768; t -= log2((bit ? pr : 65536 - pr) / 65536.); *x += ((bit << 16) - 32768 - *x) >> r; d = d * 2 + bit; } return t / 8; }
int main(int c, char **v) {
    FILE *f = fopen(v[1], "rb"); BOY = fread(M, 1, 8000, f); printf("%d bayt\n", BOY);
    for (int b = 0; b < 8; b += 7) for (int il = 0; il < 4; il++) { int64_t ilk[] = {0x01010101, 0x02020202, 0x04040404, 0x08080808}; printf("bağlam %d ilk %llx\n", b, ilk[il]); for (double a = 19; a <= 24.1; a += 0.5) { printf("  art 2^%.1f:", a); for (double tb = 20; tb <= 25.6; tb += 0.5) printf(" %5.0f", sayac(b, ilk[il], (int64_t)pow(2, a), (int64_t)pow(2, tb), 1) > 1e8 ? -1. : sayac(b, ilk[il], (int64_t)pow(2, a), (int64_t)pow(2, tb), 1)); printf("\n"); } }
}
