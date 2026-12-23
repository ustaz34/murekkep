// Kalem'in ilk (stage-0) derleyicisi. Tarifi belgeler/kalem.md dosyasındadır.
//
// Bu dosya yalnızca tavuk-yumurta sorununu çözmek için vardır: sistemin asıl derleyicisi
// kaynak/derleyici.kalem'dir ve bununla aynı algoritmayı kullanır; ikisi bayt bayt aynı kodu
// üretmek zorundadır (testler/sabitnokta.test.mjs). Bu yüzden burada da genel değişkenler,
// tek geçiş ve elle yazılmış zincirler vardır.

import { KOMUTLAR } from './makine.js';
import { bayta, metne } from './harfler.js';

const K = Object.fromEntries(KOMUTLAR.map((ad, i) => [ad, i]));

// Sözcük türleri. 33..126 arası tek harfli işaretlerin kendi kodudur.
const T = {
  SON: 0, SAYI: 1, AD: 2, METİN: 3, SATIR: 4, GİRİNTİ: 5, ÇIKINTI: 6,
  İŞ: 10, DÖN: 11, EĞER: 12, YOKSA: 13, DÖNGÜ: 14, ÇIK: 15, GEÇ: 16, SABİT: 17, YAZ: 18, ADIM: 19,
  VE: 20, VEYA: 21, DEĞİL: 22,
  EŞİTTİR: 128, DEĞİLDİR: 129, ENÇOK: 130, ENAZ: 131, SOLA: 132, SAĞA: 133, İNDİR: 134,
  ARALIK: 135, KESİRÇARP: 136, KESİRBÖL: 137,
  ATAMA: 256, // işlemli atama: ATAMA + işlem
};
const c = (h) => h.charCodeAt(0);

// Simge türleri
export const S = { YOK: 0, ANAHTAR: 1, SABİT: 2, GENEL: 3, İŞ: 4, BEKLEYEN: 5, YERLİ: 6 };

const ANAHTARLAR = {
  'iş': T.İŞ, 'dön': T.DÖN, 'eğer': T.EĞER, 'yoksa': T.YOKSA, 'döngü': T.DÖNGÜ, 'çık': T.ÇIK,
  'geç': T.GEÇ, 'sabit': T.SABİT, 'yaz': T.YAZ, 'adım': T.ADIM, 've': T.VE, 'veya': T.VEYA,
  'değil': T.DEĞİL,
};
const YERLİLER = { 'aygıt': K.AYGIT, 'kopyala': K.KOPYALA, 'doldur': K.DOLDUR };

// İşlem -> [öncelik, komut, yer değişir mi]
const İŞLEMLER = new Map([
  [T.VEYA, [1]], [T.VE, [2]],
  [T.EŞİTTİR, [4, K.EŞİT, 1]], [T.DEĞİLDİR, [4, K.EŞİT, 1]],
  [c('<'), [4, K.KÜÇÜK, 0]], [c('>'), [4, K.KÜÇÜK, 0]],
  [T.ENÇOK, [4, K.ENÇOK, 0]], [T.ENAZ, [4, K.ENÇOK, 0]],
  [c('|'), [5, K.VEYA, 1]], [c('^'), [6, K.AYRI, 1]], [c('&'), [7, K.VE, 1]],
  [T.SOLA, [8, K.SOLA, 0]], [T.SAĞA, [8, K.SAĞA, 0]], [T.İNDİR, [8, K.İNDİR, 0]],
  [c('+'), [9, K.TOPLA, 1]], [c('-'), [9, K.ÇIKAR, 0]],
  [c('*'), [10, K.ÇARP, 1]], [c('/'), [10, K.BÖL, 0]], [c('%'), [10, K.KALAN, 0]],
  [T.KESİRÇARP, [10, K.KESİR, 1]], [T.KESİRBÖL, [10, -1, 0]],
]);

export function kesirÇarp(x, y) {
  return (Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536)) | 0;
}

// Derlenen programın hangi adreslere yerleşeceği. Adreslerin anlamı belgeler/defter.md'dedir.
export const YERLEŞİM = { kod: 0x4000, veri: 0x40000, genel: 16 };

export class Derleyici {
  constructor(yerleşim = {}) {
    const y = { ...YERLEŞİM, ...yerleşim };
    this.bellek = new Uint8Array(1 << 20);          // üretilen kod ve veri kendi adreslerine yazılır
    this.sözcük = new Int32Array(this.bellek.buffer);
    this.Kod = y.kod >> 2;                          // sözcük olarak
    this.Veri = y.veri;
    this.Genel = y.genel;
    this.başlangıç = { kod: this.Kod, veri: this.Veri, genel: this.Genel };
    this.simgeler = new Map();
    this.katman = 0;
    this.işler = [];                                // [ad, ilk sözcük, son sözcük] (ölçüm araçları için)
    this.satırlar = [];                             // [sözcük, dosya, satır]
    for (const [ad, değer] of Object.entries(ANAHTARLAR)) this.simge(ad).tür = S.ANAHTAR, this.simge(ad).değer = değer;
    for (const [ad, değer] of Object.entries(YERLİLER)) this.simge(ad).tür = S.YERLİ, this.simge(ad).değer = değer;
  }

  simge(ad) {
    let s = this.simgeler.get(ad);
    if (!s) {
      s = { ad, tür: S.YOK, değer: 0, değerSayısı: -1, satır: 0, dosya: '', katman: this.katman, atandı: 0, önceki: null };
      this.simgeler.set(ad, s);
    }
    return s;
  }

