/* Mürekkep makinesinin çekirdeği. Tarifi belgeler/makine.md dosyasındadır.
 *
 * Standart kitaplığa dayanmaz; aynı dosya hem masaüstü programına (makine.c) hem de
 * tarayıcıdaki okuyucuya (wasm.c) katılır. Aygıtları "aygıt" işi karşılar. */
#include <stdint.h>

#define BELLEK (1 << 23)
#define SÖZCÜK_MASKESİ ((BELLEK >> 2) - 1)
#define BAYT_MASKESİ (BELLEK - 1)

enum { BÜTÇE, EKRAN, DURDU, TARA };          /* yürüt() neden durdu */

static union { uint8_t bayt[BELLEK]; int32_t sözcük[BELLEK / 4]; } M;
static int32_t R[65536];               /* yazmaçlar */
static struct { uint32_t pc, f; } Y[4100];   /* dönüş yığını */
static uint32_t pc, f;                       /* pc sözcük olarak sayılır */
static int derinlik, durum, kesme;
static int32_t *yanıt_yeri;                  /* bekleyen aygıtın yanıtı buraya yazılacak */
static uint64_t sayaç;

/* Bekletecek bir aygıtsa "durum"u değiştirip 0 döndürür; yanıtı sonra yanıtla() verir. */
static int32_t aygıt(int no, int32_t s0, int32_t s1, int32_t s2);

static void kesmeye_git(int neden) {
    uint32_t adres = (uint32_t)M.sözcük[1];
    if (!adres) { durum = DURDU; return; }
    derinlik = 0; f = 0; R[0] = neden; pc = adres & 65535; durum = BÜTÇE;
}

static void yanıtla(int32_t değer) {
    if (durum == EKRAN || durum == TARA) { *yanıt_yeri = değer; durum = BÜTÇE; }
}

static int32_t böl(int32_t x, int32_t y) { return y == 0 ? 0 : y == -1 ? (int32_t)(0u - (uint32_t)x) : x / y; }
static int32_t kalan(int32_t x, int32_t y) { return y == 0 || y == -1 ? 0 : x % y; }

/* En çok n komut yürütür. */
static int yürüt(int32_t n) {
    if (kesme) { int neden = kesme; kesme = 0; if (durum != DURDU) kesmeye_git(neden); }
    if (durum != BÜTÇE) return durum;
    uint32_t p = pc;
    int32_t *r = R + f;
    int32_t baş = n;
    for (; n > 0; n--) {
        uint32_t k = (uint32_t)M.sözcük[p];
        p = (p + 1) & SÖZCÜK_MASKESİ;
        int32_t *a = r + (k >> 8 & 255);
        int32_t x = r[k >> 16 & 255];
        int32_t y = k & 128 ? (int32_t)k >> 24 : r[k >> 24];
        switch (k & 31) {
        case 0: {
            int32_t *b = r + (k >> 16 & 255);
            pc = p; f = (uint32_t)(r - R); yanıt_yeri = a;
            int32_t v = aygıt((int)(k >> 24), b[0], b[1], b[2]);
            if (durum != BÜTÇE) { sayaç += (uint64_t)(baş - n + 1); return durum; }
            *a = v;
            break;
        }
        case 1: *a = (int32_t)k >> 16; break;
        case 2: *a = M.sözcük[p]; p = (p + 1) & SÖZCÜK_MASKESİ; break;
        case 3: *a = (int32_t)((uint32_t)x + (uint32_t)y); break;
        case 4: *a = (int32_t)((uint32_t)x - (uint32_t)y); break;
        case 5: *a = (int32_t)((uint32_t)x * (uint32_t)y); break;
        case 6: *a = böl(x, y); break;
        case 7: *a = kalan(x, y); break;
        case 8: *a = (int32_t)((int64_t)x * y >> 16); break;
        case 9: *a = x & y; break;
        case 10: *a = x | y; break;
        case 11: *a = x ^ y; break;
        case 12: *a = (int32_t)((uint32_t)x << (y & 31)); break;
        case 13: *a = x >> (y & 31); break;
        case 14: *a = (int32_t)((uint32_t)x >> (y & 31)); break;
        case 15: *a = x == y; break;
        case 16: *a = x < y; break;
        case 17: *a = x <= y; break;
        case 18: *a = M.bayt[((uint32_t)x + (uint32_t)y) & BAYT_MASKESİ]; break;
        case 19: M.bayt[((uint32_t)x + (uint32_t)y) & BAYT_MASKESİ] = (uint8_t)*a; break;
        case 20: *a = M.sözcük[((uint32_t)x + ((uint32_t)y << 2)) >> 2 & SÖZCÜK_MASKESİ]; break;
        case 21: M.sözcük[((uint32_t)x + ((uint32_t)y << 2)) >> 2 & SÖZCÜK_MASKESİ] = *a; break;
        case 22: *a = M.sözcük[k >> 16]; break;
        case 23: M.sözcük[k >> 16] = *a; break;
        case 24: p = (p + (uint32_t)((int32_t)k >> 16)) & SÖZCÜK_MASKESİ; break;
        case 25: if (!*a) p = (p + (uint32_t)((int32_t)k >> 16)) & SÖZCÜK_MASKESİ; break;
        case 26: if (*a) p = (p + (uint32_t)((int32_t)k >> 16)) & SÖZCÜK_MASKESİ; break;
        case 27: case 28:
            Y[derinlik].pc = p; Y[derinlik].f = (uint32_t)(r - R); derinlik++;
            p = (k & 31) == 27 ? k >> 16 : (uint32_t)x & 65535;
            r = a;
            if (derinlik > 4096 || r - R > 65024) {
                pc = p; f = (uint32_t)(r - R);
                kesmeye_git(2);
                if (durum != BÜTÇE) { sayaç += (uint64_t)(baş - n + 1); return durum; }
                p = pc; r = R + f;
            }
            break;
        case 29:
            r[0] = y;
            if (!derinlik) { pc = p; f = (uint32_t)(r - R); durum = DURDU; sayaç += (uint64_t)(baş - n + 1); return durum; }
            derinlik--; p = Y[derinlik].pc; r = R + Y[derinlik].f;
            break;
        case 30: case 31: {
            uint32_t hedef = (uint32_t)*a & BAYT_MASKESİ, kaynak = (uint32_t)x & BAYT_MASKESİ;
            int32_t boy = r[k >> 24];
            if (boy > (int32_t)(BELLEK - hedef)) boy = (int32_t)(BELLEK - hedef);
            if ((k & 31) == 31) { if (boy > 0) __builtin_memset(M.bayt + hedef, x & 255, (size_t)boy); break; }
            if (boy > (int32_t)(BELLEK - kaynak)) boy = (int32_t)(BELLEK - kaynak);
            if (boy > 0) __builtin_memmove(M.bayt + hedef, M.bayt + kaynak, (size_t)boy);
            break;
        }
        }
    }
    pc = p; f = (uint32_t)(r - R); sayaç += (uint64_t)baş;
    return BÜTÇE;
}
