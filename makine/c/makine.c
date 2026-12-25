/* Mürekkep makinesi, C ile. Tarifi belgeler/makine.md dosyasındadır; komutları yürüten kısım
 * cekirdek.h'de, dış dünyayla ilgili her şey buradadır.
 *
 *   cc -O2 -o makine makine.c
 *   ./makine ham.img                               uçbirimde çalıştırır
 *   ./makine ham.img --pencere                     pencerede çalıştırır (X11)
 *   ./makine ham.img --kare 60 --cikti ekran.pbm   60 kare yürütür, ekranı yazar
 *   ./makine --uyum sinama.img 4000                uyum sınaması (testler/uyum/OKU.md)
 *
 * Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <termios.h>
#include <time.h>
#include <unistd.h>
#include "cekirdek.h"

/* ---------------------------------------------------------------- aygıtlar */

static int canlı;                            /* gerçek saatle, okurla mı çalışıyor */
static int32_t kare, son_kare;               /* gösterilen kare sayısı; başsız çalışmanın sonu */
static uint8_t resim[512 * 48];              /* ekranda duran resim */
static uint8_t *saklanan;                    /* SAKLA'nın sakladığı */
static size_t saklanan_boy;
static char dolap[4096];                     /* onun dosyası; başsız çalışırken boş */
static int32_t olaylar[256];                 /* halka biçiminde kuyruk */
static uint8_t olay_baş, olay_son;

static void olay_koy(int tür, int değer) { olaylar[olay_son++] = tür << 24 | değer; }

static double saniye(void) {
    static double açılış;
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    double şimdi = (double)t.tv_sec + (double)t.tv_nsec / 1e9;
    if (açılış == 0) açılış = şimdi;
    return şimdi - açılış;
}

/* Başsız çalışırken her kare 20 milisaniye sürer; gün hep aynı gündür. */
static int32_t saat(int soru) {
    time_t t = time(NULL);
    struct tm y = *localtime(&t);
    int gün_içi = canlı ? (y.tm_hour * 60 + y.tm_min) * 60 + y.tm_sec : 43200;
    int32_t ms = canlı ? (int32_t)(saniye() * 1000) : 20 * kare;
    if (soru == 0) return ms;
    if (soru == 1) return canlı ? (int32_t)((t + y.tm_gmtoff) / 86400) : 19659;
    if (soru == 2) return gün_içi * 1000 + (canlı ? 0 : ms);
    return 0;
}

/* Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur. */
static void damla(int x, int y, int çap) {
    static FILE *d;
    static char *metin;
    static size_t boy;
    if (!canlı) return;
    if (!d) d = open_memstream(&metin, &boy);
    if (çap) { fprintf(d, "<circle cx='%d' cy='%d' r='%g'%s/>\n", x, y, abs(çap) / 2.0, çap < 0 ? " fill='#fff'" : ""); return; }
    char ad[4200];
    snprintf(ad, sizeof ad, "%s-%ld.svg", dolap, (long)time(NULL));
    FILE *k = fopen(ad, "w");
    fclose(d);
    if (k) {
        fprintf(k, "<svg xmlns='http://www.w3.org/2000/svg' width='%gmm' height='%gmm' viewBox='0 0 %d %d'>\n%s</svg>\n",
                x / 100.0, y / 100.0, x, y, metin);
        fclose(k);
    }
    free(metin);
    d = NULL;
}

static void sakla(const void *veri, size_t boy) {
    saklanan = realloc(saklanan, boy);
    memcpy(saklanan, veri, saklanan_boy = boy);
    FILE *d = *dolap ? fopen(dolap, "wb") : NULL;
    if (d) { fwrite(veri, 1, boy, d); fclose(d); }
}

