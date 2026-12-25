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

enum { UZMAN = 12, KAYIT = 4096, KOVA = 0xC0000, UÇ = UZMAN * KAYIT, EN_ÇOK = 24 };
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
static float bedel[65537];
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
            int basamak = basamaklar >> adım * 3 & 7, dolu = t['K']; uint8_t *kova[UZMAN]; uint32_t h[UZMAN];
            for (int i = 0; i < UZMAN; i++) { h[i] = özet[i] + d * KARMA; kova[i] = tablo.bayt + (h[i] >> 8) % KOVA * 8; __builtin_prefetch(kova[i]); }
            for (int i = 0; i < UZMAN; i++) {
                uint8_t *a = kova[i], *z = (uint8_t *)((uintptr_t)a ^ 8); dolu += 4;
                if ((*a ^ h[i]) & 255) {
                    if ((*z ^ h[i]) & 255) {
                        if ((z[1] & 15) + (z[1] >> 4) < (a[1] & 15) + (a[1] >> 4)) a = z;
                        memset(a, 0, 8); *a = h[i]; dolu -= 4;
                    } else a = z;
                }
                kova[i] = a;
            }
            int32_t *w2 = kayıt[dolu], *w3 = kayıt[((t['D'] & 511) * 2 | (d == 0)) + 1023];
            int32_t(*w1)[16] = kayıt + ((d & 15 | 32) * 8 + (t['D'] & 7)) * 8;
            for (int g = 1, k = 2; k >= 0; k--) {
                int32_t *w = w1[g], girdi[16] __attribute__((aligned(64))), x = 0; int durum[UZMAN];
                for (int i = 0; i < UZMAN; i++) { durum[i] = kova[i][g]; girdi[i] = ters[kayıt[durum[i]][i] >> 20]; }
                for (int i = 0; i < UZMAN; i++) x += kesir(girdi[i], w[i] + w2[i] + w3[i]);
                int32_t a = eğri[x >> 16]; int bit = basamak >> k & 1;
                toplam += bedel[bit ? a + 0x8000 : 0x8000 - a];
                int32_t hedef = bit * 65536 - 0x8000; a = hedef - a;
                if (kesir(a, a)) {
                    hedef *= 64;
                    for (int i = 0; i < UZMAN; i++) { int32_t y = kesir(girdi[i], a); w[i] += y; w2[i] += y; w3[i] += y; }
                    for (int i = 0; i < UZMAN; i++) {
                        int32_t *q = &kayıt[durum[i]][i], n = *q & 1023;
                        kova[i][g] = geçiş[bit][durum[i]];
                        *q += SOLA((hedef - (*q >> 10)) / n, 10) + (n < 1023);
                    }
                }
                g = g * 2 + bit;
            }
            d = d * 8 + basamak;
        }
        int s = d < 56 ? d >> 3 : 7;
        d = v; p++;
        memmove(t + 'b', t + 'a', 80); t['a'] = d; t['D'] = SOLA(t['D'], 3) | s;
        if (!HAM) {
#include "ozellikler.h"
        }
        if (pay) pay[p - 1] = toplam - ilk;
    }
    return toplam;
}
