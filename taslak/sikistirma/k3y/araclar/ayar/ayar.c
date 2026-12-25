/* Ayar: sıkıştırma modelinin sabitlerini arar. Kullanımı OKU.md'dedir; bunu ayarla.mjs çalıştırır.
 *
 * Model kaynak/model.kalem'de anlatılır, adlar oradakilerdir. Buradaki hesap onunkinin aynısıdır;
 * yalnız çabuk bitsin diye uzmanlar yan yana yürür, akış üretilmez, kaç bit tutacağı toplanır.
 *
 * Arama: sabitlerde rastgele küçük bir şey değişir, bütün yazı yeniden sıkıştırılır. Kısaltan
 * değişiklik kalır. Başlarda biraz uzatan da kalabilir, yoksa arama düştüğü ilk çukurdan çıkamaz;
 * bu hoşgörü gitgide azalır (benzetimli tavlama).
 *
 *   ayar <dosya> <ham> <saniye> <hoşgörü> <zar> <hız> <ağırlık> <karma> <türler> <uzmanlar>
 *
 * ham: yazıda 0, makine kodunda 7. Türler ile uzmanlar onaltılık yazılmış Windows-1254 baytlarıdır.
 * Önce eldeki sabitlerin, sonra her iyileşmenin satırı yazılır: süre, bayt, hız, ağırlık, karma,
 * türler, uzmanlar.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#ifndef UZMAN
#define UZMAN 13
#endif
enum { ŞERİT = 16, KAYIT = 4096, KOVA_BİTİ = 19, EŞ_BİTİ = 17, UÇ = UZMAN * KAYIT, HARF_ÇOK = 24 };

typedef struct {
    int32_t hız, ağırlık, karma;
    uint8_t türler[56], uzman[ŞERİT][HARF_ÇOK];
} Ayar;

static uint8_t *yazı;
static int boy, ham;

#define KATMAN(x, n) (int32_t)((uint32_t)(x) << (n))
static inline int32_t çarp(int32_t x, int32_t y) { return (int32_t)((uint32_t)x * (uint32_t)y); }
static inline int32_t kesir(int32_t x, int32_t y) { return (int32_t)((int64_t)x * y >> 16); }

/* ---------------------------------------------------------------- model */

static int32_t eğri_[2 * UÇ + 1], ters_[4096], *const eğri = eğri_ + UÇ, *const ters = ters_ + 2048;
static uint8_t sonra[2][256];
static float bedel[65537];                      /* olasılığı x / 65536 olan karar kaç bit tutar */

static void tabloları_kur(int hız) {
    static int kurulu;
    if (kurulu == hız) return;
    kurulu = hız;
    memset(ters_, 0, sizeof ters_);
    for (int32_t x = 0, y = 0; x < UÇ; x++) {
        int32_t a = y >> 8;
        eğri[x] = a;
        eğri[-x] = -a;
        a >>= 4;
        if (!ters[a]) { ters[a] = x * hız; ters[~a] = -x * hız; }
        y += (0x400000 - (kesir(y, y) >> 8)) >> 10;
    }
    for (int x = 0; x < 256; x++) {
        int a = x & 15;
        sonra[0][x] = x + (x < 240) * 16 - (a > 2) * (a >> 1);
        sonra[1][x] = x + (a < 15) - (x > 47) * (x >> 5) * 16;
    }
    for (int i = 1; i <= 65536; i++) bedel[i] = -log2f(i / 65536.0f);
}

static union { int32_t söz[2 << KOVA_BİTİ]; uint8_t bayt[8 << KOVA_BİTİ]; } kovalar __attribute__((aligned(64)));
static int32_t kayıt[KAYIT][ŞERİT] __attribute__((aligned(64)));
static int32_t eşler[1 << EŞ_BİTİ];
static uint8_t izleyen[1 << 16];

/* Yazının buraya kadarki bedeli: en iyi ayarınkini çok aşan deneme yarıda kesilir */
static double yol[1 << 14], en_iyi_yol[1 << 14];