static int32_t aygıt(int no, int32_t s0, int32_t s1, int32_t s2) {
    uint32_t yer = (uint32_t)s0 & BAYT_MASKESİ, kalan = BELLEK - yer;
    int32_t boy = s1 < 0 ? 0 : s1 > (int32_t)kalan ? (int32_t)kalan : s1;
    switch (no) {
    case 0: durum = DURDU; return 0;
    case 1:
        memset(resim, 0, sizeof resim);      /* belleğin sonunu aşan satırlar boş kalır */
        memcpy(resim, M.bayt + yer, kalan < sizeof resim ? kalan : sizeof resim);
        if (++kare == son_kare) durum = DURDU;
        if (canlı) durum = EKRAN;            /* canlı_çalıştır gösterir, sonra yanıtlar */
        return saat(0);
    case 2: return saat(s0);
    case 3: return olay_baş == olay_son ? 0 : olaylar[olay_baş++];
    case 5: damla(s0, s1, s2); return 0;
    case 7: if (boy) sakla(M.bayt + yer, (size_t)boy); return 0;
    case 8:
        if ((size_t)boy > saklanan_boy) boy = (int32_t)saklanan_boy;
        if (boy) memcpy(M.bayt + yer, saklanan, (size_t)boy);
        return boy;
    case 9: return 512;
    case 10: fputc(s0 & 255, stderr); return 0;
    }
    return 0;
}

/* ---------------------------------------------------------------- uçbirim */

static int en = 2, üst, sol;                 /* sayfanın nokta olarak eni, görünen ilk satırı; sol boşluk */
static int bakış;                            /* 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru */
static int kapat;

static int nokta(const uint8_t *r, int x, int y) { return r[y * 48 + (x >> 3)] >> (x & 7) & 1; }

/* Sayfayı uçbirime sığdırıp Braille harfleriyle (her biri 2 × 4 nokta) çizer. */
static void çiz(const uint8_t *r, int sütun, int satır, int temizle) {
    static const int BRAILLE[4][2] = {{1, 8}, {2, 16}, {4, 32}, {64, 128}};
    double artık[360] = {0};
    en = bakış ? 360 : 4 * satır * 360 / 512;
    if (en > 2 * sütun) en = 2 * sütun;
    en = en > 360 ? 360 : en < 2 ? 2 : en & -2;
    int boy = 512 * en / 360;
    üst = (bakış - 1) * 2 * satır;
    if (üst > boy - 4 * satır) üst = boy - 4 * satır;
    if (üst < 0) üst = 0;
    üst &= -4;
    sol = (sütun - en / 2) / 2;
    if (temizle) printf("\x1b[0m\x1b[2J");
    printf("\x1b[38;2;30;28;26;48;2;244;240;230m");
    for (int v0 = üst; v0 < boy && v0 < üst + 4 * satır; v0 += 4) {
        uint8_t harf[180] = {0};
        for (int v = v0; v < v0 + 4 && v < boy; v++) {
            double sağa = 0;
            for (int u = 0; u < en; u++) {
                /* noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir */
                int dolu = 0, alan = 0;
                for (int y = v * 360 / en; y < (v + 1) * 360 / en; y++)
                    for (int x = u * 360 / en; x < (u + 1) * 360 / en; x++) { dolu += nokta(r, x, y); alan++; }
                double pay = (double)dolu / alan + sağa + artık[u];
                if (pay >= 0.5) { harf[u / 2] |= (uint8_t)BRAILLE[v & 3][u & 1]; pay -= 1; }
                sağa = artık[u] = pay / 2;
            }
        }
        printf("\x1b[%d;%dH", (v0 - üst) / 4 + 1, sol + 1);
        for (int i = 0; i < en / 2; i++) printf("\xe2%c%c", 0xa0 | harf[i] >> 6, 0x80 | (harf[i] & 63));
    }
    fflush(stdout);
}

/* UTF-8 harfini Windows-1254'e çevirir: Türkçenin altı harfi dışında ilk 256 kod aynıdır. */
static int harfe_çevir(const uint8_t **p) {
    static const int ÖZEL[] = {0x11e, 0xd0, 0x130, 0xdd, 0x15e, 0xde, 0x11f, 0xf0, 0x131, 0xfd, 0x15f, 0xfe};
    int k = *(*p)++, n = k < 0xc0 ? 0 : k < 0xe0 ? 1 : k < 0xf0 ? 2 : 3;
    if (n) k &= 63 >> n;
    while (n-- && **p) k = k << 6 | (*(*p)++ & 63);
    for (int i = 0; i < 12; i += 2) if (ÖZEL[i] == k) return ÖZEL[i + 1];
    return k < 256 ? k : '?';
}

