/* Modelin sabitlerini arar: hangi uzman neye baksın, harfler hangi sırada dursun.
 *
 * Buradaki hesap kaynak/model.kalem ile bit bit aynıdır; yalnız bayt üretmez, kararların kaç bit
 * tutacağını toplar. Arama bir tepeye tırmanmadır: rastgele küçük bir değişiklik yapılır, derlem
 * baştan tartılır, kısaldıysa değişiklik kalır. Kötü gidiş yarı yolda bırakılır.
 *
 *   ayar derlem kip saniye tohum hız ağırlık "uzmanlar" "harfler"
 *
 * kip 0 yazı, 7 makine kodu. Metinler Windows-1254'tür. Son satır bulunanların en iyisidir. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

enum { UZMAN = 12, KAYIT = 4096, KOVA = 0x80000, UÇ = UZMAN * KAYIT, EN_ÇOK = 24 };
#define KARMA 0x2F0B4C47u
#define ÇARP(x) (int32_t)((uint32_t)(x) * KARMA)
#define SOLA(x, n) (int32_t)((uint32_t)(x) << (n))

typedef struct { int hız, ağırlık; uint8_t harfler[57]; uint8_t uzman[UZMAN][EN_ÇOK]; } Ayar;

static uint8_t *M; static int BOY, HAM;
static int32_t eğri_[2 * UÇ + 1], ters_[4096], *const eğri = eğri_ + UÇ, *const ters = ters_ + 2048;
static uint8_t geçiş[2][256], izleyen[65536];
static union { int32_t söz[KOVA * 2]; uint8_t bayt[KOVA * 8]; } tablo __attribute__((aligned(64)));
/* Uzmanların kayıtları burada yan yana değil iç içedir: k sözcüğünün on iki uzmandaki hâli peş peşe */
static int32_t kayıt[KAYIT][16] __attribute__((aligned(64)));
static long sy, sb, sg, sk; static float bedel[65537];
static double yol[4096], enİyi[4096];          /* her 256 harfte bir toplam: şimdiki ve en iyi ayarın */

static inline int32_t kesir(int32_t x, int32_t y) { return (int32_t)((int64_t)x * y >> 16); }

static void tabloları_kur(int hız) {
    static int kurulu; if (kurulu == hız) return;
    kurulu = hız; memset(ters_, 0, sizeof ters_);
    for (int32_t x = 0, u = 0; x < UÇ; x++) {
        int32_t a = u >> 8; eğri[x] = a; eğri[-x] = -a; a >>= 4;
        if (!ters[a]) { ters[a] = x * hız; ters[~a] = -x * hız; }
        u += (0x400000 - (kesir(u, u) >> 8)) >> 10;
    }
    for (int x = 0; x < 256; x++) {
        int a = x & 15;
        geçiş[0][x] = x + (x < 240) * 16 - (a >> 1);
        geçiş[1][x] = x + (a < 15) - (x >> 5) * 16;
    }
    for (int i = 1; i <= 65536; i++) bedel[i] = -log2f(i / 65536.0f);
}

/* Derlemin kaç bit tutacağı; "sınır"ı aşacağı belliyse yarıda bırakıp büyük bir sayı döndürür.
 * "pay" verilirse her baytın payı oraya yazılır. */
