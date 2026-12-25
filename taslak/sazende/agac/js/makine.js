// Mürekkep makinesi. Tarifi belgeler/makine.md dosyasındadır; bu dosya o tarifin
// JavaScript ile yazılmış, tarayıcıda da Node'da da çalışan karşılığıdır.

export const BELLEK_BOYU = 1 << 23;
export const EKRAN_ENİ = 360;
export const EKRAN_BOYU = 512;
export const SATIR_BAYTI = 48;

export const KOMUTLAR = [
  'AYGIT', 'AL', 'UZUN', 'TOPLA', 'ÇIKAR', 'ÇARP', 'BÖL', 'KALAN',
  'KESİR', 'VE', 'VEYA', 'AYRI', 'SOLA', 'SAĞA', 'İNDİR', 'EŞİT',
  'KÜÇÜK', 'ENÇOK', 'OKU', 'YAZ', 'OKU4', 'YAZ4', 'GENELDEN', 'GENELE',
  'GİT', 'SIFIRSA', 'DOLUYSA', 'ÇAĞIR', 'ÇAĞIRT', 'DÖN', 'KOPYALA', 'DOLDUR',
];

// yürüt() neden durdu?
export const BÜTÇE = 0;   // verilen komut sayısı tükendi, devam edilebilir
export const EKRAN = 1;   // EKRAN aygıtı bir sonraki kareyi bekliyor
export const DURDU = 2;   // makine durdu
export const TARA = 3;    // TARA aygıtı bir ek yaprak bekliyor

const YAZMAÇ_SINIRI = 65024;
const YIĞIN_SINIRI = 4096;
const SÖZCÜK = (BELLEK_BOYU >> 2) - 1;
const BAYT = BELLEK_BOYU - 1;

export class Makine {
  // aygıtlar: { ekran, saat, olay, ses, damla, sakla, getir, klavye, günlük }; hepsi seçimlik.
  constructor(aygıtlar = {}) {
    this.aygıtlar = aygıtlar;
    this.tampon = new ArrayBuffer(BELLEK_BOYU);
    this.bayt = new Uint8Array(this.tampon);
    this.sözcük = new Int32Array(this.tampon);
    this.yazmaç = new Int32Array(65536);
    this.yığın = new Int32Array(2 * YIĞIN_SINIRI + 4);
    this.aç(new Uint8Array(0));
  }

  // Makineyi sıfırlar ve veriyi 0 adresine koyar.
  aç(veri) {
    this.bayt.fill(0);
    this.yazmaç.fill(0);
    this.bayt.set(veri);
    this.pc = 0;          // sözcük olarak
    this.f = 0;
    this.derinlik = 0;
    this.durum = BÜTÇE;
    this.kesmeNedeni = 0;
    this.yanıtYeri = 0;   // bekleyen aygıtın yanıtı hangi yazmaca konacak
    this.sayaç = 0;       // yürütülen komut sayısı (ölçüm için)
  }

  // Kullanıcı DUR tuşuna bastı.
  kes(neden = 1) {
    this.kesmeNedeni = neden;
  }

  // EKRAN ya da TARA için bekleyen makineye yanıt verir.
  yanıtla(değer) {
    if (this.durum === EKRAN || this.durum === TARA) {
      this.yazmaç[this.yanıtYeri] = değer;
      this.durum = BÜTÇE;
    }
  }

