#include "ayar.c"
static uint64_t zar_ = 88172645463325252ull;
static unsigned zar(unsigned n) { zar_ ^= zar_ << 13; zar_ ^= zar_ >> 7; zar_ ^= zar_ << 17; return (zar_ >> 20) % n; }
static double saat(void) { struct timespec s; clock_gettime(CLOCK_MONOTONIC, &s); return s.tv_sec + s.tv_nsec * 1e-9; }
static const char *YAZI_ÖZ = "aaabbbcccdefDSSSUUUVVNNMM16KKAATT\xDC\xDC" "BB", *KOD_ÖZ = "abcdefghijklmnop`_^`_^`_^ddccbbaah";
static int uzunluk(const Ayar *A) { int n = 0; for (int i = 0; i < UZMAN; i++) n += strlen((char *)A->uzman[i]); return n; }
static void yazdır(const Ayar *A, FILE *f) { for (int i = 0; i < UZMAN; i++) fprintf(f, "%s%s", i ? " " : "", A->uzman[i]); fprintf(f, "\t%.48s\t%d\t%d\n", A->harfler + 8, A->hız, A->ağırlık); }
static void değiştir(Ayar *A) {
    const char *öz = HAM ? KOD_ÖZ : YAZI_ÖZ; int no = strlen(öz), z = zar(100);
    if (!HAM && z < 12) { int i = 8 + zar(48), j = zar(2) ? 8 + zar(48) : (i & ~7) + zar(8); uint8_t h = A->harfler[i]; A->harfler[i] = A->harfler[j]; A->harfler[j] = h; return; }
    if (z < 15) { A->hız += (int)zar(21) - 10; return; }
    if (z < 17) { A->ağırlık += ((int)zar(5) - 2) * 65536; return; }
    int tur = 1 + (zar(4) == 0) + (zar(8) == 0);
    while (tur--) {
        uint8_t *u = A->uzman[zar(UZMAN)]; int n = strlen((char *)u); z = zar(100);
        if (z < 6) { u[0] = 0; for (int k = 1 + zar(4); k--;) { char h = öz[zar(no)]; if (!strchr((char *)u, h)) { int m = strlen((char *)u); u[m] = h; u[m + 1] = 0; } } continue; }
        if (z < 10) { strcpy((char *)u, (char *)A->uzman[zar(UZMAN)]); n = strlen((char *)u); z = zar(100); }
        char h = öz[zar(no)]; char *var = strchr((char *)u, h);
        if (z < 40 && n > 1) { int i = zar(n); memmove(u + i, u + i + 1, n - i); }                 /* çıkar */
        else if (var) { if (n > 1) memmove(var, var + 1, strlen(var)); }
        else if (z < 70 && n > 0) u[zar(n)] = h;                                                    /* değiştir */
        else if (n < EN_ÇOK - 2) { u[n] = h; u[n + 1] = 0; }                                        /* ekle */
    }
}
static int aynıları_var(const Ayar *A) { for (int i = 0; i < UZMAN; i++) { if (!A->uzman[i][0]) return 1; for (int j = 0; j < i; j++) if (!strcmp((char *)A->uzman[i], (char *)A->uzman[j])) return 1; } return 0; }
int main(int n, char **v) {
    FILE *f = fopen(v[1], "rb"); fseek(f, 0, SEEK_END); BOY = ftell(f); rewind(f); M = calloc(BOY + 64, 1); M += 16; if (fread(M, 1, BOY, f)) fclose(f);
    HAM = atoi(v[2]); double süre = atof(v[3]); zar_ ^= (uint64_t)atoi(v[4]) * 0x9E3779B97F4A7C15ull; for (int i = 0; i < 9; i++) zar(2);
    Ayar A = {.hız = atoi(v[5]), .ağırlık = strtol(v[6], 0, 0)}; double HARF = n > 9 ? atof(v[9]) : 2;
    char *b = strtok(v[7], " "); for (int i = 0; b && i < UZMAN; i++, b = strtok(0, " ")) strcpy((char *)A.uzman[i], b);
    memset(A.harfler, ' ', 8); memcpy(A.harfler + 8, v[8], 48);
    double t0 = saat(), en = tart(&A, 1e18, 0); memcpy(enİyi, yol, sizeof yol); int uz = uzunluk(&A), say = 0;
    fprintf(stderr, "%d bayt: %.1f (%.1f sn)\n", BOY, en / 8, saat() - t0);
    Ayar E = A; double enk = en; const double T0 = getenv("ISI") ? atof(getenv("ISI")) * 8 : 0; double g;
    while ((g = (saat() - t0) / süre) < 1) {
        Ayar B = A; değiştir(&B); if (aynıları_var(&B)) continue;
        say++; int u = uzunluk(&B); double ceza = (u - uz) * HARF * 8, hoş = T0 * (1 - g) * (1 - g) * -log((zar(1 << 20) + 1) / 1048577.0);
        double y = tart(&B, 60 * 8 + hoş - (ceza < 0 ? ceza : 0), 0);
        if (y + ceza < en + hoş - 1e-6) {
            A = B; en = y; uz = u; memcpy(enİyi, yol, sizeof yol);
            if (y + u * HARF * 8 < enk + uzunluk(&E) * HARF * 8 - 1e-6) { fprintf(stderr, "%6.0f sn %5d  %.1f (%+.1f, %d harf)  ", saat() - t0, say, y / 8, (y - enk) / 8, u); yazdır(&B, stderr); E = B; enk = y; }
        }
    }
    A = E; en = enk;
    printf("%.1f\t%d\t", en / 8, say); yazdır(&A, stdout);
}