static void tuşa_bas(int h) { olay_koy(1, h); olay_koy(0, 0); olay_koy(2, h); }  /* bir kare sonra kalkar */

static void fare(int düğme, int x, int y, int kalktı) {
    x = ((x - 1 - sol) * 2 + 1) * 360 / en;
    y = ((y - 1) * 4 + 2 + üst) * 360 / en;
    x = x < 0 ? 0 : x > 359 ? 359 : x;
    y = y < 0 ? 0 : y > 511 ? 511 : y;
    if (düğme < 64) olay_koy(kalktı ? 5 : düğme & 32 ? 4 : 3, x << 12 | y);
}

static void tuşlara_bak(void) {
    static const struct { const char *dizi; int tuş; } ÖZEL[] = {
        {"[D", 1}, {"[C", 2}, {"[A", 3}, {"[B", 4}, {"[15~", 5}, {"[3~", 127}, {"[6~", -1}, {"[5~", -2}};
    uint8_t girdi[4096];
    ssize_t n = read(0, girdi, sizeof girdi - 1);
    if (n <= 0) return;
    girdi[n] = 0;
    for (const uint8_t *p = girdi; *p;) {
        int düğme, x, y, boy = 0;
        char son;
        if (sscanf((const char *)p, "\x1b[<%4d;%4d;%4d%c%n", &düğme, &x, &y, &son, &boy) == 4) {
            fare(düğme, x, y, son == 'm');
            p += boy;
        } else if (*p == 27 && p[1] == '[') {
            boy = 2 + (int)strspn((const char *)p + 2, "0123456789;<");
            boy += p[boy] != 0;                          /* dizinin sonundaki harf */
            for (int i = 0; i < 8; i++)
                if (strlen(ÖZEL[i].dizi) == (size_t)boy - 1 && !memcmp(p + 1, ÖZEL[i].dizi, (size_t)boy - 1)) {
                    if (ÖZEL[i].tuş > 0) tuşa_bas(ÖZEL[i].tuş);
                    else bakış = ÖZEL[i].tuş == -1 ? bakış + 1 : bakış > 0 ? bakış - 1 : 0;
                }
            p += boy;
        } else if (*p == 'Q' - 64) { kapat = 1; p++; }
        else if (*p == 'D' - 64) { kesme = 1; p++; }
        else if (*p < 27 && !strchr("\b\t\n\r", *p)) olay_koy(7, *p++ + 96);
        else if (*p == 127) { tuşa_bas(8); p++; }
        else if (*p == '\r') { tuşa_bas(10); p++; }
        else tuşa_bas(harfe_çevir(&p));
    }
}

static void uçbirimde_göster(void) {
    static uint8_t eski[sizeof resim];
    static int eski_bakış = -1, eski_sütun, eski_satır;
    static double çizildi;
    struct winsize b = {0};
    ioctl(1, TIOCGWINSZ, &b);
    int değişti = bakış != eski_bakış || b.ws_col != eski_sütun || b.ws_row != eski_satır;
    if (değişti || memcmp(eski, resim, sizeof eski)) {
        memcpy(eski, resim, sizeof eski);
        çiz(resim, eski_sütun = b.ws_col, eski_satır = b.ws_row, değişti);
        eski_bakış = bakış;
    }
    double kalan = çizildi + 1.0 / 30 - saniye();
    if (kalan > 0) usleep((useconds_t)(kalan * 1e6));
    çizildi = saniye();
    tuşlara_bak();
}

/* ---------------------------------------------------------------- pencere */

#include "pencere.h"

/* ---------------------------------------------------------------- başlangıç */