/* Yazının A ile tutacağı bit sayısı; en iyi yolu sınır kadar aşarsa hemen 1e12. */
static double tart(const Ayar *A, double sınır) {
    const int32_t karma = A->karma;
    int32_t t_[320] = {0}, *t = t_ + 8, ayraçlar_[66] = {0}, *ayraçlar = ayraçlar_ + 1;
    int32_t satır = 0, önceki = -1, eş = 0, uzun = 0;
    uint32_t im = 0;
    int iz = 0;
    uint8_t yeri[256] = {0};
    double toplam = 0;

    tabloları_kur(A->hız);
    memset(&kovalar, 0, sizeof kovalar);
    memset(eşler, 0, sizeof eşler);
    memset(izleyen, 0, sizeof izleyen);
    for (int i = 0; i < KAYIT; i++) for (int u = 0; u < ŞERİT; u++) kayıt[i][u] = A->ağırlık << 16 | 2;
    for (int i = 8; i < 56; i++) yeri[A->türler[i]] = i;

    for (int p = 0; p < boy;) {
        const int kay = ham ? p & 3 : 0, harf = yazı[p];
        uint32_t özet[UZMAN];
        if (!(p & 255)) {
            yol[p >> 8] = toplam;
            if (p > boy / 16 && toplam > en_iyi_yol[p >> 8] + sınır) return 1e12;
        }
        if (ham) t['D'] = kay + t['`' + kay] * 8;
        for (int u = 0; u < UZMAN; u++) {
            uint32_t h = 0xA8000 + (UZMAN - 1 - u) * KAYIT * 4 - kay * 4;
            for (const uint8_t *b = A->uzman[u]; *b; b++) h = (h + (uint32_t)t[*b + kay]) * (uint32_t)karma;
            özet[u] = h ^ h >> 15;
        }

        /* Harf bir ile dört basamaktır; her basamak üç karar */
        int basamaklar, kalan, d = ham;
        if (ham) basamaklar = harf, kalan = 3;
        else if (harf == ' ') basamaklar = 0, kalan = 1;
        else if (yeri[harf]) basamaklar = yeri[harf], kalan = 2;
        else basamaklar = 7 << 9 | harf, kalan = 4;
        int32_t *üslup = kayıt[(t['K'] << 8 | t['a']) + 3064];
        while (kalan--) {
            const int basamak = basamaklar >> kalan * 3 & 7;
            int doluluk = t['K'] + UZMAN * 4 + 256;
            uint8_t *kova[UZMAN];
            uint32_t h[UZMAN];
            int32_t bilir[ŞERİT] = {0};
            for (int u = 0; u < UZMAN; u++) {
                h[u] = özet[u] + (uint32_t)d * (uint32_t)karma;
                kova[u] = kovalar.bayt + (h[u] >> (32 - KOVA_BİTİ)) * 8;
                __builtin_prefetch(kova[u]);
            }
            for (int u = 0; u < UZMAN; u++) {
                uint8_t *a = kova[u], *z = (uint8_t *)((uintptr_t)a ^ 8);
                bilir[u] = -1;
                if ((*a ^ h[u]) & 255) {
                    if ((*z ^ h[u]) & 255) {
                        if ((z[1] & 15) + (z[1] >> 4) < (a[1] & 15) + (a[1] >> 4)) a = z;
                        memset(a, 0, 8);
                        *a = h[u];
                        doluluk -= 4;
                        bilir[u] = 0;
                    } else a = z;
                }
                kova[u] = a;
            }
            int32_t(*soru)[ŞERİT] = kayıt + ((d & 15 | 32) * 8 + (t['D'] & 7)) * 8;
            int32_t *dizi = kayıt[((t['D'] & 511) * 2 | (d == 0)) + 1023], *dolu = kayıt[doluluk];
            for (int g = 1, k = 2; k >= 0; k--) {
                const int bit = basamak >> k & 1;
                int32_t *soruda = soru[g], *yer[ŞERİT], x = 0;
                int32_t değer[ŞERİT] __attribute__((aligned(64))) = {0}, sözü[ŞERİT] __attribute__((aligned(64))) = {0};
                int durum[ŞERİT];
                for (int u = 0; u < UZMAN; u++) {
                    durum[u] = kova[u][g];
                    yer[u] = &kayıt[durum[u]][u];
                    değer[u] = *yer[u];
                    sözü[u] = ters[değer[u] >> 20] & bilir[u];
                }
                for (int u = 0; u < ŞERİT; u++) x += kesir(sözü[u], soruda[u] + dizi[u] + üslup[u] + dolu[u]);
                int32_t a = eğri[x >> 16], hedef = bit * 65536 - 0x8000;
                toplam += bedel[bit ? a + 0x8000 : 0x8000 - a];
                a = hedef - a;
                if (kesir(a, a)) {
                    hedef *= 64;
                    for (int u = 0; u < ŞERİT; u++) {
                        int32_t pay = kesir(sözü[u], a);
                        soruda[u] += pay; dizi[u] += pay; üslup[u] += pay; dolu[u] += pay >> 1;
                    }
                    for (int u = 0; u < ŞERİT; u++) {
                        int32_t n = değer[u] & 1023, fark = (double)(hedef - (değer[u] >> 10)) / (n + (n == 0));
                        değer[u] += KATMAN(fark, 10) + (n < 1023);
                    }
                    for (int u = UZMAN - 1; u >= 0; u--) if (bilir[u]) {
                        int j = kova[u][g];
                        if (j == durum[u]) *yer[u] = değer[u];
                        else {                          /* iki uzman aynı kovaya düşmüş: çok seyrek */
                            int32_t *y = &kayıt[j][u], n = *y & 1023;
                            *y += KATMAN((hedef - (*y >> 10)) / n, 10) + (n < 1023);
                        }
                        kova[u][g] = sonra[bit][j];
                    }
                }
                for (int u = 0; u < UZMAN; u++) if (!bilir[u]) kova[u][g] = sonra[bit][0];
                g = g * 2 + bit;
            }
            d = d * 8 + basamak;
        }

        /* Uzmanların bir sonraki harfte bakacakları */
        const int s = d < 56 ? d >> 3 : 7;
        d = harf;
        p++;
        memmove(t + 'b', t + 'a', 80);
        t['a'] = d;
        t['D'] = KATMAN(t['D'], 3) | s;
        if (ham) continue;
        t['1'] = s;
        t['6'] = KATMAN(t['D'], 14);
        t['B'] = (t['B'] + 1) * (s < 1);
        const int32_t sözcük = t['S'];
        if (s < 3) {
            t['S'] = 0;
            if (s) t['N'] = KATMAN(t['N'], 8) | d;
        } else {
            if (!sözcük) { t['V'] = t['U']; t['U'] = 0; t['N'] = KATMAN(t['N'], 8); }
            t['S'] = çarp(sözcük + (d | 32), karma);
            if (t['b'] == '\n') t['F']++;
        }
        t['U'] = çarp(t['U'] + d, karma);
        t['M'] = KATMAN(t['N'], 24);
        t['K'] = (t['K'] ^ (d == '"') * 2) | (d == '#');
        int32_t a = t['A'] & 63;
        if (d == '(' || d == '[') ayraçlar[++a] = sözcük;
        if (d == ')' || d == ']') a--;
        if (d == ',') ayraçlar[a]++;
        if (d == '\n') { önceki = satır; satır = p; t['K'] = 0; a = 0; ayraçlar[0] = 0; }
        t['A'] = a;
        t['E'] = ayraçlar[a];
        t[0xDC] = yazı[önceki + p - satır];              /* Ü */
        if (p > 1) izleyen[iz] = d;
        iz = d << 8 | t['b'];
        t['T'] = izleyen[iz];
        im = (im + d) * ((uint32_t)karma << 6);
        if (uzun && yazı[eş] == d) uzun++, eş++;
        else {
            uint32_t y = im >> (32 - EŞ_BİTİ), z = im << 24;
            eş = eşler[y] ^ z;
            eşler[y] = p ^ z;
            uzun = !((uint32_t)(eş - 1) >> 23);
        }
        t['L'] = uzun ? yazı[eş] | (uzun > 4) << 8 : 0;
    }
    return toplam;
}