  // En çok n komut yürütür; neden durduğunu döndürür.
  yürüt(n) {
    if (this.kesmeNedeni) {
      const neden = this.kesmeNedeni;
      this.kesmeNedeni = 0;
      if (this.durum !== DURDU) this.#kesmeyeGit(neden);
    }
    if (this.durum !== BÜTÇE) return this.durum;

    const M = this.bayt, W = this.sözcük, R = this.yazmaç, Y = this.yığın;
    let pc = this.pc, f = this.f, d = this.derinlik;
    const baş = n;

    for (; n > 0; n--) {
      const k = W[pc];
      pc = pc + 1 & SÖZCÜK;
      const a = f + (k >>> 8 & 255);
      const b = f + (k >>> 16 & 255);
      const x = R[b];
      const y = k & 128 ? k >> 24 : R[f + (k >>> 24)];
      switch (k & 31) {
        case 0: { // AYGIT
          this.pc = pc; this.f = f; this.derinlik = d;
          const yanıt = this.#aygıt(k >>> 24, R[b], R[b + 1], R[b + 2], a);
          if (this.durum !== BÜTÇE) {
            this.sayaç += baş - n + 1;
            return this.durum;
          }
          R[a] = yanıt;
          break;
        }
        case 1: R[a] = k >> 16; break;
        case 2: R[a] = W[pc]; pc = pc + 1 & SÖZCÜK; break;
        case 3: R[a] = x + y; break;
        case 4: R[a] = x - y; break;
        case 5: R[a] = Math.imul(x, y); break;
        case 6: R[a] = x / y; break;       // Int32Array'e yazmak keser, sonsuzu ve NaN'ı 0 yapar
        case 7: R[a] = x % y; break;
        case 8: R[a] = Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536); break;
        case 9: R[a] = x & y; break;
        case 10: R[a] = x | y; break;
        case 11: R[a] = x ^ y; break;
        case 12: R[a] = x << y; break;
        case 13: R[a] = x >> y; break;
        case 14: R[a] = x >>> y; break;
        case 15: R[a] = x === y ? 1 : 0; break;
        case 16: R[a] = x < y ? 1 : 0; break;
        case 17: R[a] = x <= y ? 1 : 0; break;
        case 18: R[a] = M[x + y & BAYT]; break;
        case 19: M[x + y & BAYT] = R[a]; break;
        case 20: R[a] = W[x + (y << 2) >> 2 & SÖZCÜK]; break;
        case 21: W[x + (y << 2) >> 2 & SÖZCÜK] = R[a]; break;
        case 22: R[a] = W[k >>> 16]; break;
        case 23: W[k >>> 16] = R[a]; break;
        case 24: pc = pc + (k >> 16) & SÖZCÜK; break;
        case 25: if (R[a] === 0) pc = pc + (k >> 16) & SÖZCÜK; break;
        case 26: if (R[a] !== 0) pc = pc + (k >> 16) & SÖZCÜK; break;
        case 27:
        case 28: {
          Y[2 * d] = pc; Y[2 * d + 1] = f; d++;
          pc = (k & 31) === 27 ? k >>> 16 : x & 65535;
          f = a;
          if (d > YIĞIN_SINIRI || f > YAZMAÇ_SINIRI) {
            this.pc = pc; this.f = f;
            this.#kesmeyeGit(2);
            if (this.durum !== BÜTÇE) {
              this.sayaç += baş - n + 1;
              return this.durum;
            }
            pc = this.pc; f = this.f; d = 0;
          }
          break;
        }
        case 29: {
          R[f] = y;
          if (d === 0) {
            this.pc = pc; this.f = f; this.durum = DURDU;
            this.sayaç += baş - n + 1;
            return DURDU;
          }
          d--; pc = Y[2 * d]; f = Y[2 * d + 1];
          break;
        }
        case 30: {
          const hedef = R[a] & BAYT, kaynak = x & BAYT;
          const boy = Math.min(R[f + (k >>> 24)], BELLEK_BOYU - hedef, BELLEK_BOYU - kaynak);
          if (boy > 0) M.copyWithin(hedef, kaynak, kaynak + boy);
          break;
        }
        case 31: {
          const hedef = R[a] & BAYT;
          const boy = Math.min(R[f + (k >>> 24)], BELLEK_BOYU - hedef);
          if (boy > 0) M.fill(x & 255, hedef, hedef + boy);
          break;
        }
      }
    }
    this.pc = pc; this.f = f; this.derinlik = d;
    this.sayaç += baş;
    return BÜTÇE;
  }

  #kesmeyeGit(neden) {
    const adres = this.sözcük[1];
    if (adres === 0) { this.durum = DURDU; return; }
    this.derinlik = 0;
    this.f = 0;
    this.yazmaç[0] = neden;
    this.pc = adres & 65535;
    this.durum = BÜTÇE;
  }

  #aygıt(no, s0, s1, s2, yer) {
    const A = this.aygıtlar;
    switch (no) {
      case 0: this.durum = DURDU; return 0;
      case 1: this.durum = EKRAN; this.yanıtYeri = yer; A.ekran?.(s0 & BAYT); return 0;
      case 2: return A.saat ? A.saat(s0) | 0 : 0;
      case 3: return A.olay ? A.olay() | 0 : 0;
      case 4: return A.ses ? A.ses((s0 & BAYT) >> 2, s1) | 0 : 0;
      case 5: A.damla?.(s0, s1, s2); return 0;
      case 6:
        if (!A.tara) return 0;
        this.durum = TARA; this.yanıtYeri = yer; A.tara(s0 & BAYT, s1);
        return 0;
      case 7: return A.sakla ? A.sakla(s0 & BAYT, s1) | 0 : 0;
      case 8: return A.getir ? A.getir(s0 & BAYT, s1) | 0 : 0;
      case 9: return A.klavye ? A.klavye(s0) | 0 : EKRAN_BOYU;
      case 10: A.günlük?.(s0 & 255); return 0;
    }
    return 0;
  }
}
