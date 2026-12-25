// Modelin C karşılığı: kaynak/model.kalem ile bit bit aynı hesap. Yalnız tartar, bayt üretmez.
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { UZMAN_ÇOK = 16, KAYIT = 4096, KOVA = 0x60000, EĞRİ = 65536, KARMA = 0x2F0B4C47 };
typedef struct { int uzman; int hız, ağırlık; uint8_t metne[256], koda[256], harfler[56]; } Ayar;

static int32_t eğri_[2 * EĞRİ + 1], tersi_[4097], uzman_[UZMAN_ÇOK * KAYIT];
static uint8_t sonraki[2][256];
static union { int32_t söz[KOVA * 2]; uint8_t bayt[KOVA * 8]; } tablo __attribute__((aligned(16)));
static int32_t izler[65536], yerler[65536];
static double bedel[65537];                   // 65536'da p olasılıklı bir kararın bit olarak bedeli
static double şimdiki[1024], başvuru[1024]; static int başvuru_var; static double pay; // kötü gidişi erken bırakmak için

static inline int32_t kesir(int32_t x, int32_t y) { return (int32_t)((int64_t)x * y >> 16); }

extern int SER[32];
static void eğriyi_kur(int hız) {
    static int kurulu, k2; if (kurulu == hız && k2 == SER[2]) return; kurulu = hız; k2 = SER[2];
    int32_t *eğri = eğri_ + EĞRİ, *tersi = tersi_ + 2048, u = 0;
    memset(eğri_, 0, sizeof eğri_); memset(tersi_, 0, sizeof tersi_);
    for (int x = 0; x < 49152; x++) {
        int32_t a = u >> 8; eğri[x] = a; eğri[-x] = -a; a >>= 4;
        if (!tersi[a]) { tersi[a] = x * hız + a * SER[2]; tersi[-a - 1] = -tersi[a]; }
        u += (0x400000 - (kesir(u, u) >> 8)) >> 10;
    }
    for (int s = 0; s < 256; s++) { int j = s >> 4, a = s & 15; sonraki[0][s] = (j + (j < 15)) * 16 + ((a + 1) >> 1); sonraki[1][s] = ((j + 1) >> 1) * 16 + a + (a < 15); }
    for (int i = 1; i <= 65536; i++) bedel[i] = -log2(i / 65536.0);
}


int SER[32] = {0, 1023};
// B'nin baş..son arasındaki baytlarının kaç bit tuttuğu. ham: makine kodu
static double tart(const uint8_t *B, int baş, int son, int ham, const Ayar *A, float *bayt_bedeli) {
    eğriyi_kur(A->hız);
    int32_t *eğri = eğri_ + EĞRİ, *tersi = tersi_ + 2048;
    const int U = A->uzman; const uint8_t *kod = ham ? A->koda : A->metne, *liste[UZMAN_ÇOK + 1];
    for (int i = 0; i < U; i++) { liste[i] = kod; while (*kod > ' ') kod++; if (*kod) kod++; }
    memset(&tablo, 0, sizeof tablo); memset(izler, 0, sizeof izler); memset(yerler, -1, sizeof yerler);
    for (int i = 0; i < U * KAYIT; i++) uzman_[i] = A->ağırlık;
    static uint8_t yer[256]; memset(yer, 0, sizeof yer); for (int i = 8; i < 56; i++) yer[A->harfler[i]] = i;
    int32_t t[256] = {0}; t['K'] = 256;
    int32_t satır = baş, önceki = baş - 1, eş = -1, öz = 0, *iz = izler; double toplam = 0;
    for (int p = baş; p < son; ) {
        int kay = ham ? p & 3 : 0, v = B[p]; uint32_t özet[UZMAN_ÇOK]; double ilk = toplam;
        if (!((p - baş) & 1023)) { int q = (p - baş) >> 10; şimdiki[q & 1023] = toplam; if (başvuru_var && p - baş > (son - baş) / 8 && toplam > başvuru[q & 1023] + pay) return 1e12; }
        if (ham) t['D'] = kay + t['`' + kay] * 8;
        for (int i = 0; i < U; i++) { uint32_t h = (uint32_t)((U - 1 - i) * KAYIT * 4 - kay * 4); for (const uint8_t *b = liste[i]; *b > ' '; b++) h = (h + (uint32_t)t[*b + kay]) * KARMA; özet[i] = h ^ h >> 15; }
        uint32_t yol; int tur, d = ham ? 7 : 0;
        if (ham) yol = v, tur = 3; else if (v == ' ') yol = 0, tur = 1; else if (yer[v]) yol = yer[v], tur = 2; else yol = 7 << 9 | v, tur = 4;
        while (tur--) {
            int basamak = yol >> tur * 3 & 7, w2 = t['K']; uint8_t *kova[UZMAN_ÇOK]; int32_t girdi[UZMAN_ÇOK];
            for (int i = 0; i < U; i++) {
                uint32_t h = özet[i] + (uint32_t)d * KARMA; int32_t *a = tablo.söz + (h >> 8) % KOVA * 2; w2 += 4;
                if ((*a ^ h) & 255) { int32_t *o = (int32_t *)((uintptr_t)a ^ 8);
                    if ((*o ^ h) & 255) { int j = ((uint8_t *)a)[1], z = ((uint8_t *)o)[1]; if ((z & 15) + (z >> 4) < (j & 15) + (j >> 4)) a = o; a[0] = h & 255; a[1] = 0; w2 -= 4; } else a = o; }
                kova[i] = (uint8_t *)a;
            }
            int w3 = ((t['D'] & 511) * 2 | (d > 0)) + 1024, w1 = ((d & 15) * 8 + (t['D'] & 7)) * 8 + 2048;
            for (int g = 1, k = 2; k >= 0; k--) {
                int w = w1 + g; int32_t x = 0; int sm = SER[0] == 0 ? 0 : SER[0] == 1 ? 3072 + 256 * (d > 0) : SER[0] == 2 ? 3072 + 256 * (2 - k) : SER[0] == 3 ? 3072 + 256 * ((d > 0) + (d > 55)) : 3072 + 256 * (t['D'] >> 0 & 3);
                for (int i = 0; i < U; i++) { int32_t *c = uzman_ + i * KAYIT, y = tersi[c[kova[i][g] + sm] >> 20]; girdi[i] = y; x += kesir(y, c[w] + c[w2] + c[w3]); }
                int32_t a = eğri[x >> 16], p1 = a + 0x8000; int bit = basamak >> k & 1;
                toplam += bedel[bit ? p1 : 65536 - p1];
                int32_t h = bit * 65536 - 0x8000; a = h - a;
                if (kesir(a, a)) { h *= 64; const uint8_t *s = sonraki[bit];
                    for (int i = 0; i < U; i++) { int32_t *c = uzman_ + i * KAYIT, y = kesir(girdi[i], a); c[w] += y; c[w2] += y; c[w3] += y; uint8_t *o = kova[i] + g; int j = *o; *o = s[j]; j += sm; int32_t q = c[j], z = q & 1023; c[j] = q + (int32_t)((uint32_t)((h - (q >> 10)) / z) << 10) + (z < SER[1]); } }
                g = g * 2 + bit;
            }
            d = d * 8 + basamak;
        }
        int s = 7; if (d < 56) s = d >> 3;
        p++;
        memmove(t + 'b', t + 'a', 80); t['a'] = v; t['D'] = (int32_t)((uint32_t)t['D'] << 3 | s);
#include "ozellikler.h"
        if (bayt_bedeli) bayt_bedeli[p - 1 - baş] = toplam - ilk;
    }
    return toplam;
}