/* ---------------------------------------------------------------- arama */

static uint64_t zar_ = 88172645463325252ull;
static unsigned zar(unsigned n) {
    zar_ ^= zar_ << 13; zar_ ^= zar_ >> 7; zar_ ^= zar_ << 17;
    return (zar_ >> 20) % n;
}

static double saat(void) {
    struct timespec s;
    clock_gettime(CLOCK_MONOTONIC, &s);
    return s.tv_sec + s.tv_nsec * 1e-9;
}

/* Uzmanların bakabileceği özellikler; sık geçen daha sık denenir (\xDC: Ü) */
static const char *YAZI_ÖZELLİKLERİ = "aaabbbcccdefDSSSUUUVVNNMM16KKAATT\xDC\xDC" "BBFFLLEEE";
static const char *KOD_ÖZELLİKLERİ = "abcdefghijklmnop`_^`_^`_^ddccbbaah";

/* Uzman listesindeki her harf hem kaynakta hem modelin makine kodunda yer tutar: 11 bit. Bir
 * özelliği hesaplayan satırlar da (aşağı yukarı şu kadar bayt) ona bakan varsa gereklidir. */
static int özelliğin_bedeli(int h) {
    switch (h) {
    case 'L': return 130; case 'E': return 60; case 'T': return 40; case 0xDC: return 30; case 'F': return 28;
    case 'B': case 'N': return 24; case 'U': return 20; case 'M': case '6': return 14; case 'V': return 10; case '1': return 5;
    }
    return 0;
}