  // Kaynağı (metin ya da bayt dizisi) derler. Başarılıysa giriş adresini (sözcük) döndürür;
  // hata varsa this.Hata = { ileti, satır, dosya, yer } olur ve -1 döner.
  derle(kaynak) {
    const b = typeof kaynak === 'string' ? bayta(kaynak) : kaynak;
    this.K = new Uint8Array(b.length + 4);
    this.K.set(b);
    this.Yer = 0; this.Satır = 1; this.Dosya = '';
    this.Tür = 0; this.Değer = 0; this.Ad = null; this.MetinBaş = 0; this.MetinSon = 0;
    this.SatırBaşı = 1; this.Çıkıntı = 0; this.Ayraç = 0; this.SözcükYeri = 0; this.SözcükSatırı = 1;
    this.Girinti = [0];
    this.Hata = null;
    this.Yereller = []; this.YerelTaban = 0; this.N = 0; this.Y = 0; this.EnÇokY = 0;
    this.Kt = 0; this.Kd = 0; this.Kters = 0;
    this.Son = -1; this.Etiket = -1; this.SonDön = -1;
    this.Çık = -1; this.Geç = -1;
    this.Satıriçi = 0; this.AtamaOlur = 0; this.Etki = 0; this.İçeride = 0;
    this.dizi = [];
    this.bekleyenler = [];

    const giriş = this.Kod;
    this.etiket();
    this.sonraki();
    while (this.Tür !== T.SON) this.satır();
    this.sayıKomut(K.DÖN, 0, 0, 0);
    if (!this.Hata) this.eksikleriBildir();
    return this.Hata ? -1 : giriş;
  }

  eksikleriBildir() {
    for (const s of this.bekleyenler) {
      if (s.tür === S.BEKLEYEN) return this.hataYaz(`"${s.ad}" burada bilinmiyor`, s.satır, s.dosya);
      if (s.tür === S.GENEL && !s.atandı) return this.hataYaz(`"${s.ad}" hiç değer almamış`, s.satır, s.dosya);
    }
  }

  hataYaz(ileti, satır, dosya) {
    if (this.Hata) return;
    this.Hata = { ileti, satır, dosya, yer: this.SözcükYeri };
  }

  hata(ileti) {
    this.hataYaz(ileti, this.SözcükSatırı, this.Dosya);
    this.Yer = this.K.length - 1;      // bundan sonra yalnızca SON okunur
    this.Tür = T.SON; this.SatırBaşı = 0; this.Çıkıntı = 0;
  }

  // ------------------------------------------------------------------ sözcükleme

  harfMi(h) { return (h >= 65 && h <= 90) || (h >= 97 && h <= 122) || h === 95 || (h >= 192 && h !== 215 && h !== 247); }
  rakamMı(h) { return h >= 48 && h <= 57; }
  büyükMü(s) {
    const h = bayta(s.ad)[0];
    return (h >= 65 && h <= 90) || (h >= 192 && h <= 222);
  }

  yorumuAtla() {
    const M = this.K;
    if (M[this.Yer + 1] === 58) { // "#: ad" yeni bir dosyanın başladığını söyler
      let p = this.Yer + 2; while (M[p] === 32) p++;
      let q = p; while (M[q] !== 10 && M[q] !== 0) q++;
      this.Dosya = metne(M.subarray(p, q)); this.Satır = 0;
    }
    while (M[this.Yer] !== 10 && M[this.Yer] !== 0) this.Yer++;
  }

  sonraki() {
    const M = this.K;
    if (this.Hata) { this.Tür = T.SON; return; }
    if (this.Çıkıntı > 0) { this.Çıkıntı--; this.Tür = T.ÇIKINTI; return; }
    if (this.SatırBaşı) {
      let g;
      for (;;) {
        g = 0;
        while (M[this.Yer] === 32) { this.Yer++; g++; }
        if (M[this.Yer] === 35) this.yorumuAtla();
        if (M[this.Yer] !== 10) break;
        this.Yer++; this.Satır++;
      }
      if (M[this.Yer] === 0) g = 0;
      this.SatırBaşı = 0;
      this.SözcükYeri = this.Yer; this.SözcükSatırı = this.Satır;
      let üst = this.Girinti[this.Girinti.length - 1];
      if (g > üst) { this.Girinti.push(g); this.Tür = T.GİRİNTİ; return; }
      if (g < üst) {
        while (g < üst) { this.Girinti.pop(); this.Çıkıntı++; üst = this.Girinti[this.Girinti.length - 1]; }
        if (g !== üst) { this.hata('girinti hiçbir üst satırla aynı hizada değil'); return; }
        this.Çıkıntı--; this.Tür = T.ÇIKINTI; return;
      }
    }
    for (;;) {
      if (M[this.Yer] === 32) this.Yer++;
      else if (M[this.Yer] === 35) this.yorumuAtla();
      else if (M[this.Yer] === 10 && this.Ayraç > 0) { this.Yer++; this.Satır++; }
      else break;
    }
    this.SözcükYeri = this.Yer; this.SözcükSatırı = this.Satır;
    const h = M[this.Yer];
    if (h === 0) {
      if (this.Tür === T.SATIR || this.Tür === T.ÇIKINTI || this.Tür === T.SON) this.Tür = T.SON;
      else { this.Tür = T.SATIR; this.SatırBaşı = 1; this.Ayraç = 0; }
      return;
    }
    if (h === 10) { this.Yer++; this.Satır++; this.SatırBaşı = 1; this.Tür = T.SATIR; return; }
    if (this.rakamMı(h)) { this.sayıOku(); return; }
    if (this.harfMi(h)) {
      const baş = this.Yer;
      while (this.harfMi(M[this.Yer]) || this.rakamMı(M[this.Yer])) this.Yer++;
      this.Ad = this.simge(metne(M.subarray(baş, this.Yer)));
      this.Tür = this.Ad.tür === S.ANAHTAR ? this.Ad.değer : T.AD;
      return;
    }
    this.Yer++;
    if (h === 34) { // "metin"
      this.MetinBaş = this.Yer;
      while (M[this.Yer] !== 34) {
        if (M[this.Yer] === 92) this.Yer++;
        if (M[this.Yer] === 10 || M[this.Yer] === 0) { this.hata('metnin kapanan tırnağı yok'); return; }
        this.Yer++;
      }
      this.MetinSon = this.Yer++;
      this.Tür = T.METİN;
      return;
    }
    if (h === 39) { // 'h'
      if (M[this.Yer] === 92) { this.Yer++; this.Değer = this.kaçış(M[this.Yer]); } else this.Değer = M[this.Yer];
      if (M[this.Yer] === 10 || M[this.Yer + 1] !== 39) { this.hata('tek tırnak içinde bir harf olmalı'); return; }
      this.Yer += 2;
      this.Tür = T.SAYI;
      return;
    }
    if (h === 40 || h === 91 || h === 123) this.Ayraç++;
    if ((h === 41 || h === 93 || h === 125) && this.Ayraç > 0) this.Ayraç--;
    this.Tür = h;
    const h2 = M[this.Yer];
    if (h2 === 61) { // ikinci harf '='
      if (h === c('=')) { this.Yer++; this.Tür = T.EŞİTTİR; return; }
      if (h === c('!')) { this.Yer++; this.Tür = T.DEĞİLDİR; return; }
      if (h === c('<')) { this.Yer++; this.Tür = T.ENÇOK; return; }
      if (h === c('>')) { this.Yer++; this.Tür = T.ENAZ; return; }
    } else if (h2 === h) {
      if (h === c('<')) { this.Yer++; this.Tür = T.SOLA; }
      if (h === c('>')) {
        this.Yer++; this.Tür = T.SAĞA;
        if (M[this.Yer] === h) { this.Yer++; this.Tür = T.İNDİR; }
      }
      if (h === c('.')) { this.Yer++; this.Tür = T.ARALIK; return; }
    } else if (h2 === 46) {
      if (h === c('*')) { this.Yer++; this.Tür = T.KESİRÇARP; }
      if (h === c('/')) { this.Yer++; this.Tür = T.KESİRBÖL; }
    }
    if (M[this.Yer] === 61 && M[this.Yer + 1] !== 61 && İŞLEMLER.has(this.Tür)) {
      this.Yer++; this.Tür += T.ATAMA;
    }
  }

