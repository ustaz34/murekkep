// WebAssembly'ye derlenmiş makine (makine/c/cekirdek.h). js/makine.js'teki Makine ile aynı yüzü
// taşır; sayfanın geri kalanı hangisiyle çalıştığını bilmez.
import { Makine, BELLEK_BOYU, EKRAN_BOYU, BÜTÇE, TARA } from '../js/makine.js';

const BAYT = BELLEK_BOYU - 1;

export class WasmMakine {
  static async kur(kod, aygıtlar) {
    const m = new WasmMakine();
    m.aygıtlar = aygıtlar;
    const { instance } = await WebAssembly.instantiate(kod, { a: { a: (no, s0, s1, s2) => m.#aygıt(no, s0, s1, s2) | 0 } });
    const w = m.dış = instance.exports;
    m.bayt = new Uint8Array(w.memory.buffer, w.bellek(), BELLEK_BOYU);
    m.sözcük = new Int32Array(w.memory.buffer, w.bellek(), BELLEK_BOYU >> 2);
    m.durum = BÜTÇE;
    return m;
  }

  aç(veri) {
    this.bayt.fill(0);
    this.bayt.set(veri);
    this.dış.ac();
    this.durum = BÜTÇE;
  }

  kes(neden = 1) { this.dış.kes(neden); }
  yanıtla(değer) { this.dış.yanitla(değer); this.durum = BÜTÇE; }
  get sayaç() { return this.dış.sayac(); }

  yürüt(n) {
    this.durum = this.dış.yurut(n);
    if (this.durum === TARA && !this.aygıtlar.tara) this.yanıtla(0);
    return this.durum;
  }

  #aygıt(no, s0, s1, s2) {
    const A = this.aygıtlar;
    switch (no) {
      case 1: A.ekran?.(s0 & BAYT); return 0;
      case 2: return A.saat?.(s0);
      case 3: return A.olay?.();
      case 4: return A.ses?.((s0 & BAYT) >> 2, s1);
      case 5: A.damla?.(s0, s1, s2); return 0;
      case 6: A.tara?.(s0 & BAYT, s1); return 0;
      case 7: return A.sakla?.(s0 & BAYT, s1);
      case 8: return A.getir?.(s0 & BAYT, s1);
      case 9: return A.klavye ? A.klavye(s0) : EKRAN_BOYU;
      case 10: A.günlük?.(s0 & 255);
    }
    return 0;
  }
}

// WebAssembly yoksa ya da bu kodu derleyemiyorsa JavaScript makinesine geçer.
export async function makineKur(kod, aygıtlar) {
  try {
    return await WasmMakine.kur(kod, aygıtlar);
  } catch {
    return new Makine(aygıtlar);
  }
}