static double masraf(const Ayar *A) {
    int var[256] = {0};
    double bit = 0;
    for (int u = 0; u < UZMAN; u++)
        for (const uint8_t *b = A->uzman[u]; *b; b++) bit += 11 + (!ham && !var[*b]++ ? özelliğin_bedeli(*b) * 8 : 0);
    return bit;
}

static void sil(uint8_t *u, int i) { memmove(u + i, u + i + 1, strlen((char *)u + i)); }
static void ekle(uint8_t *u, int h) { int n = strlen((char *)u); u[n] = h; u[n + 1] = 0; }

static void değiştir(Ayar *A) {
    const char *özellikler = ham ? KOD_ÖZELLİKLERİ : YAZI_ÖZELLİKLERİ;
    int çeşit = strlen(özellikler), z = zar(100);
    /* Türler, hız, ağırlık ve karma iki kipte ortaktır; yazıda aranır */
    if (!ham && z < 12) {
        int i = 8 + zar(48), j = zar(2) ? 8 + zar(48) : (i & ~7) + zar(8);
        uint8_t h = A->türler[i]; A->türler[i] = A->türler[j]; A->türler[j] = h;
        return;
    }
    if (!ham && z < 15) { A->hız += (int)zar(21) - 10; return; }
    if (!ham && z < 17) { A->ağırlık += (int)zar(5) - 2; return; }
    if (!ham && z < 22) { A->karma = zar(1 << 16) << 16 | zar(1 << 15) << 1 | 1; return; }
    for (int tur = 1 + !zar(4) + !zar(8); tur--;) {
        uint8_t *u = A->uzman[zar(UZMAN)];
        z = zar(100);
        if (z < 6) {                                                    /* bambaşka bir uzman */
            u[0] = 0;
            for (int k = 1 + zar(4); k--;) { int h = (uint8_t)özellikler[zar(çeşit)]; if (!strchr((char *)u, h)) ekle(u, h); }
            continue;
        }
        if (z < 10) { memcpy(u, A->uzman[zar(UZMAN)], HARF_ÇOK); z = zar(100); }    /* birinin benzeri */
        int h = (uint8_t)özellikler[zar(çeşit)], n = strlen((char *)u);
        char *var = strchr((char *)u, h);
        if (z < 40 && n > 1) sil(u, zar(n));
        else if (var) { if (n > 1) sil(u, var - (char *)u); }
        else if (z < 70 && n) u[zar(n)] = h;
        else if (n < HARF_ÇOK - 2) ekle(u, h);
    }
}