  // \n satır sonu, \s sekme; \A … \_ (ve 28 için \|) 1–31 arası simgeler; gerisi harfin kendisi
  kaçış(h) {
    if (h === c('n')) return 10;
    if (h === c('s')) return 9;
    if (h === c('|')) return 28;
    return h >= 64 && h < 96 && h !== 92 ? h - 64 : h;
  }

  sayıOku() {
    const M = this.K;
    let v = 0;
    if (M[this.Yer] === 48 && M[this.Yer + 1] === c('x')) {
      this.Yer += 2;
      for (;;) {
        let h = M[this.Yer];
        if (this.rakamMı(h)) h -= 48;
        else if ((h | 32) >= 97 && (h | 32) <= 102) h = (h | 32) - 87;
        else break;
        v = (v << 4) + h | 0; this.Yer++;
      }
    } else {
      while (this.rakamMı(M[this.Yer])) { v = Math.imul(v, 10) + M[this.Yer] - 48 | 0; this.Yer++; }
      if (M[this.Yer] === 46 && this.rakamMı(M[this.Yer + 1])) { // 16.16 kesirli sayı
        this.Yer++;
        let k = 0, p = 1;
        while (this.rakamMı(M[this.Yer])) {
          if (p < 10000) { k = k * 10 + M[this.Yer] - 48; p *= 10; }
          this.Yer++;
        }
        v = (v << 16) + ((k * 65536 + (p >> 1)) / p | 0) | 0;
      }
    }
    if (this.harfMi(M[this.Yer])) { this.hata('sayıya bitişik harf'); return; }
    this.Değer = v; this.Tür = T.SAYI;
  }

  bekle(tür, ne) {
    if (this.Tür !== tür) this.hata(`burada ${ne} bekleniyordu`);
    this.sonraki();
  }

  // ------------------------------------------------------------------ kod üretme

  koy(w) { this.sözcük[this.Kod++] = w; if (this.Kod > 0xffff) this.hata('program çok büyük'); }

  komut(k, a, b, d) {
    this.satırlar.push([this.Kod, this.Dosya, this.SözcükSatırı]);
    this.Son = this.Kod;
    this.koy(k | a << 8 | b << 16 | d << 24);
  }

  sayıKomut(k, a, b, sayı) { this.komut(k | 128, a, b, sayı & 255); }

  nKomut(k, a, n) { this.komut(k, a, n & 255, n >> 8 & 255); }

  // Bir atlama koyar; hedefi sonra belli olacaktır. Yerini döndürür.
  atla(k, a, zincir = 0) { this.nKomut(k, a, zincir); this.Son = -1; return this.Kod - 1; }

  atlaGeri(k, a, hedef) { this.nKomut(k, a, hedef - this.Kod - 1); this.Son = -1; }

  etiket() { this.Etiket = this.Kod; this.Son = -1; return this.Kod; }

  // Aynı yere atlayacak komutlar 16 bitlik alanlarında birbirine bağlıdır.
  zincirle(z, hedef) {
    while (z > 0) {
      const w = this.sözcük[z];
      this.sözcük[z] = w & 0xffff | (hedef - z - 1) << 16;
      z = w >>> 16;
    }
  }

  buraya(z) { this.zincirle(z, this.etiket()); }

  geçici() {
    if (this.Y > 250) { this.hata('bu iş çok fazla değişken kullanıyor'); this.Y = this.N; }
    return this.Y++;
  }

