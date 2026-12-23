/* Çekirdeğin tarayıcı için derlenen yüzü. Aygıtları JavaScript karşılar.
 *
 *   clang --target=wasm32 -O3 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--strip-all -o makine.wasm wasm.c */
#include <stddef.h>
#include "cekirdek.h"

#define DIŞA(ad) __attribute__((export_name(ad)))
__attribute__((import_module("a"), import_name("a"))) int32_t dış_aygıt(int no, int32_t s0, int32_t s1, int32_t s2);

static int32_t aygıt(int no, int32_t s0, int32_t s1, int32_t s2) {
    if (no == 0) { durum = DURDU; return 0; }
    if (no == 1) durum = EKRAN;
    if (no == 6) durum = TARA;
    return dış_aygıt(no, s0, s1, s2);
}

DIŞA("bellek") uint8_t *w_bellek(void) { return M.bayt; }
DIŞA("ac") void w_aç(void) {
    __builtin_memset(R, 0, sizeof R);
    pc = f = 0; derinlik = durum = kesme = 0; sayaç = 0;
}
DIŞA("yurut") int w_yürüt(int32_t n) { return yürüt(n); }
DIŞA("yanitla") void w_yanıtla(int32_t değer) { yanıtla(değer); }
DIŞA("kes") void w_kes(int neden) { kesme = neden; }
DIŞA("sayac") double w_sayaç(void) { return (double)sayaç; }
DIŞA("pckoy") void w_pckoy(uint32_t yer) { pc = yer; }