static int bozuk(const Ayar *A) {
    if (A->hız < 1) return 1;
    for (int u = 0; u < UZMAN; u++) {
        if (!A->uzman[u][0]) return 1;
        for (int v = 0; v < u; v++) if (!strcmp((char *)A->uzman[u], (char *)A->uzman[v])) return 1;
    }
    return 0;
}

static void yaz(const Ayar *A, double süre, double bit) {
    printf("%.0f %.1f %d %d %d ", süre, bit / 8, A->hız, A->ağırlık, A->karma);
    for (int i = 0; i < 56; i++) printf("%02x", A->türler[i]);
    printf(" ");
    for (int u = 0; u < UZMAN; u++) { if (u) printf("20"); for (const uint8_t *b = A->uzman[u]; *b; b++) printf("%02x", *b); }
    puts("");
    fflush(stdout);
}

static void onaltılık(const char *k, uint8_t *b) { for (; *k; k += 2, b++) { unsigned x; sscanf(k, "%2x", &x); *b = x; } *b = 0; }

int main(int n, char **v) {
    if (n != 11) { fputs("bunu ayarla.mjs çalıştırır; OKU.md'ye bakın\n", stderr); return 1; }
    FILE *f = fopen(v[1], "rb");
    if (!f) { perror(v[1]); return 1; }
    fseek(f, 0, SEEK_END); boy = ftell(f); rewind(f);
    yazı = (uint8_t *)calloc(boy + 128, 1) + 64;
    if (fread(yazı, 1, boy, f) != (size_t)boy || boy >> 8 >= 1 << 14) return 1;
    ham = atoi(v[2]);
    const double süre = atof(v[3]), hoşgörü = atof(v[4]) * 8;
    zar_ ^= strtoull(v[5], 0, 0) * 0x9E3779B97F4A7C15ull;
    Ayar A = {.hız = atoi(v[6]), .ağırlık = atoi(v[7]), .karma = strtoll(v[8], 0, 0)};
    uint8_t türler[128], uzmanlar[512];
    onaltılık(v[9], türler);
    memcpy(A.türler, türler, 56);
    onaltılık(v[10], uzmanlar);
    int u = 0;
    for (char *s = strtok((char *)uzmanlar, " "); s; s = strtok(0, " "), u++) if (u < UZMAN) strcpy((char *)A.uzman[u], s);
    if (u != UZMAN) { fprintf(stderr, "%d uzman bekleniyordu, %d var\n", UZMAN, u); return 1; }

    double t0 = saat(), geçen, bedeli = tart(&A, 1e18), masrafı = masraf(&A), en_iyisi = bedeli + masrafı;
    memcpy(en_iyi_yol, yol, sizeof yol);
    yaz(&A, 0, bedeli);
    while ((geçen = saat() - t0) < süre) {
        Ayar B = A;
        değiştir(&B);
        if (bozuk(&B)) continue;
        double g = 1 - geçen / süre, hoş = -hoşgörü * g * g * log((zar(1 << 20) + 1) / 1048577.0), ek = masraf(&B) - masrafı;
        double b = tart(&B, 50 * 8 + hoş - (ek < 0 ? ek : 0));
        if (b + ek < bedeli + hoş) {
            A = B; bedeli = b; masrafı += ek;
            memcpy(en_iyi_yol, yol, sizeof yol);
            if (b + masrafı < en_iyisi - 1e-6) { en_iyisi = b + masrafı; yaz(&B, saat() - t0, b); }
        }
    }
    return 0;
}
