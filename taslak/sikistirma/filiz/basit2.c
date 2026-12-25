// Tek bağlamlı küçük modeller: bağlam seçenekleri × güncelleme kuralları
#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
static uint8_t M_[8192], *M = M_ + 64; static int BOY; static int32_t T[1 << 20]; static int32_t N0[1 << 20], N1[1 << 20];
static unsigned bag(int c, int p, int d) {
    int k = p & 3; uint8_t *m = M + p;
    switch (c) {
        case 0: return k << 8 | d;
        case 1: return (k ? 4 + (k << 8) : 0) | d | (k ? 0 : 0);                    // aynı
        case 2: return (k << 8 | d) + (k == 1 ? (m[-1] & 31) << 10 : 0);              // a alanı komuta bağlı
        case 3: return (k << 8 | d) + (k ? (m[-k] & 31) << 10 : 0);                   // bütün alanlar komuta bağlı
        case 4: return (k << 8 | d) + (k ? (m[-k] & 128) << 3 : 0);                   // sayı işareti
        case 5: return (k << 8 | d) + (k == 3 ? (m[-3] & 128) << 3 : 0);
        case 6: return (k << 8 | d) + (k == 0 ? (m[-4] & 31) << 10 : 0);              // önceki komut
        case 7: return (k << 8 | d) + ((m[-4] & 3) << 10);
        case 8: return (k << 8 | d) + ((m[-1] & 3) << 10);
        case 9: return (k << 8 | d) + ((m[-1] & 128) << 3);
        case 10: return (k << 8 | d) + (k == 3 ? (m[-3] & 128) << 3 : k == 0 ? (m[-4] & 7) << 12 : 0);
    }
    return 0;
}
int main(int c, char **v) {
    FILE *f = fopen(v[1], "rb"); BOY = fread(M, 1, 8000, f);
    for (int b = 0; b <= 10; b++) { printf("bağlam %2d:", b);
        for (int r = 2; r <= 4; r++) { memset(T, 0, sizeof T); double t = 0; for (int p = 0; p < BOY; p++) for (int d = 1, k = 7; k >= 0; k--) { int32_t *x = &T[bag(b, p, d)]; int bit = M[p] >> k & 1, q = *x + 32768; double pr = q / 65536.; t -= log2(bit ? pr : 1 - pr); *x += ((bit << 16) - 32768 - *x) >> r; d = d * 2 + bit; } printf("  >>%d %5.0f", r, t / 8); }
        for (int L = 1; L <= 3; L++) for (int s = 0; s < 3; s++) { static int lim[] = {0, 15, 31, 255}, bas[] = {2, 3, 4}; memset(T, 0, sizeof T); double t = 0; for (int i = 0; i < 1 << 20; i++) N0[i] = bas[s] * 2; for (int p = 0; p < BOY; p++) for (int d = 1, k = 7; k >= 0; k--) { unsigned i = bag(b, p, d); int bit = M[p] >> k & 1; double pr = (T[i] + 32768) / 65536.; t -= log2(bit ? pr : 1 - pr); T[i] += ((bit << 16) - 32768 - T[i]) * 2 / N0[i]; if (N0[i] < lim[L] * 2) N0[i] += 2; d = d * 2 + bit; } printf("  n%d/%d %5.0f", bas[s], lim[L], t / 8); }
        printf("\n"); }
}
