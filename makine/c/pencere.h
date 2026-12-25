/* Pencere: X11'le kitaplık olmadan, doğrudan soket üstünden konuşur.
 *
 * Mürekkep'in ekranı (satırı 48 bayt, düşük bit solda) X'in bir bitlik resminin tıpkısıdır; X
 * sunucusuna olduğu gibi gönderilir. İletiler dört baytlık sözcüklerle, küçük uçlu yazılır. */
#include <poll.h>
#include <sys/socket.h>
#include <sys/un.h>
#ifndef MSG_NOSIGNAL
#define MSG_NOSIGNAL 0                       /* macOS'ta yok */
#endif

static int soket = -1, ölçek;
static uint32_t pencere, kalem;              /* pencerenin ve çizim ayarlarının numaraları */
static uint32_t *simgeler;                   /* tuş numarasından harfe: her tuşa birkaç simge */
static int ilk_tuş, tuş_başına;

static void gönder(const void *veri, size_t boy) {
    for (const uint8_t *p = veri; boy && !kapat;) {
        ssize_t n = send(soket, p, boy, MSG_NOSIGNAL);
        if (n <= 0) kapat = 1; else { p += n; boy -= (size_t)n; }
    }
}

static int al(void *veri, size_t boy) {
    for (uint8_t *p = veri; boy;) {
        ssize_t n = recv(soket, p, boy, 0);
        if (n <= 0) { kapat = 1; return 0; }
        p += n;
        boy -= (size_t)n;
    }
    return 1;
}

/* X'in istediği kimlik, ~/.Xauthority dosyasındadır. Kayıt: tür, makine, ekran, ad, veri. */
static int kimlik(const char *ekran, uint8_t *ad, uint8_t *veri, int *ad_boy) {
    char yol[4096];
    if (getenv("XAUTHORITY")) snprintf(yol, sizeof yol, "%s", getenv("XAUTHORITY"));
    else snprintf(yol, sizeof yol, "%s/.Xauthority", getenv("HOME") ? getenv("HOME") : "");
    FILE *d = fopen(yol, "rb");
    if (!d) return 0;
    uint8_t alan[4][256];
    int boy[4], bulundu = 0;
    while (!bulundu && fgetc(d) != EOF && fgetc(d) != EOF) {
        for (int i = 0; i < 4; i++) {
            int yüksek = fgetc(d), düşük = fgetc(d);
            boy[i] = (yüksek << 8 | düşük) & 255;
            if (fread(alan[i], 1, (size_t)boy[i], d) != (size_t)boy[i]) { fclose(d); return 0; }
        }
        bulundu = boy[1] == 0 || (boy[1] == (int)strlen(ekran) && !memcmp(alan[1], ekran, (size_t)boy[1]));
    }
    fclose(d);
    if (!bulundu) return 0;
    memcpy(ad, alan[2], (size_t)(*ad_boy = boy[2]));
    memcpy(veri, alan[3], (size_t)boy[3]);
    return boy[3];
}