  // Eldeki değeri r yazmacına koyar.
  yükle(r) {
    if (this.Kt === 0) {
      if (this.Kd >= -32768 && this.Kd <= 32767) this.nKomut(K.AL, r, this.Kd);
      else { this.nKomut(K.UZUN, r, 0); this.koy(this.Kd); }
    } else if (this.Kters) this.sayıKomut(K.EŞİT, r, this.Kd, 0);
    else if (this.Kd !== r) {
      if (this.Son >= 0 && this.Kd >= this.N && (this.sözcük[this.Son] >>> 8 & 255) === this.Kd) {
        this.sözcük[this.Son] = this.sözcük[this.Son] & ~0xff00 | r << 8;
      } else this.sayıKomut(K.TOPLA, r, this.Kd, 0);
    }
    this.Kt = 1; this.Kd = r; this.Kters = 0;
  }

  // Eldeki değerin bir yazmaçta durmasını sağlar, yazmacı döndürür.
  yazmaca() {
    if (this.Kt === 1 && !this.Kters) return this.Kd;
    this.yükle(this.Kt === 1 && this.Kd >= this.N ? this.Kd : this.geçici());
    return this.Kd;
  }

  küçükMü(d) { return d >= -128 && d <= 127; }

  hesapla(iş, x, y) {
    switch (iş) {
      case T.EŞİTTİR: return +(x === y);
      case T.DEĞİLDİR: return +(x !== y);
      case c('<'): return +(x < y);
      case c('>'): return +(x > y);
      case T.ENÇOK: return +(x <= y);
      case T.ENAZ: return +(x >= y);
      case c('|'): return x | y;
      case c('^'): return x ^ y;
      case c('&'): return x & y;
      case T.SOLA: return x << y;
      case T.SAĞA: return x >> y;
      case T.İNDİR: return x >>> y | 0;
      case c('+'): return x + y | 0;
      case c('-'): return x - y | 0;
      case c('*'): return Math.imul(x, y);
      case c('/'): return x / y | 0;
      case c('%'): return x % y | 0;
      case T.KESİRÇARP: return kesirÇarp(x, y);
    }
  }

  // Sol işlenen (lt, ld) ile eldeki değeri birleştirir; sonuç "taban" yazmacına gelir.
  birleştir(iş, lt, ld, taban) {
    if (this.Kters) this.yazmaca();
    let xt = lt, xd = ld, yt = this.Kt, yd = this.Kd, ters = 0;
    if (iş === T.KESİRBÖL) {
      const b = this.Y;
      this.Kt = xt; this.Kd = xd; this.Y = b + 1; this.yükle(b);
      this.Kt = yt; this.Kd = yd; this.Y = b + 2; this.yükle(b + 1);
      this.çağır(this.simge('kesir_böl'), 2, b);
      this.Y = taban + 1; this.yükle(taban);
      return;
    }
    if (xt === 0 && yt === 0) { this.Kd = this.hesapla(iş, xd, yd); this.Y = taban; return; }
    let [, komut, değişir] = İŞLEMLER.get(iş);
    if (iş === T.DEĞİLDİR) ters = 1;
    if (iş === c('>') || iş === T.ENAZ || (değişir && xt === 0)) { [xt, xd, yt, yd] = [yt, yd, xt, xd]; }
    if (xt === 0 && (komut === K.KÜÇÜK || komut === K.ENÇOK)) { // sayı < y  <=>  değil (y <= sayı)
      [xt, xd, yt, yd] = [yt, yd, xt, xd];
      komut = K.KÜÇÜK + K.ENÇOK - komut; ters = 1;
    }
    if (xt === 0) { this.Kt = 0; this.Kd = xd; this.Kters = 0; xd = this.yazmaca(); }
    let sayı = 0;
    if (yt === 0) {
      if (this.küçükMü(yd)) sayı = 1;
      else { this.Kt = 0; this.Kd = yd; this.Kters = 0; yd = this.yazmaca(); }
    }
    this.Y = taban;
    const h = this.geçici();
    if (sayı) this.sayıKomut(komut, h, xd, yd); else this.komut(komut, h, xd, yd);
    this.Kt = 1; this.Kd = h; this.Kters = ters;
  }

  // ------------------------------------------------------------------ ifadeler

  ifade(p) {
    const taban = this.Y;
    this.tekli();
    for (;;) {
      const iş = this.Tür;
      const ö = İŞLEMLER.has(iş) ? İŞLEMLER.get(iş)[0] : 0;
      if (ö === 0 || ö < p) return;
      if (iş === T.VE || iş === T.VEYA) {
        this.yükle(taban); this.Y = taban + 1;
        const j = this.atla(iş === T.VE ? K.SIFIRSA : K.DOLUYSA, taban);
        this.sonraki(); this.ifade(ö + 1);
        this.yükle(taban); this.Y = taban + 1;
        this.buraya(j);
        continue;
      }
      if (this.Kters) this.yazmaca();
      const lt = this.Kt, ld = this.Kd;
      this.sonraki(); this.ifade(ö + 1);
      this.birleştir(iş, lt, ld, taban);
    }
  }

  tekli() {
    const iş = this.Tür, taban = this.Y;
    if (iş === T.DEĞİL) {
      this.sonraki(); this.ifade(4);
      if (this.Kt === 0) this.Kd = this.Kd ? 0 : 1; else this.Kters ^= 1;
    } else if (iş === c('-') || iş === c('~')) {
      this.sonraki(); this.tekli();
      const lt = this.Kt, ld = this.Kd;
      if (this.Kters) this.yazmaca();
      if (this.Kt === 0) this.Kd = iş === c('-') ? -this.Kd | 0 : ~this.Kd;
      else {
        const x = this.Kd; this.Y = taban;
        const h = this.geçici();
        this.sayıKomut(iş === c('-') ? K.ÇARP : K.AYRI, h, x, -1);
        this.Kd = h;
      }
    } else this.birincil();
  }

  sayı(d) { this.Kt = 0; this.Kd = d; this.Kters = 0; }
  yazmaç(r) { this.Kt = 1; this.Kd = r; this.Kters = 0; }

