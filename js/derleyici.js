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

const S_AD = 24;   // iç derleyicide bir simge kaydının adından önceki boyu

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
    this.simgeSonu = 0x81000;                       // iç derleyicinin simge tablosu kadar yer sayılır
    this.katman = 0;
    this.işler = [];                                // [ad, ilk sözcük, son sözcük] (ölçüm araçları için)
    for (const [ad, değer] of Object.entries(ANAHTARLAR)) this.simge(ad).tür = S.ANAHTAR, this.simge(ad).değer = değer;
    for (const [ad, değer] of Object.entries(YERLİLER)) this.simge(ad).tür = S.YERLİ, this.simge(ad).değer = değer;
  }

  // Adın simgesi; yoksa yenisi. Ad henüz bir şey değilse, belki hiç olmayacaktır: hatada
  // söylemek için yerini de not eder.
  simge(ad) {
    const s = this.simgeler.get(ad) ?? this.yeniSimge(ad);
    if (s.tür === S.YOK) s.yer = this.SözcükYeri;
    return s;
  }

  // "alttaki": alt katmanda aynı adı taşıyan iş; "anıldığı": değer olarak anıldığı son katman
  yeniSimge(ad, alttaki = null) {
    const s = { ad, tür: S.YOK, değer: 0, değerSayısı: -1, yer: this.SözcükYeri, atandı: 0, katman: this.katman, alttaki, anıldığı: -1 };
    if (this.simgeSonu + ad.length > 0xbff00) { this.sığmadı(); return s; }
    this.simgeSonu += S_AD + ad.length + 4 & -4;
    this.simgeler.delete(ad); this.simgeler.set(ad, s);     // sırada da en sona geçsin
    return s;
  }

  // Kaynağı (metin ya da bayt dizisi) derler. Başarılıysa giriş adresini (sözcük) döndürür;
  // hata varsa this.Hata = { ileti, ad, yer, satır, dosya } olur ve -1 döner.
  derle(kaynak) {
    const b = typeof kaynak === 'string' ? bayta(kaynak) : kaynak;
    this.K = new Uint8Array(b.length + 4);
    this.K.set(b);
    this.Yer = 0; this.Tür = T.SATIR; this.Değer = 0; this.Ad = null; this.MetinBaş = 0; this.MetinSon = 0;
    this.Ayraç = 0; this.SözcükYeri = 0;
    this.Girinti = [0];
    this.Hata = null;
    this.Yereller = []; this.YerelTaban = 0; this.N = 0; this.Y = 0;
    this.Kt = 0; this.Kd = 0; this.Kters = 0;
    this.Son = -1; this.Etiket = -1; this.SonDön = -1;
    this.Çık = -1; this.Geç = -1;
    this.Satıriçi = 0; this.AtamaOlur = 0; this.Etki = 0; this.Derin = 0;
    this.dizi = [];

    const giriş = this.etiket();
    this.sonraki();
    while (this.Tür !== T.SON) this.satır();
    this.sayıKomut(K.DÖN, 0, 0, 0);
    // tanımlanmamış işleri alt katmandakilere bağla; geri kalan adlardan kaynakta en önce geçeni bul
    let eksik = null;
    for (const s of this.simgeler.values()) {
      if (s.tür === S.BEKLEYEN && s.alttaki?.değerSayısı === s.değerSayısı) {
        this.zincirle(s.değer, s.alttaki.değer, 0);
        s.tür = S.İŞ; s.değer = s.alttaki.değer;
      } else if ((s.tür === S.BEKLEYEN || s.tür === S.GENEL && !s.atandı) && s.yer < this.SözcükYeri) { eksik = s; this.SözcükYeri = s.yer; }
    }
    if (eksik) this.hata(eksik.tür === S.GENEL ? 'hiç değer almamış' : eksik.alttaki ? 'başka sayıda değer ister' : 'burada bilinmiyor', eksik);
    if (!this.Hata) return giriş;
    this.yeriBul(this.Hata);
    return -1;
  }

  // Hatanın satırını sayar; "#: ad" satırı yeni bir dosya başlatır.
  yeriBul(h) {
    const M = this.K;
    h.satır = 0; h.dosya = '';
    for (let p = 0; p <= h.yer; p = this.satırSonu(p) + 1) {
      h.satır++;
      if (M[p] === 35 && M[p + 1] === 58 && M[p + 2] === 32) { h.satır = 0; h.dosya = metne(M.subarray(p + 3, this.satırSonu(p))); }
    }
  }

  // İlk hatayı saklar; bundan sonra kaynak bitmiş gibi davranılır.
  hata(ileti, s = null) {
    this.Hata ??= { ileti: s ? `"${s.ad}" ${ileti}` : ileti, ad: s?.ad ?? null, yer: this.SözcükYeri };
    this.Tür = T.SON;
  }

  sığmadı() { this.hata('program çok büyük'); }

  derinleş() { if (++this.Derin > 99) this.hata('burası çok fazla iç içe'); }

  // ------------------------------------------------------------------ sözcükleme

  harfMi(h) { return (h >= 65 && h <= 90) || (h >= 97 && h <= 122) || h === 95 || (h >= 192 && h !== 215 && h !== 247); }
  rakamMı(h) { return h >= 48 && h <= 57; }
  büyükMü(s) {
    const h = bayta(s.ad)[0];
    return (h >= 65 && h <= 90) || (h >= 192 && h <= 222);
  }

  satırSonu(p) {
    while (this.K[p] !== 10 && this.K[p] !== 0) p++;
    return p;
  }

  // Sıradaki sözcüğe geçer.
  sonraki() {
    const M = this.K;
    if (this.Hata) { this.Tür = T.SON; return; }
    if (this.Tür === T.SATIR || this.Tür === T.ÇIKINTI) {
      let g;
      for (;;) { // boş satırları ve yalnız açıklama olanları atla
        g = 0;
        while (M[this.Yer] === 32) { this.Yer++; g++; }
        if (M[this.Yer] === 35) this.Yer = this.satırSonu(this.Yer);
        if (M[this.Yer] !== 10) break;
        this.Yer++;
      }
      if (M[this.Yer] === 0) g = 0;
      this.SözcükYeri = this.Yer;
      if (g > this.Girinti.at(-1)) { this.Girinti.push(g); this.Tür = T.GİRİNTİ; return; }
      if (g < this.Girinti.at(-1)) {
        this.Girinti.pop();
        this.Yer -= g; this.Tür = T.ÇIKINTI;   // satıra baştan bakılacak: belki bir blok daha bitiyor
        if (g > this.Girinti.at(-1)) this.hata('girinti hiçbir üst satırla aynı hizada değil');
        return;
      }
      if (M[this.Yer] === 0) { this.Tür = T.SON; return; }
    }
    for (;;) {
      const h = M[this.Yer];
      if (h === 32 || (h === 10 && this.Ayraç)) this.Yer++;
      else if (h === 35) this.Yer = this.satırSonu(this.Yer);
      else break;
    }
    this.SözcükYeri = this.Yer;
    const h = M[this.Yer];
    if (h === 0) { this.Tür = T.SATIR; this.Ayraç = 0; return; }
    if (h === 10) { this.Yer++; this.Tür = T.SATIR; return; }
    if (this.rakamMı(h)) { this.sayıOku(); return; }
    if (this.harfMi(h)) {
      const baş = this.Yer;
      while (this.harfMi(M[this.Yer]) || this.rakamMı(M[this.Yer])) this.Yer++;
      this.Tür = T.AD;
      this.Ad = this.simge(metne(M.subarray(baş, this.Yer)));
      if (this.Ad.tür === S.ANAHTAR) this.Tür = this.Ad.değer;
      return;
    }
    this.Yer++;
    if (h < 32 || h > 126) { this.hata('bu işaret anlaşılmadı'); return; }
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
      let p = this.Yer;
      this.Değer = M[p] === 92 ? this.kaçış(M[++p]) : M[p];
      this.Yer = p + 2;
      this.Tür = T.SAYI;
      if (M[p] < 32 || M[p + 1] !== 39) this.hata('tek tırnak içinde bir harf olmalı');
      return;
    }
    if (h === 40 || h === 91 || h === 123) this.Ayraç++;
    if (h === 41 || h === 93 || h === 125) this.Ayraç--;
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
          if (p < 100000000) { k = k * 10 + M[this.Yer] - 48; p *= 10; }
          this.Yer++;
        }
        v = (v << 16) + Math.floor((k * 131072 + p) / (2 * p)) | 0;   // en yakına yuvarlanır
      }
    }
    this.Değer = v; this.Tür = T.SAYI;
    if (this.harfMi(M[this.Yer])) this.hata('sayıya bitişik harf');
  }

  bekle(tür, ne) {
    if (this.Tür !== tür) this.hata(`burada ${ne} bekleniyordu`);
    this.sonraki();
  }

  // Tek harflik bir işaret bekler.
  im(h) { this.bekle(h, `"${String.fromCharCode(h)}"`); }

  // ------------------------------------------------------------------ kod üretme

  koy(w) {
    this.sözcük[this.Kod++] = w;
    if (this.Kod === 0xe000 || this.Kod === 0x10000) { this.Kod--; this.sığmadı(); }
  }

  komut(k, a, b, d) {
    this.Son = this.Kod;
    this.koy(k | a << 8 | b << 16 | d << 24);
  }

  sayıKomut(k, a, b, sayı) { this.komut(k | 128, a, b, sayı & 255); }

  nKomut(k, a, n) { this.komut(k, a, n & 255, n >> 8 & 255); }

  // Bir atlama koyar; hedefi sonra belli olacaktır. Yerini döndürür.
  atla(k, a, zincir = 0) { this.nKomut(k, a, zincir); this.Son = -1; return this.Kod - 1; }

  etiket() { this.Etiket = this.Kod; this.Son = -1; return this.Kod; }

  // Zincirdeki komutların 16 bitlik alanlarına hedefi yazar: çağrılara adresini, atlamalara
  // uzaklığını (göreli = 1).
  zincirle(z, hedef, göreli) {
    while (z > 0 && !this.Hata) {
      const w = this.sözcük[z];
      let n = hedef;
      if (göreli) { n -= z + 1; if (n + 0x8000 >>> 16) this.sığmadı(); }
      this.sözcük[z] = w & 0xffff | n << 16;
      z = w >>> 16;
    }
  }

  buraya(z) { this.zincirle(z, this.etiket(), 1); }

  atlaGeri(k, a, hedef) { this.zincirle(this.atla(k, a), hedef, 1); }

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
      this.Y = taban + 1; this.yükle(this.geçici());
      this.Kt = xt; this.Kd = xd; this.yükle(taban);
      this.çağır(this.simge('kesir_böl'), 2, taban);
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
        this.Y = taban; this.yükle(this.geçici());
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
    this.derinleş();
    if (iş === T.DEĞİL) {
      this.sonraki(); this.ifade(4);
      if (this.Kters) this.yazmaca();
      if (this.Kt === 0) this.Kd = this.Kd ? 0 : 1; else this.Kters = 1;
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
    this.Derin--;
  }

  sayı(d) { this.Kt = 0; this.Kd = d; this.Kters = 0; }
  yazmaç(r) { this.Kt = 1; this.Kd = r; this.Kters = 0; }

  birincil() {
    const taban = this.Y, olur = this.AtamaOlur;
    this.AtamaOlur = 0;
    if (this.Tür === T.SAYI) { this.sayı(this.Değer); this.sonraki(); }
    else if (this.Tür === T.METİN) { this.sayı(this.metinKoy(this.MetinBaş, this.MetinSon)); this.sonraki(); }
    else if (this.Tür === c('(')) { this.sonraki(); this.ifade(1); this.im(c(')')); }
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
        this.Y = Math.max(taban, b + 1);
        this.sonraki(); this.ifade(1);
        if (this.Kters) this.yazmaca();
        let sayı = 0, i = this.Kd;
        if (this.Kt === 0 && this.küçükMü(i)) sayı = 1; else i = this.yazmaca();
        this.im(dört ? c(']') : c('}'));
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
        const r = this.yazmaca(), baz = Math.max(taban, r + 1);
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
    while (this.Tür !== c(')')) {
      this.Y = baz + n; this.ifade(1); this.Y = baz + n; this.yükle(this.geçici()); n++;
      if (this.Tür !== c(',')) break;
      this.sonraki();
    }
    this.im(c(')'));
    return n;
  }

  çağır(s, n, baz) {
    if (s.tür === S.YOK) s.tür = S.BEKLEYEN;
    if (s.değerSayısı < 0) s.değerSayısı = n;
    if (s.değerSayısı !== n) {
      if (s.tür === S.BEKLEYEN && s.alttaki?.değerSayısı === n) this.SözcükYeri = s.yer;      // yanlış olan, ilk çağrıymış
      this.hata('başka sayıda değer ister', s);
    }
    this.işAdresi(K.ÇAĞIR, baz, s); this.Son = -1;
    this.yazmaç(baz); this.Y = baz + 1; this.Etki = 1;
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

  yerelEkle(s) {
    if (s && this.büyükMü(s)) this.hata('yerel adlar küçük harfle başlar');
    this.Yereller.push(s); this.N++; this.Y = this.N;
    if (this.N > 200) this.hata('bu iş çok fazla değişken kullanıyor');
  }

  yerelAt(n) { this.Yereller.length = this.YerelTaban + n; this.N = n; this.Y = n; }

  genelYap(s) {
    if (s.tür === S.YOK) {
      s.tür = S.GENEL; s.değer = this.Genel++;
      if (this.Genel === 0xe00 || this.Genel === 0x1000) this.sığmadı();
    }
    if (s.tür !== S.GENEL) this.hata('değiştirilemez', s);
  }

  adİfadesi(s) {
    const y = this.yerelBul(s);
    this.Etki = 0;
    if (y >= 0) { this.yazmaç(y); return; }
    if (s.tür === S.YOK && this.büyükMü(s)) this.genelYap(s);
    if (s.tür === S.SABİT || s.tür === S.İŞ && this.Tür !== c('(')) { s.anıldığı = this.katman; this.sayı(s.değer); return; }
    if (s.tür === S.YERLİ) { this.yerliÇağrı(s); return; }
    const h = this.geçici();
    if (s.tür === S.GENEL) { this.nKomut(K.GENELDEN, h, s.değer); this.yazmaç(h); return; }
    if (this.Tür === c('(')) {
      if (s.tür === S.İŞ && s.katman < this.katman) s = this.yeniSimge(s.ad, s);   // bu adı belki program sonra kendi işine verir
      this.çağır(s, this.değerler(h), h);
      return;
    }
    if (s.tür === S.YOK) s.tür = S.BEKLEYEN;
    this.işAdresi(K.AL, h, s); this.Son = -1;
    this.yazmaç(h);
  }

  yerliÇağrı(s) {
    const baz = this.Y;
    let no = 0;
    if (this.Tür !== c('(')) { this.im(c('(')); return; }
    if (s.değer === K.AYGIT) {
      this.sonraki(); this.ifade(1);
      if (this.Kt !== 0) this.hata('aygıt numarası bir sabit olmalı');
      no = this.Kd; this.Y = baz;
      if (this.Tür === c(',')) this.değerler(baz); else this.im(c(')'));
    } else if (this.değerler(baz) !== 3) this.hata('3 değer ister', s);
    if (s.değer === K.AYGIT) this.komut(K.AYGIT, baz, baz, no); else this.komut(s.değer, baz, baz + 1, baz + 2);
    this.Son = -1; this.Y = baz + 1; this.yazmaç(baz); this.Etki = 1;
  }

  // ------------------------------------------------------------------ veri

  veriİlerlet(n) {
    this.Veri += n;
    if (this.Veri === 0x78000 || this.Veri === 0x80000) { this.Veri -= 4; this.sığmadı(); }
  }

  baytKoy(b) { this.bellek[this.Veri] = b; this.veriİlerlet(1); }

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
    while (this.Tür !== c(']')) {
      const y = this.Y;
      this.ifade(1);
      if (this.Kt !== 0) this.hata('dizinin içindekiler sabit olmalı');
      this.Y = y;
      this.dizi.push(this.Kd);
      if (this.dizi.length > 16000) this.sığmadı();
      if (this.Tür !== c(',')) break;
      this.sonraki();
    }
    this.im(c(']'));
    while (this.Veri & 3) this.baytKoy(0);
    this.sayı(this.Veri);
    for (let i = baş; i < this.dizi.length; i++) { this.sözcük[this.Veri >> 2] = this.dizi[i]; this.veriİlerlet(4); }
    this.dizi.length = baş;
  }

  // ------------------------------------------------------------------ deyimler

  // Bir satırı (ve varsa altındaki bloğu) derler.
  satır() { if (!this.deyimler()) this.bekle(T.SATIR, 'satır sonu'); }

  // ";" ile ayrılmış deyimler
  deyimler() {
    for (;;) {
      const bitti = this.deyim();
      if (bitti || this.Tür !== c(';')) return bitti;
      this.sonraki();
      if (this.Tür === T.SATIR) return 0;
    }
  }

  deyimBitti() { return this.Tür === T.SATIR || this.Tür === c(';') || this.Tür === T.YOKSA; }

  // Yanıt 1 ise deyim, satır sonunu da almıştır.
  deyim() {
    const tür = this.Tür;
    this.Y = this.N; this.Etki = 0;
    switch (tür) {
      case T.EĞER: this.sonraki(); return this.eğer();
      case T.DÖNGÜ: this.sonraki(); return this.döngü();
      case T.İŞ: return this.işTanımı();
      case T.SABİT: this.sabitTanımı(); return 0;
      case T.YAZ: this.sonraki(); this.yazDeyimi(); return 0;
      case T.DÖN: {
        this.sonraki();
        if (this.deyimBitti()) this.sayı(0); else this.ifade(1);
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
    if (y < 0) { this.hata('henüz değer almamış', s); return; }
    this.ifade(1); this.birleştir(iş, 1, y, this.N); this.yükle(y); this.Son = -1;
  }

  // İki noktadan sonra aynı satırda ya da altında daha içeriden yazılmış deyimler
  blok() {
    const n = this.N;
    let altta = 0;
    this.derinleş();
    if (this.Tür === c(':') || this.Satıriçi) {
      this.im(c(':'));
      this.Satıriçi++;
      this.deyimler();
      this.Satıriçi--;
    } else {
      altta = 1;
      this.bekle(T.SATIR, '":" ya da satır sonu');
      this.bekle(T.GİRİNTİ, 'daha içeriden başlayan bir satır');
      while (this.Tür !== T.ÇIKINTI && this.Tür !== T.SON) this.satır();
      this.sonraki();
    }
    this.Derin--;
    this.yerelAt(n);
    return altta;
  }

  satırıBitir(bitti) {
    if (!bitti && !this.Satıriçi && this.Tür === T.SATIR) { this.sonraki(); return 1; }
    return bitti;
  }

  // Eldeki değer doğruysa (t = 1) ya da yanlışsa (t = 0) atlayan komutu z zincirine ekler.
  dallan(z, t) {
    if (this.Kt) return this.atla(K.SIFIRSA + (this.Kters ^ t), this.Kd, z);
    return +!this.Kd === t ? z : this.atla(K.GİT, 0, z);
  }

  // Koşulu derler: "ve" ile "veya" değer üretmeden dallanır. Koşul tutmazsa atlayan komutların
  // zincirini döndürür.
  koşul() {
    let yanlış = 0, doğru = 0;
    for (;;) {
      this.Y = this.N; this.ifade(3);
      if (this.Tür === T.VEYA) { doğru = this.dallan(doğru, 1); this.buraya(yanlış); yanlış = 0; }
      else yanlış = this.dallan(yanlış, 0);
      if (this.Tür !== T.VEYA && this.Tür !== T.VE) break;
      this.sonraki();
    }
    this.buraya(doğru);
    return yanlış;
  }

  eğer() {
    let son = 0, j, bitti;
    for (;;) {
      j = this.koşul();
      bitti = this.satırıBitir(this.blok());
      if (this.Tür !== T.YOKSA) break;
      son = this.atla(K.GİT, 0, son);
      this.buraya(j);
      j = 0;
      this.sonraki();
      if (this.Tür !== T.EĞER) { bitti = this.satırıBitir(this.blok()); break; }
      this.sonraki();
    }
    this.buraya(j);
    this.buraya(son);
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
    if (this.Tür === T.AD && this.sayaçlıMı()) {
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
      const baş = this.etiket();
      if (this.Tür !== T.SATIR && this.Tür !== c(':')) this.Çık = this.koşul();
      bitti = this.blok();
      this.zincirle(this.Geç, baş, 1);
      this.atlaGeri(K.GİT, 0, baş);
    }
    this.buraya(this.Çık);
    this.Çık = eskiÇık; this.Geç = eskiGeç;
    this.yerelAt(n);
    return bitti;
  }

  // Tanımlanan adın simgesi. Alttaki sistemin aynı türden bir adı, bu programda daha anılmadıysa,
  // yeni bir simgeyle gölgelenir: sistemin kendisi eskisini kullanmayı sürdürür.
  yeniAd(s, tür) {
    if (s.tür === S.YOK || s.tür === S.BEKLEYEN && tür === S.İŞ) return s;
    if (s.katman === this.katman || s.tür !== tür || s.anıldığı === this.katman) this.hata('zaten var', s);
    return this.yeniSimge(s.ad);
  }

  işTanımı() {
    this.sonraki();
    let s = this.Ad;
    if (this.Tür !== T.AD) { this.hata('burada işin adı bekleniyordu'); return 0; }
    if (this.büyükMü(s)) this.hata('işlerin adı küçük harfle başlar');
    if (this.Derin) this.hata('işler yalnızca en dış girintide tanımlanır');
    s = this.yeniAd(s, S.İŞ);
    this.sonraki();
    this.im(c('('));
    const üstünden = this.atla(K.GİT, 0), n = this.N;
    this.YerelTaban = n; this.N = 0;                // en dıştaki yereller işin içinden görünmez
    while (this.Tür === T.AD) {
      this.yerelEkle(this.Ad); this.sonraki();
      if (this.Tür !== c(',')) break;
      this.sonraki();
    }
    this.im(c(')'));
    if (s.değerSayısı >= 0 && s.değerSayısı !== this.N) this.hata('daha önce başka sayıda değerle çağrılmış', s);
    const adres = this.etiket();
    if (s.tür === S.BEKLEYEN) this.zincirle(s.değer, adres, 0);
    s.tür = S.İŞ; s.değer = adres << 16 >> 16; s.değerSayısı = this.N;   // AL'ın yükleyeceği sayı
    const bitti = this.satırıBitir(this.blok());
    if (this.SonDön !== this.Kod || this.Etiket === this.Kod) this.sayıKomut(K.DÖN, 0, 0, 0);
    this.işler.push([s.ad, adres, this.Kod - 1]);
    this.YerelTaban = 0;
    this.yerelAt(n);
    this.buraya(üstünden);
    return bitti;
  }

  sabitTanımı() {
    do {
      this.sonraki();
      let s = this.Ad;
      if (this.Tür !== T.AD || !this.büyükMü(s)) { this.hata('sabitlerin adı büyük harfle başlar'); return; }
      s = this.yeniAd(s, S.SABİT);
      this.sonraki(); this.im(c('='));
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
      else { this.ifade(1); this.yazıcıÇağır(this.simge('yaz_sayı')); }
      if (this.Tür !== c(',')) break;
      this.sonraki();
      if (this.deyimBitti()) return;
    }
    this.Y = this.N; this.çağır(this.simge('satır'), 0, this.Y);
  }

  yazıcıÇağır(s) { this.yükle(this.N); this.çağır(s, 1, this.N); }

  // Metindeki {ifade:biçim} parçalarını derler. İfade metnin dışına taşmasın diye kapanan tırnağın
  // yerine bu sırada 0 konur.
  yazŞablonu() {
    const M = this.K, son = this.MetinSon;
    let p = this.MetinBaş;
    M[son] = 0;
    for (;;) {
      let q = p;
      while (M[q] && M[q] !== c('{')) q += M[q] === 92 ? 2 : 1;
      if (q > p) { this.Y = this.N; this.sayı(this.metinKoy(p, q)); this.yazıcıÇağır(this.simge('yaz_metin')); }
      if (!M[q]) break;
      this.Yer = q + 1; this.Ayraç = 1; this.Y = this.N;
      this.sonraki(); this.ifade(1);
      let s = this.simge('yaz_sayı');
      if (this.Tür === c(':')) {
        this.sonraki();
        if (this.Tür !== T.AD) { this.hata('burada bir biçim adı bekleniyordu'); break; }
        s = this.simge('yaz_' + this.Ad.ad.slice(0, 120));
        this.sonraki();
      }
      this.yazıcıÇağır(s);
      if (this.Tür !== c('}')) { this.hata('metnin içinde "}" bekleniyordu'); break; }
      p = this.Yer;
    }
    M[son] = 34;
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