/* Pencereyi açar; X yoksa 0 döndürür. */
static int pencere_aç(void) {
    const char *d = getenv("DISPLAY");
    if (!d || !(d = strchr(d, ':'))) return 0;
    char ekran[8];
    snprintf(ekran, sizeof ekran, "%d", atoi(d + 1));
    struct sockaddr_un adres = {.sun_family = AF_UNIX};
    snprintf(adres.sun_path, sizeof adres.sun_path, "/tmp/.X11-unix/X%s", ekran);
    soket = socket(AF_UNIX, SOCK_STREAM, 0);
    if (soket < 0 || connect(soket, (struct sockaddr *)&adres, sizeof adres)) return 0;

    /* tanışma */
    uint8_t ad[256], veri[256], selam[528] = {'l', 0, 11};
    int ad_boy = 0, veri_boy = kimlik(ekran, ad, veri, &ad_boy), yer = 12 + ((ad_boy + 3) & -4);
    if (!veri_boy) ad_boy = 0, yer = 12;
    selam[6] = (uint8_t)ad_boy;
    selam[8] = (uint8_t)veri_boy;
    memcpy(selam + 12, ad, (size_t)ad_boy);
    memcpy(selam + yer, veri, (size_t)veri_boy);
    gönder(selam, (size_t)(yer + ((veri_boy + 3) & -4)));
    struct { uint8_t oldu, boş; uint16_t sürüm[2], boy; } baş;
    if (!al(&baş, sizeof baş)) return 0;
    uint32_t *y = malloc(baş.boy * 4u + 4);
    if (!al(y, baş.boy * 4u) || baş.oldu != 1) return 0;
    const uint8_t *b = (uint8_t *)y;
    uint32_t taban = y[1];
    const uint32_t *kök = y + 8 + (((b[16] | b[17] << 8) + 3) >> 2) + b[21] * 2;
    int yükseklik = (int)(kök[5] >> 16), derin = ((const uint8_t *)kök)[38] >= 24;
    uint32_t kâğıt_rengi = derin ? 0xF4F0E6 : kök[2], mürekkep_rengi = derin ? 0x1E1C1A : kök[3];
    ilk_tuş = b[26];
    int tuş_sayısı = b[27] - ilk_tuş + 1;

    /* pencere, adı, çizim ayarları; sonra görünsün */
    ölçek = (yükseklik - 40) / 512 < 1 ? 1 : (yükseklik - 40) / 512;
    pencere = taban + 1;
    kalem = taban + 2;
    uint32_t en_boy = (uint32_t)(360 * ölçek | 512 * ölçek << 16);
    enum { TUŞLAR = 3, FARE = 4 | 8 | 0x2000, GÖRÜNÜŞ = 0x8000 };
    uint32_t iste[] = {
        1 | 10 << 16, pencere, kök[0], 0, en_boy, 1 << 16, 0, 0x802, kâğıt_rengi, TUŞLAR | FARE | GÖRÜNÜŞ,
        18 | 8 << 16, pencere, 39, 31, 8, 8, 0, 0,                        /* WM_NAME */
        18 | 24 << 16, pencere, 40, 41, 32, 18, 0x30, 0, 0, 0, 0,         /* boyu değişmesin */
        (uint32_t)(360 * ölçek), (uint32_t)(512 * ölçek), (uint32_t)(360 * ölçek), (uint32_t)(512 * ölçek),
        0, 0, 0, 0, 0, 0, 0, 0, 0,
        55 | 6 << 16, kalem, pencere, 0xc, mürekkep_rengi, kâğıt_rengi,
        8 | 2 << 16, pencere,
        101 | 2 << 16, (uint32_t)(ilk_tuş | tuş_sayısı << 8)};
    memcpy(&iste[16], "M\xfcrekkep", 8);
    gönder(iste, sizeof iste);
    free(y);

    /* tuşların simgeleri: yanıttan önce gelen olaylar atlanır */
    uint32_t olay[8];
    do if (!al(olay, 32)) return 0; while ((olay[0] & 255) != 1);
    tuş_başına = olay[0] >> 8 & 255;
    simgeler = malloc(olay[1] * 4);
    return al(simgeler, olay[1] * 4);
}

/* X'in tuş simgesini Mürekkep'in harfine çevirir; karşılığı yoksa 0. */
static int simgeden_harfe(uint32_t s) {
    static const uint32_t ÖZEL[] = {
        0xff51, 1, 0xff53, 2, 0xff52, 3, 0xff54, 4, 0xffc2, 5, 0xff08, 8, 0xff09, 9, 0xff0d, 10, 0xff8d, 10,
        0xff1b, 27, 0xffff, 127, 0x2ab, 0xd0, 0x2a9, 0xdd, 0x1aa, 0xde, 0x2bb, 0xf0, 0x2b9, 0xfd, 0x1ba, 0xfe};
    for (size_t i = 0; i < sizeof ÖZEL / sizeof *ÖZEL; i += 2) if (ÖZEL[i] == s) return (int)ÖZEL[i + 1];
    return s >= 32 && s < 256 ? (int)s : 0;
}