  birincil() {
    const taban = this.Y, olur = this.AtamaOlur;
    this.AtamaOlur = 0;
    if (this.Tür === T.SAYI) { this.sayı(this.Değer); this.sonraki(); }
    else if (this.Tür === T.METİN) { this.sayı(this.metinKoy(this.MetinBaş, this.MetinSon)); this.sonraki(); }
    else if (this.Tür === c('(')) { this.sonraki(); this.ifade(1); this.bekle(c(')'), '")"'); }
    else if (this.Tür === c('[')) this.diziKoy();
    else if (this.Tür === T.AD) { const s = this.Ad; this.sonraki(); this.adİfadesi(s); }
    else { this.hata('burada bir değer bekleniyordu'); this.sayı(0); }
    this.sonekler(taban, olur);
  }

  sonekler(taban, olur) {
    for (;;) {
      if (this.Tür === c('[') || this.Tür === c('{')) {
        const dört = this.Tür === c('[');
        const b = this.yazmaca();
        if (this.Y <= b) this.Y = b + 1;
        if (this.Y < taban) this.Y = taban;
        this.sonraki(); this.ifade(1);
        if (this.Kters) this.yazmaca();
        let sayı = 0, i = this.Kd;
        if (this.Kt === 0 && this.küçükMü(i)) sayı = 1; else i = this.yazmaca();
        this.bekle(dört ? c(']') : c('}'), dört ? '"]"' : '"}"');
        const oku = (r) => sayı ? this.sayıKomut(dört ? K.OKU4 : K.OKU, r, b, i) : this.komut(dört ? K.OKU4 : K.OKU, r, b, i);
        if (olur && (this.Tür === c('=') || this.Tür > T.ATAMA)) {
          const iş = this.Tür - T.ATAMA;
          this.sonraki();
          if (iş < 0) this.ifade(1);
          else { const g = this.geçici(); oku(g); this.ifade(1); this.birleştir(iş, 1, g, g); }
          const r = this.yazmaca();
          if (sayı) this.sayıKomut(dört ? K.YAZ4 : K.YAZ, r, b, i); else this.komut(dört ? K.YAZ4 : K.YAZ, r, b, i);
          this.Son = -1; this.Etki = 1;
          return;
        }
        this.Y = taban;
        const h = this.geçici();
        oku(h);
        this.yazmaç(h);
        this.Etki = 0;
      } else if (this.Tür === c('(')) {
        const r = this.yazmaca();
        if (this.Y <= r) this.Y = r + 1;
        if (this.Y < taban) this.Y = taban;
        const baz = this.Y;
        this.değerler(baz);
        this.komut(K.ÇAĞIRT, baz, r, 0); this.Son = -1;
        this.yazmaç(baz);
        this.Y = taban + 1; this.yükle(taban);
        this.Etki = 1;
      } else return;
    }
  }

  // "(" okunmuş durumda; değerleri baz, baz+1, … yazmaçlarına koyar, sayısını döndürür.
  değerler(baz) {
    let n = 0;
    this.sonraki();
    while (this.Tür !== c(')') && this.Tür !== T.SON) {
      this.Y = baz + n; this.ifade(1); this.Y = baz + n; this.yükle(this.geçici()); n++;
      if (this.Tür !== c(')')) this.bekle(c(','), '"," ya da ")"');
    }
    this.bekle(c(')'), '")"');
    return n;
  }

  çağır(s, n, baz) {
    if (s.tür === S.YOK) this.bekleyenYap(s);
    if (s.tür !== S.İŞ && s.tür !== S.BEKLEYEN) { this.hata(`"${s.ad}" bir iş değil`); return; }
    if (s.değerSayısı < 0) s.değerSayısı = n;
    if (s.değerSayısı !== n) this.hata(`"${s.ad}" ${s.değerSayısı} değer ister, ${n} verilmiş`);
    this.işAdresi(K.ÇAĞIR, baz, s); this.Son = -1;
    this.yazmaç(baz); this.Y = baz + 1; this.Etki = 1;
  }

  bekleyenYap(s) {
    s.tür = S.BEKLEYEN; s.değer = 0; s.satır = this.SözcükSatırı; s.dosya = this.Dosya;
    this.bekleyenler.push(s);
  }

  // Adresi henüz bilinmeyen işlere yapılan göndermeler 16 bitlik alanlarında zincirlenir.
  işAdresi(komut, a, s) {
    if (s.tür === S.BEKLEYEN) { const y = this.Kod; this.nKomut(komut, a, s.değer); s.değer = y; }
    else this.nKomut(komut, a, s.değer);
  }

  yerelBul(s) {
    for (let i = this.Yereller.length - 1; i >= this.YerelTaban; i--) if (this.Yereller[i] === s) return i - this.YerelTaban;
    return -1;
  }

  yerelEkle(s) { this.Yereller.push(s); this.N++; this.Y = this.N; if (this.N > 200) this.hata('bu iş çok fazla değişken kullanıyor'); }

  yerelAt(n) { this.Yereller.length = this.YerelTaban + n; this.N = n; this.Y = n; }

  genelYap(s) {
    if (s.tür === S.YOK) {
      s.tür = S.GENEL; s.değer = this.Genel++; s.satır = this.SözcükSatırı; s.dosya = this.Dosya;
      this.bekleyenler.push(s);
    }
    if (s.tür !== S.GENEL) this.hata(`"${s.ad}" değiştirilemez`);
  }

  adİfadesi(s) {
    const y = this.yerelBul(s);
    this.Etki = 0;
    if (y >= 0) { this.yazmaç(y); return; }
    if (s.tür === S.SABİT) { this.sayı(s.değer); return; }
    if (s.tür === S.YERLİ) { this.yerliÇağrı(s); return; }
    if (s.tür === S.YOK && this.büyükMü(s)) this.genelYap(s);
    if (s.tür === S.İŞ && this.Tür !== c('(')) { this.sayı(s.değer); return; }
    const h = this.geçici();
    if (s.tür === S.GENEL) { this.nKomut(K.GENELDEN, h, s.değer); this.yazmaç(h); return; }
    if (this.Tür === c('(')) {
      const n = this.değerler(h);
      this.çağır(s, n, h);
      return;
    }
    if (s.tür === S.YOK) this.bekleyenYap(s);
    this.işAdresi(K.AL, h, s); this.Son = -1;
    this.yazmaç(h);
  }