/* Makineyi sıfırlar, görüntüyü 0 adresine koyar. */
static void aç(const char *yol) {
    memset(&M, 0, sizeof M);
    memset(R, 0, sizeof R);
    pc = f = 0;
    derinlik = durum = kesme = kare = 0;
    sayaç = saklanan_boy = 0;
    FILE *d = fopen(yol, "rb");
    if (!d) { perror(yol); exit(1); }
    if (fread(M.bayt, 1, BELLEK, d) == 0 && ferror(d)) { perror(yol); exit(1); }
    fclose(d);
}

static uint32_t crc32(const void *veri, size_t boy) {
    static uint32_t tablo[256];
    if (!tablo[1])
        for (uint32_t i = 0; i < 256; i++) {
            uint32_t c = i;
            for (int j = 0; j < 8; j++) c = c >> 1 ^ (c & 1 ? 0xEDB88320u : 0);
            tablo[i] = c;
        }
    uint32_t c = ~0u;
    for (const uint8_t *p = veri; boy--; p++) c = tablo[(c ^ *p) & 255] ^ c >> 8;
    return ~c;
}

static void uyum(const char *yol, int32_t sınır) {
    aç(yol);
    yürüt(sınır);
    printf("%s %llu %08x %08x %u %u\n", durum == DURDU ? "durdu" : "doldu", (unsigned long long)sayaç,
           crc32(&M, sizeof M), crc32(R, sizeof R), pc * 4, f);
}

/* PBM'de en soldaki nokta baytın en yüksek bitidir. */
static void pbm_yaz(const char *yol) {
    FILE *d = fopen(yol, "wb");
    if (!d) { perror(yol); exit(1); }
    fprintf(d, "P4\n360 512\n");
    for (int y = 0; y < 512; y++)
        for (int x = 0; x < 360; x += 8) {
            int b = 0;
            for (int i = 0; i < 8; i++) b |= nokta(resim, x + i, y) << (7 - i);
            fputc(b, d);
        }
    fclose(d);
}

static struct termios eski_uç;
static void uçbirimi_bırak(void) {
    printf("\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l");
    fflush(stdout);
    tcsetattr(0, TCSADRAIN, &eski_uç);
}

static void canlı_çalıştır(const char *yol, int pencerede) {
    snprintf(dolap, sizeof dolap, "%s.dolap", yol);
    FILE *d = fopen(dolap, "rb");
    if (d) {
        saklanan = malloc(BELLEK);
        saklanan_boy = fread(saklanan, 1, BELLEK, d);
        fclose(d);
    }
    canlı = 1;
    if (!pencerede || !pencere_aç()) {
        pencerede = 0;
        tcgetattr(0, &eski_uç);
        struct termios ham = eski_uç;
        cfmakeraw(&ham);
        ham.c_cc[VMIN] = ham.c_cc[VTIME] = 0;            /* okumak beklemesin */
        tcsetattr(0, TCSADRAIN, &ham);
        atexit(uçbirimi_bırak);
        printf("\x1b[?1049h\x1b[?25l\x1b[?1002;1006h");
        fflush(stdout);
    }
    while (!kapat && yürüt(1000000) != DURDU) {
        if (durum == EKRAN) {
            if (pencerede) pencerede_göster(); else uçbirimde_göster();
            yanıtla(saat(0));
        } else if (pencerede) pencereye_bak(0); else tuşlara_bak();
    }
}

int main(int n, char **d) {
    if (n > 3 && !strcmp(d[1], "--uyum")) {
        for (int i = 2; i + 1 < n; i += 2) uyum(d[i], atoi(d[i + 1]));
    } else if (n == 6 && !strcmp(d[2], "--kare") && !strcmp(d[4], "--cikti")) {
        aç(d[1]);
        son_kare = atoi(d[3]);
        while (yürüt(1 << 30) != DURDU) {}
        pbm_yaz(d[5]);
    } else if (n == 2 || (n == 3 && !strcmp(d[2], "--pencere"))) {
        aç(d[1]);
        canlı_çalıştır(d[1], n == 3);
    } else {
        fprintf(stderr, "kullanım: %s görüntü.img [--pencere | --kare N --cikti ekran.pbm]\n", d[0]);
        return 1;
    }
    return 0;
}