static void pencere_olayı(const uint32_t *o) {
    static uint8_t basılan[256];             /* tuş kalkarken basıldığındaki harfle kalksın */
    int tür = o[0] & 127, no = o[0] >> 8 & 255, durumu = o[7] & 0xffff;
    int x = (int16_t)o[6] / ölçek, y = (int16_t)(o[6] >> 16) / ölçek;
    if (tür == 2) {                          /* tuşa basıldı */
        const uint32_t *s = simgeler + (no - ilk_tuş) * tuş_başına;
        int i = (durumu & 1) | (durumu >> 13 & 1) << 1, h = simgeden_harfe(s[0]);
        if (durumu & 2 && h > 64) i ^= 1;    /* büyük harf kilidi */
        if (durumu & 128 && tuş_başına > 4) i |= 4;
        if (durumu & 4 && h >= 'a' && h <= 'z') {
            if (h == 'q') kapat = 1;
            else if (h == 'd') kesme = 1;
            else olay_koy(7, h);
        } else if ((h = simgeden_harfe(s[i] ? s[i] : s[0]))) olay_koy(1, basılan[no] = (uint8_t)h);
    } else if (tür == 3 && basılan[no]) { olay_koy(2, basılan[no]); basılan[no] = 0; }
    else if (tür >= 4 && tür <= 6 && (tür == 6 || no == 1)) {
        x = x < 0 ? 0 : x > 359 ? 359 : x;
        y = y < 0 ? 0 : y > 511 ? 511 : y;
        olay_koy(tür == 4 ? 3 : tür == 5 ? 5 : 4, x << 12 | y);
    }
}

/* Gelen olayları toplar; "sona" anına kadar bekler. */
static int hepsi = 1;                        /* bütün resim yeniden gönderilsin */
static void pencereye_bak(double sona) {
    static uint32_t o[2][8];                 /* bekleyen olay ve ardından gelen */
    static int bekleyen;
    while (!kapat) {
        double kalan = sona - saniye();
        struct pollfd p = {soket, POLLIN, 0};
        if (poll(&p, 1, kalan > 0 ? (int)(kalan * 1000) : 0) <= 0) {
            if (bekleyen) { pencere_olayı(o[0]); bekleyen = 0; }
            if (kalan < 0.001) return;
            continue;
        }
        if (!al(o[bekleyen], 32)) return;
        /* Basılı tutulan tuş X'te kalkıp aynı anda yeniden basılmış görünür; o kalkışlar sayılmaz. */
        int aynı_tuş = o[1][1] == o[0][1] && (o[1][0] >> 8 & 255) == (o[0][0] >> 8 & 255);
        if (bekleyen && !(aynı_tuş && (o[1][0] & 127) == 2)) pencere_olayı(o[0]);
        if (bekleyen) memcpy(o[0], o[1], 32);
        bekleyen = (o[0][0] & 127) == 3;
        if ((o[0][0] & 127) == 12) hepsi = 1;
        else if (!bekleyen) pencere_olayı(o[0]);
    }
}

/* Resmin değişen bantlarını gönderir, bir sonraki kareye kadar olayları toplar. */
static void pencerede_göster(void) {
    static uint8_t eski[sizeof resim];
    static double sıradaki;
    enum { BANT = 32 };
    int satır = (360 * ölçek + 31) / 32 * 4;         /* X, satırları dört bayta tamamlar */
    for (int b = 0; b < 512; b += BANT) {
        const uint8_t *r = resim + b * 48;
        if (!hepsi && !memcmp(eski + b * 48, r, BANT * 48)) continue;
        memcpy(eski + b * 48, r, BANT * 48);
        size_t boy = (size_t)(24 + satır * BANT * ölçek);
        uint8_t *ileti = calloc(1, boy), *p = ileti + 24;
        uint32_t baş[] = {(uint32_t)(72 | boy / 4 << 16), pencere, kalem,
                          (uint32_t)(360 * ölçek | BANT * ölçek << 16), (uint32_t)(b * ölçek) << 16, 1 << 8};
        memcpy(ileti, baş, sizeof baş);
        for (int y = 0; y < BANT; y++, p += satır) {
            for (int x = 0; x < 360 * ölçek; x++) p[x >> 3] |= (uint8_t)(nokta(r, x / ölçek, y) << (x & 7));
            for (int i = 1; i < ölçek; i++, p += satır) memcpy(p + satır, p, (size_t)satır);
        }
        gönder(ileti, boy);
        free(ileti);
    }
    hepsi = 0;
    pencereye_bak(sıradaki);
    sıradaki = saniye() + 1.0 / 60;
}