  yerliÇağrı(s) {
    const baz = this.Y;
    let no = 0;
    if (this.Tür !== c('(')) this.hata('burada "(" bekleniyordu');
    if (s.değer === K.AYGIT) {
      this.sonraki(); this.ifade(1);
      if (this.Kt !== 0) this.hata('aygıt numarası bir sabit olmalı');
      no = this.Kd; this.Y = baz;
      if (this.Tür === c(')')) this.sonraki(); else this.değerler(baz);
    } else if (this.değerler(baz) !== 3) this.hata(`"${s.ad}" 3 değer ister`);
    if (s.değer === K.AYGIT) this.komut(K.AYGIT, baz, baz, no); else this.komut(s.değer, baz, baz + 1, baz + 2);
    this.Son = -1; this.Y = baz + 1; this.yazmaç(baz); this.Etki = 1;
  }

  // ------------------------------------------------------------------ veri

  baytKoy(b) { this.bellek[this.Veri++] = b; }

  metinKoy(p, son) {
    const adres = this.Veri;
    while (p < son) {
      let h = this.K[p++];
      if (h === 92) h = this.kaçış(this.K[p++]);
      this.baytKoy(h);
    }
    this.baytKoy(0);
    return adres;
  }

  diziKoy() {
    const baş = this.dizi.length;
    this.sonraki();
    while (this.Tür !== c(']') && this.Tür !== T.SON) {
      const y = this.Y;
      this.ifade(1);
      if (this.Kt !== 0) this.hata('dizinin içindekiler sabit olmalı');
      this.Y = y;
      this.dizi.push(this.Kd);
      if (this.Tür !== c(']')) this.bekle(c(','), '"," ya da "]"');
    }
    this.bekle(c(']'), '"]"');
    while (this.Veri & 3) this.baytKoy(0);
    this.sayı(this.Veri);
    for (let i = baş; i < this.dizi.length; i++) { this.sözcük[this.Veri >> 2] = this.dizi[i]; this.Veri += 4; }
    this.dizi.length = baş;
  }

  // ------------------------------------------------------------------ deyimler

  // Bir satırı (ve varsa altındaki bloğu) derler.
  satır() {
    let bitti = this.deyim();
    while (this.Tür === c(';')) { this.sonraki(); if (this.Tür !== T.SATIR) bitti = this.deyim(); }
    if (!bitti) this.bekle(T.SATIR, 'satır sonu');
  }

  // Yanıt 1 ise deyim, satır sonunu da almıştır.
  deyim() {
    const tür = this.Tür;
    this.Y = this.N; this.Etki = 1;
    switch (tür) {
      case T.EĞER: this.sonraki(); return this.eğer();
      case T.DÖNGÜ: this.sonraki(); return this.döngü();
      case T.İŞ: return this.işTanımı();
      case T.SABİT: this.sabitTanımı(); return 0;
      case T.YAZ: this.sonraki(); this.yazDeyimi(); return 0;
      case T.DÖN: {
        this.sonraki();
        if (this.Tür === T.SATIR || this.Tür === c(';') || this.Tür === T.YOKSA) this.sayı(0); else this.ifade(1);
        if (this.Kt === 0 && this.küçükMü(this.Kd)) this.sayıKomut(K.DÖN, 0, 0, this.Kd);
        else this.komut(K.DÖN, 0, 0, this.yazmaca());
        this.Son = -1; this.SonDön = this.Kod;
        return 0;
      }
      case T.ÇIK: case T.GEÇ: {
        this.sonraki();
        if (this.Çık < 0) { this.hata('"çık" ve "geç" yalnızca döngü içinde olur'); return 0; }
        if (tür === T.ÇIK) this.Çık = this.atla(K.GİT, 0, this.Çık); else this.Geç = this.atla(K.GİT, 0, this.Geç);
        return 0;
      }
      case T.AD: {
        const s = this.Ad;
        this.sonraki();
        if (this.Tür === c('=') || this.Tür > T.ATAMA) { this.atama(s); return 0; }
        this.adİfadesi(s); this.sonekler(this.N, 1);
        break;
      }
      case c('('): this.AtamaOlur = 1; this.birincil(); break;
      default: this.hata('bu satır anlaşılmadı');
    }
    if (!this.Etki) this.hata('bu satır hiçbir şey yapmıyor');
    return 0;
  }

  atama(s) {
    const iş = this.Tür - T.ATAMA;
    this.sonraki();
    if (this.büyükMü(s)) {
      this.genelYap(s); s.atandı = 1;
      if (iş < 0) this.ifade(1);
      else {
        const h = this.geçici();
        this.nKomut(K.GENELDEN, h, s.değer);
        this.ifade(1); this.birleştir(iş, 1, h, h);
      }
      this.nKomut(K.GENELE, this.yazmaca(), s.değer); this.Son = -1;
      return;
    }
    const y = this.yerelBul(s);
    if (iş < 0) {
      this.ifade(1);
      if (y >= 0) this.yükle(y); else { this.yükle(this.N); this.yerelEkle(s); }
      this.Son = -1;
      return;
    }
    if (y < 0) { this.hata(`"${s.ad}" henüz değer almamış`); return; }
    this.ifade(1); this.birleştir(iş, 1, y, this.N); this.yükle(y); this.Son = -1;
  }