static double tart(const Ayar *A, double sınır, float *pay) {
    tabloları_kur(A->hız);
    memset(&tablo, 0, sizeof tablo); memset(izleyen, 0, sizeof izleyen);
    for (int i = 0; i < KAYIT; i++) for (int j = 0; j < 16; j++) kayıt[i][j] = A->ağırlık;
    uint8_t sırası[256] = {0}; for (int i = 8; i < 56; i++) sırası[A->harfler[i]] = i;
    int32_t t[260] = {0}, satır = 0, önceki = -1, iz = -1; t['K'] = 256;
    double toplam = 0;
    for (int p = 0; p < BOY;) {
        int kay = HAM ? p & 3 : 0, v = M[p]; uint32_t özet[UZMAN]; double ilk = toplam;
        if (!(p & 255)) { yol[p >> 8] = toplam; if (p > BOY / 16 && toplam > enİyi[p >> 8] + sınır) return 1e12; }
        if (HAM) t['D'] = kay + t['`' + kay] * 8;
        for (int i = 0; i < UZMAN; i++) {
            uint32_t h = 0xC0000 + (UZMAN - 1 - i) * KAYIT * 4 - kay * 4;
            for (const uint8_t *b = A->uzman[i]; *b; b++) h = (h + (uint32_t)t[*b + kay]) * KARMA;
            özet[i] = h ^ h >> 15;
        }
        int d = HAM, adım, basamaklar;
        if (HAM) basamaklar = v, adım = 3; else if (v == ' ') basamaklar = 0, adım = 1;
        else if (sırası[v]) basamaklar = sırası[v], adım = 2; else basamaklar = 7 << 9 | v, adım = 4;
        while (adım--) {
            int basamak = basamaklar >> adım * 3 & 7, dolu = t['K']; uint8_t *kova[UZMAN]; uint32_t h[UZMAN]; int yeni = 0;
            for (int i = 0; i < UZMAN; i++) { h[i] = özet[i] + d * KARMA; kova[i] = tablo.bayt + (h[i] >> 13) * 8; __builtin_prefetch(kova[i]); }
            for (int i = 0; i < UZMAN; i++) {
                uint8_t *a = kova[i], *z = (uint8_t *)((uintptr_t)a ^ 8); dolu += 4;
                if ((*a ^ h[i]) & 255) {
                    if ((*z ^ h[i]) & 255) {
                        if ((z[1] & 15) + (z[1] >> 4) < (a[1] & 15) + (a[1] >> 4)) a = z;
                        memset(a, 0, 8); *a = h[i]; dolu -= 4; yeni |= 1 << i;
                    } else a = z;
                }
                kova[i] = a;
            }
            sb++; sy += __builtin_popcount(yeni); int32_t *w2 = kayıt[dolu], *w3 = kayıt[((t['D'] & 511) * 2 | (d == 0)) + 1023];
            int32_t(*w1)[16] = kayıt + ((d & 15 | 32) * 8 + (t['D'] & 7)) * 8;
            for (int g = 1, k = 2; k >= 0; k--) {
                int32_t *w = w1[g], girdi[16] __attribute__((aligned(64))), x = 0; int durum[UZMAN];
                for (int i = 0; i < UZMAN; i++) { durum[i] = kova[i][g]; girdi[i] = yeni >> i & 1 ? 0 : ters[kayıt[durum[i]][i] >> 20]; }
                for (int i = 0; i < UZMAN; i++) x += kesir(girdi[i], w[i] + w2[i] + w3[i]);
                int32_t a = eğri[x >> 16]; int bit = basamak >> k & 1;
                toplam += bedel[bit ? a + 0x8000 : 0x8000 - a];
                int32_t hedef = bit * 65536 - 0x8000; a = hedef - a;
                sk++; if (kesir(a, a)) { sg++;
                    hedef *= 64;
                    for (int i = 0; i < UZMAN; i++) { int32_t y = kesir(girdi[i], a); w[i] += y; w2[i] += y; w3[i] += y; }
                    for (int i = 0; i < UZMAN; i++) {
                        int32_t *q = &kayıt[durum[i]][i], n = *q & 1023;
                        kova[i][g] = geçiş[bit][durum[i]];
                        if (!(yeni >> i & 1)) *q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);
                    }
                }
                for (int i = 0; i < UZMAN; i++) if (yeni >> i & 1) kova[i][g] = geçiş[bit][0];
                g = g * 2 + bit;
            }
            d = d * 8 + basamak;
        }
        int s = d < 56 ? d >> 3 : 7;
        d = v; p++;
        memmove(t + 'b', t + 'a', 80); t['a'] = d; t['D'] = SOLA(t['D'], 3) | s;
        if (!HAM) {
            /* Harfin öğrettikleri; kaynak/model.kalem'in sonundaki satırlar */
            t['B'] = (t['B'] + 1) * (s < 1);
            if (s < 3) { t['S'] = 0; if (s) t['N'] = SOLA(t['N'], 8) | d; }
            else {
                if (!t['S']) { t['V'] = t['U']; t['U'] = 0; t['N'] = SOLA(t['N'], 8); }
                t['S'] = ÇARP(t['S'] + (d | 32));
            }
            t['U'] = ÇARP(t['U'] + d);
            t['1'] = s; t['6'] = SOLA(t['D'], 14); t['M'] = SOLA(t['N'], 24);
            t['K'] = (t['K'] ^ (d == '"') * 2) | (d == '#');
            t['A'] += (d == '(') + (d == '[') - (d == ')') - (d == ']');
            if (iz >= 0) izleyen[iz] = d;
            iz = d << 8 | t['b']; t['T'] = izleyen[iz];
            if (d == '\n') { önceki = satır; satır = p; t['K'] = 256; t['A'] = 0; }
            t[220] = M[önceki + p - satır];

        }
        if (pay) pay[p - 1] = toplam - ilk;
    }
    fprintf(stderr, "SAY yeni %.3f guncelleme %.3f karar/harf %.2f\n", (double)sy / (sb * UZMAN), (double)sg / sk, (double)sk / BOY);
    return toplam;
}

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