  // İki noktadan sonra aynı satırda ya da bir alt girintide duran deyimler.
  blok() {
    const n = this.N;
    if (this.Tür === c(':')) {
      this.sonraki(); this.Satıriçi++;
      this.deyim();
      while (this.Tür === c(';')) { this.sonraki(); this.deyim(); }
      this.Satıriçi--; this.yerelAt(n);
      return 0;
    }
    this.bekle(T.SATIR, '":" ya da satır sonu');
    this.bekle(T.GİRİNTİ, 'daha içeriden başlayan bir satır');
    while (this.Tür !== T.ÇIKINTI && this.Tür !== T.SON) this.satır();
    this.sonraki();
    this.yerelAt(n);
    return 1;
  }

  satırıBitir(bitti) {
    if (!bitti && !this.Satıriçi && this.Tür === T.SATIR) { this.sonraki(); return 1; }
    return bitti;
  }

  // Eldeki koşul tutmazsa atlayan komutu koyar.
  tutmazsa() {
    if (this.Kt === 0) return this.Kd ? 0 : this.atla(K.GİT, 0);
    return this.atla(this.Kters ? K.DOLUYSA : K.SIFIRSA, this.Kd);
  }

  eğer() {
    this.ifade(1);
    const j = this.tutmazsa();
    let bitti = this.satırıBitir(this.blok());
    if (this.Tür === T.YOKSA) {
      const son = this.atla(K.GİT, 0);
      this.buraya(j);
      this.sonraki();
      if (this.Tür === T.EĞER) { this.sonraki(); this.Y = this.N; bitti = this.eğer(); }
      else bitti = this.satırıBitir(this.blok());
      this.buraya(son);
    } else this.buraya(j);
    return bitti;
  }

  sayaçlıMı() {
    let p = this.Yer;
    while (this.K[p] === 32) p++;
    return this.K[p] === 61 && this.K[p + 1] !== 61;
  }

  döngü() {
    const eskiÇık = this.Çık, eskiGeç = this.Geç, n = this.N;
    let bitti;
    this.Çık = 0; this.Geç = 0;
    if (this.Tür === T.SATIR || this.Tür === c(':')) {
      const baş = this.etiket();
      bitti = this.blok();
      this.zincirle(this.Geç, baş);
      this.atlaGeri(K.GİT, 0, baş);
    } else if (this.Tür === T.AD && this.sayaçlıMı()) {
      const s = this.Ad;
      this.sonraki(); this.sonraki(); this.ifade(1);
      const i = this.N;
      this.yükle(i); this.yerelEkle(s);
      this.bekle(T.ARALIK, '".."');
      this.ifade(1);
      if (this.Kters) this.yazmaca();
      let sayı = 1, son = this.Kd, adım = 1;
      if (this.Kt !== 0 || !this.küçükMü(son)) { sayı = 0; son = this.N; this.yükle(son); this.yerelEkle(null); }
      if (this.Tür === T.ADIM) {
        this.sonraki(); this.ifade(1);
        if (this.Kt !== 0 || this.Kd === 0) this.hata('adım, sıfırdan başka bir sabit olmalı');
        adım = this.Kd;
      }
      const ilk = this.atla(K.GİT, 0), gövde = this.etiket();
      bitti = this.blok();
      this.buraya(this.Geç);
      this.sayı(adım); this.birleştir(c('+'), 1, i, this.N); this.yükle(i);
      this.buraya(ilk);
      const t = this.N;
      if (adım > 0) {
        if (sayı) this.sayıKomut(K.KÜÇÜK, t, i, son); else this.komut(K.KÜÇÜK, t, i, son);
        this.atlaGeri(K.DOLUYSA, t, gövde);
      } else {
        if (sayı) this.sayıKomut(K.ENÇOK, t, i, son); else this.komut(K.ENÇOK, t, i, son);
        this.atlaGeri(K.SIFIRSA, t, gövde);
      }
    } else {
      // Koşul bir kez başta, bir kez de sonda derlenir; döngü her turda tek atlama yapar.
      const a = this.yeriSakla();
      this.ifade(1);
      this.Çık = this.tutmazsa();
      const gövde = this.etiket();
      bitti = this.blok();
      this.buraya(this.Geç);
      const b = this.yeriSakla();
      this.yereDön(a); this.Y = this.N; this.ifade(1);
      if (this.Kt === 0) { if (this.Kd) this.atlaGeri(K.GİT, 0, gövde); }
      else this.atlaGeri(this.Kters ? K.SIFIRSA : K.DOLUYSA, this.Kd, gövde);
      this.yereDön(b);
    }
    this.buraya(this.Çık);
    this.Çık = eskiÇık; this.Geç = eskiGeç;
    this.yerelAt(n);
    return bitti;
  }

  yeriSakla() {
    return [this.Yer, this.Satır, this.Tür, this.Değer, this.Ad, this.MetinBaş, this.MetinSon,
      this.SatırBaşı, this.Çıkıntı, this.Ayraç, this.SözcükYeri, this.SözcükSatırı];
  }

  yereDön(y) {
    if (this.Hata) return;
    [this.Yer, this.Satır, this.Tür, this.Değer, this.Ad, this.MetinBaş, this.MetinSon,
      this.SatırBaşı, this.Çıkıntı, this.Ayraç, this.SözcükYeri, this.SözcükSatırı] = y;
  }

  işTanımı() {
    this.sonraki();
    let s = this.Ad;
    if (this.Tür !== T.AD) { this.hata('burada işin adı bekleniyordu'); return 0; }
    if (this.büyükMü(s)) this.hata('işlerin adı küçük harfle başlar');
    if (this.İçeride) this.hata('bir işin içinde başka bir iş tanımlanamaz');
    if (s.tür !== S.YOK && s.tür !== S.BEKLEYEN) {
      if (s.katman === this.katman || s.tür !== S.İŞ) this.hata(`"${s.ad}" zaten var`);
      s = { ...s, tür: S.YOK, değer: 0, değerSayısı: -1, katman: this.katman, önceki: s }; // üst katmandaki iş gölgelenir
      this.simgeler.set(s.ad, s);
    }
    this.sonraki();
    this.bekle(c('('), '"("');
    const eski = [this.YerelTaban, this.N, this.Çık, this.Geç, this.Satıriçi];
    const üstünden = this.atla(K.GİT, 0);
    this.YerelTaban = this.Yereller.length; this.N = 0; this.Y = 0; this.Çık = -1; this.Geç = -1; this.Satıriçi = 0; this.İçeride = 1;
    while (this.Tür === T.AD) {
      if (this.büyükMü(this.Ad)) this.hata('değer adları küçük harfle başlar');
      this.yerelEkle(this.Ad); this.sonraki();
      if (this.Tür !== c(')')) this.bekle(c(','), '"," ya da ")"');
    }
    this.bekle(c(')'), '")"');
    if (s.değerSayısı >= 0 && s.değerSayısı !== this.N) this.hata(`"${s.ad}" ${this.N} değer istiyor, daha önce ${s.değerSayısı} değerle çağrılmış`);
    const adres = this.etiket();
    for (let z = s.tür === S.BEKLEYEN ? s.değer : 0; z > 0;) {
      const w = this.sözcük[z];
      this.sözcük[z] = w & 0xffff | adres << 16;
      z = w >>> 16;
    }
    s.tür = S.İŞ; s.değer = adres; s.değerSayısı = this.N;
    const bitti = this.satırıBitir(this.blok());
    if (this.SonDön !== this.Kod || this.Etiket === this.Kod) this.sayıKomut(K.DÖN, 0, 0, 0);
    this.işler.push([s.ad, adres, this.Kod - 1]);
    this.Yereller.length = this.YerelTaban;
    [this.YerelTaban, this.N, this.Çık, this.Geç, this.Satıriçi] = eski;
    this.Y = this.N; this.İçeride = 0;
    this.buraya(üstünden);
    return bitti;
  }

  sabitTanımı() {
    do {
      this.sonraki();
      const s = this.Ad;
      if (this.Tür !== T.AD || !this.büyükMü(s)) { this.hata('sabitlerin adı büyük harfle başlar'); return; }
      if (s.tür !== S.YOK) this.hata(`"${s.ad}" zaten var`);
      this.sonraki(); this.bekle(c('='), '"="');
      this.Y = this.N; this.ifade(1);
      if (this.Kt !== 0) this.hata('sabitin değeri derlenirken belli olmalı');
      s.tür = S.SABİT; s.değer = this.Kd;
    } while (this.Tür === c(','));
  }

  // yaz "metin {ifade} metin {ifade:biçim}", ifade, …   Sonda virgül varsa satır atlanmaz.
  yazDeyimi() {
    for (;;) {
      this.Y = this.N;
      if (this.Tür === T.METİN) this.yazŞablonu();
      else { this.ifade(1); this.yazıcıÇağır('sayı'); }
      if (this.Tür !== c(',')) break;
      this.sonraki();
      if (this.Tür === T.SATIR || this.Tür === c(';')) return;
    }
    this.Y = this.N; this.çağır(this.simge('satır'), 0, this.Y);
  }

  yazıcıÇağır(ad) { this.yükle(this.N); this.çağır(this.simge(`yaz_${ad}`), 1, this.N); }

  yazŞablonu() {
    let p = this.MetinBaş;
    const son = this.MetinSon;
    while (p < son) {
      let q = p;
      while (q < son && this.K[q] !== c('{')) q += this.K[q] === 92 ? 2 : 1;
      if (q > p) { this.Y = this.N; this.sayı(this.metinKoy(p, q)); this.yazıcıÇağır('metin'); }
      if (q >= son) break;
      this.Yer = q + 1; this.Ayraç = 1; this.Y = this.N;
      this.sonraki(); this.ifade(1);
      let ad = 'sayı';
      if (this.Tür === c(':')) { this.sonraki(); ad = this.Ad?.ad ?? ''; this.sonraki(); }
      this.yazıcıÇağır(ad);
      if (this.Tür !== c('}')) { this.hata('metnin içinde "}" bekleniyordu'); return; }
      p = this.Yer;
    }
    if (this.Hata) return;
    this.Yer = son + 1; this.Ayraç = 0;
    this.sonraki();
  }
}

// Üretilen kodu okunur biçimde döker.
export function dök(sözcük, baş, son) {
  const s = [];
  for (let i = baş; i < son; i++) {
    const w = sözcük[i], k = w & 31, a = w >>> 8 & 255, b = w >>> 16 & 255, d = w >>> 24, n = w >> 16;
    const y = w & 128 ? `#${w >> 24}` : `r${d}`;
    let t;
    if (k === K.AYGIT) t = `r${a} = aygıt ${d} (r${b}…)`;
    else if (k === K.AL) t = `r${a} = ${n}`;
    else if (k === K.UZUN) t = `r${a} = ${sözcük[++i]}`;
    else if (k === K.GENELDEN) t = `r${a} = G${w >>> 16}`;
    else if (k === K.GENELE) t = `G${w >>> 16} = r${a}`;
    else if (k === K.GİT) t = `→ ${i + 1 + n}`;
    else if (k === K.SIFIRSA) t = `r${a} = 0 ise → ${i + 1 + n}`;
    else if (k === K.DOLUYSA) t = `r${a} ≠ 0 ise → ${i + 1 + n}`;
    else if (k === K.ÇAĞIR) t = `r${a}… ile ${w >>> 16}`;
    else if (k === K.ÇAĞIRT) t = `r${a}… ile [r${b}]`;
    else if (k === K.DÖN) t = y;
    else t = `r${a}, r${b}, ${y}`;
    s.push(`${String(i).padStart(6)}  ${KOMUTLAR[k].padEnd(9)} ${t}`);
  }
  return s.join('\n');
}
