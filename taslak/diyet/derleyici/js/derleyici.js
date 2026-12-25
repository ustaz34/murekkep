// Kalem'in ilk (stage-0) derleyicisi. Tarifi belgeler/kalem.md dosyasındadır.
//
// Bu dosya yalnızca tavuk-yumurta sorununu çözmek için vardır: sistemin asıl derleyicisi
// kaynak/derleyici.kalem'dir ve bununla aynı algoritmayı kullanır; ikisi bayt bayt aynı kodu
// üretmek zorundadır (testler/sabitnokta.test.mjs). Bu yüzden burada da genel değişkenler,
// tek geçiş ve elle yazılmış zincirler vardır.

import { KOMUTLAR } from './makine.js';
import { bayta, metne } from './harfler.js';

const K = Object.fromEntries(KOMUTLAR.map((ad, i) => [ad, i]));
const c = (h) => h.charCodeAt(0);

// Sözcük türleri: kaynağın sonu 0, işaretler ile satır sonu kendi harfleri, metin tırnağıdır.
// Birden çok harfli işaretlerin türü harflerinden hesaplanır.
const işaret = (m) => [...m].map(c).reduce((t, h) => t * 6 + h & 4095);
const T = {
  SON: 0, SATIR: 10, YOKSA: 16, İŞ: 17, EĞER: 18, DÖNGÜ: 19, ÇIK: 20, GEÇ: 21, DÖN: 22, SABİT: 23,
  YAZ: 24, ADIM: 25, DEĞİL: 28, SAYI: 30, AD: 31, METİN: 34, ARALIK: işaret('..'),
};
const ANAHTARLAR = 'yoksa iş eğer döngü çık geç dön sabit yaz adım ve veya değil aygıt kopyala doldur'.split(' ');

const S_AD = 28;   // iç derleyicide bir simge kaydının adından önceki boyu

// Simge türleri. Türü 0 olan henüz tanınmıyordur; değeri, ona yapılan göndermelerin zinciridir.
export const S = { YOK: 0, ANAHTAR: 1, YERLİ: 2, SABİT: 3, GENEL: 4, İŞ: 5 };

// İşlemler, önlerinde sıkılıklarıyla, makinedeki komutlarının sırasıyla: üçüncüsü TOPLA'dır. Son
// dördünün komutu yoktur: üçü == < <= değilse demektir, kesirli bölme ise bir iştir.
const Öncelik = new Uint8Array(4096), Komutu = new Uint8Array(4096);
'1= 2veya 3ve 9+ 9- 10* 10/ 10% 10*. 7& 5| 6^ 8<< 8>> 8>>> 4== 4< 4<= 4!= 4>= 4> 10/.'.split(' ').forEach((m, i) => {
  const [, ö, ad] = m.match(/^(\d+)(.*)$/), t = ANAHTARLAR.includes(ad) ? T.YOKSA + ANAHTARLAR.indexOf(ad) : işaret(ad);
  Öncelik[t] = ö; Komutu[t] = i;
  if (ö > 4) { Öncelik[işaret(ad + '=')] = 1; Komutu[işaret(ad + '=')] = i; }      // "+=" gibi atamalar
});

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
    ANAHTARLAR.forEach((ad, i) => { const s = this.simge(ad); s.tür = T.YOKSA + i > T.DEĞİL ? S.YERLİ : S.ANAHTAR; s.değer = T.YOKSA + i; });
  }

  // Adın simgesi; yoksa yenisi. Ad henüz bir şey değilse, belki hiç olmayacaktır: hatada
  // söylemek için yerini de not eder.
  simge(ad) {
    const s = this.simgeler.get(ad) ?? this.yeniSimge(ad);
    if (!s.tür && !s.değer) s.yer = this.SözcükYeri;
    return s;
  }

  // "alttaki": alt katmanda aynı adı taşıyan iş; "anıldığı": değer olarak anıldığı son katman
  yeniSimge(ad, alttaki = null) {
    const s = { ad, tür: S.YOK, değer: 0, değerSayısı: -1, yer: this.SözcükYeri, atandı: 0, katman: this.katman, alttaki, anıldığı: -1, önceki: this.simgeler.get(ad) };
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
    this.Yer = 0; this.Tür = T.SATIR; this.Değer = 0; this.Ad = null;
    this.Ayraç = 0; this.SözcükYeri = 0; this.SatırBaşı = -1;
    this.Girinti = +(this.K[0] === 32);             // ilk satır içeriden başlayamaz
    this.Hata = null;
    this.Yereller = []; this.YerelTaban = 0; this.N = 0; this.Y = 0; this.Üst = 0;
    this.Kt = 0; this.Kd = 0;
    this.Son = 0; this.Etiket = -1; this.SonDön = -1;
    this.Çık = -1; this.Geç = -1;
    this.BlokGirintisi = 0; this.Satıriçi = 0; this.Derin = 0;
    this.dizi = [];

    const giriş = this.etiket();
    this.sonraki();
    this.satırlar();
    this.sayıKomut(K.DÖN, 0, 0, 0);
    // tanımlanmamış işleri alt katmandakilere bağla; geri kalan adlardan kaynakta en önce geçeni bul
    let eksik = null;
    for (const s of this.özetSırası()) {
      if (!s.tür && s.alttaki?.değerSayısı === s.değerSayısı) {
        this.zincirle(s.değer, s.alttaki.değer, 0);
        s.tür = S.İŞ; s.değer = s.alttaki.değer;
      } else if ((!s.tür && s.değer || s.tür === S.GENEL && !s.atandı) && s.yer < this.SözcükYeri) { eksik = s; this.SözcükYeri = s.yer; }
    }
    if (eksik) this.hata(eksik.tür ? 'hiç değer almamış' : eksik.alttaki ? 'başka sayıda değer ister' : 'burada bilinmiyor', eksik);
    if (!this.Hata) return giriş;
    this.yeriBul(this.Hata);
    return -1;
  }

  // Simgeler, iç derleyicinin özet tablosundaki sırayla: aynı yerde anılan iki eksik addan ilki söylenir.
  özetSırası() {
    const kova = Array.from({ length: 1024 }, () => []);
    for (let [ad, s] of this.simgeler) {
      let h = 0;
      for (const b of bayta(ad)) h = Math.imul(h, 31) + b | 0;
      for (; s; s = s.önceki) kova[(h ^ h >>> 10) & 1023].push(s);
    }
    return kova.flat();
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

  // p'deki harf. Ters bölüyle yazılmışsa: \n satır sonu; \A … \_ ile \| 1–31 arası simgeler
  harf(p) {
    const h = this.K[p], i = this.K[p + 1];
    if (h !== 92) return h;
    if (i === c('n')) return 10;
    return i === c('|') || i >= 64 && i < 96 && i !== 92 ? i & 31 : i;
  }

  // Sıradaki sözcüğe geçer.
  sonraki() {
    this.Tür = this.sözcükOku();
    if (this.Hata) this.Tür = T.SON;
  }

  sözcükOku() {
    const M = this.K;
    let p = this.Yer, baş = -1;
    this.SözcükYeri = p;
    for (;; p++) { // boşlukları, boş satırları, açıklamaları geç
      if (M[p] === 35) p = this.satırSonu(p);
      if (M[p] === 10) baş = p + 1;
      else if (M[p] !== 32) break;
    }
    if (baş >= 0 && !this.Ayraç) { // yeni bir satır; ama önce eskisi bitsin
      this.Girinti = p - baş;
      this.SatırBaşı = p;
      if (this.Tür !== T.SATIR) { this.Yer = p; return T.SATIR; }
    }
    this.SözcükYeri = p;
    let h = M[p];
    if (h === 0) return T.SON;
    if (this.rakamMı(h)) return this.sayıOku(p);
    if (this.harfMi(h)) {
      while (this.harfMi(M[p]) || this.rakamMı(M[p])) p++;
      this.Ad = this.simge(metne(M.subarray(this.SözcükYeri, p)));
      this.Yer = p;
      return this.Ad.tür === S.ANAHTAR ? this.Ad.değer : T.AD;
    }
    if (h < 32 || h > 126) this.hata('bu işaret anlaşılmadı');
    p++;
    if (h === 34) { // "metin"
      while (M[p] !== 34) {
        if (M[p] === 92) p++;
        if (M[p] === 10 || M[p] === 0) { this.hata('metnin kapanan tırnağı yok'); return T.SON; }
        p++;
      }
      this.Yer = p + 1;
      return T.METİN;
    }
    if (h === 39) { // 'h'
      this.Değer = this.harf(p);
      if (M[p] === 92) p++;
      this.Yer = p + 2;
      if (M[p] < 32 || M[p + 1] !== 39) this.hata('tek tırnak içinde bir harf olmalı');
      return T.SAYI;
    }
    this.Yer = p;
    if (h === 40 || h === 91 || h === 123) this.Ayraç++;
    if (h === 41 || h === 93 || h === 125) { this.Ayraç--; return h; }
    for (; M[p] === 46 || M[p] >= 60 && M[p] <= 62; p++) h = h * 6 + M[p] & 4095;      // ardından gelen . < = > işarete katılır
    this.Yer = p;
    return h;
  }

  sayıOku(p) {
    const M = this.K;
    let v = 0, tam = 0, t = 0, taban = 10;
    if (M[p] === 48 && M[p + 1] === c('x')) { taban = 16; p += 2; }
    while (this.harfMi(M[p]) || this.rakamMı(M[p])) {
      let h = M[p] - 48;
      if (h > 9) h = (M[p] | 32) - 87;
      if (h >= taban) this.hata('sayıya bitişik harf');
      if (t < 100000000) { v = Math.imul(v, taban) + h | 0; t *= taban; }
      p++;
      if (M[p] === 46 && this.rakamMı(M[p + 1]) && !t) { tam = v; v = 0; t = 1; p++; }      // 16.16 kesirli sayı
    }
    if (t) v = (tam << 16) + Math.floor((v * 131072 + t) / (2 * t)) | 0;                      // en yakına yuvarlanır
    this.Yer = p; this.Değer = v;
    return T.SAYI;
  }

  bekle(tür, ne) {
    if (this.Tür !== tür) this.hata(`burada ${ne} bekleniyordu`);
    this.sonraki();
  }

  // Tek harflik bir işaret bekler.
  im(h) { this.bekle(h, `"${String.fromCharCode(h)}"`); }

  // ------------------------------------------------------------------ kod üretme

  // Son: son komutun yeri; oraya atlanıyorsa -1, bir iş çağrıldıysa -2
  koy(w) {
    this.Son = this.Kod;
    this.sözcük[this.Kod++] = w;
    if (this.Kod === 0xe000 || this.Kod === 0x10000) { this.Kod--; this.sığmadı(); }
  }

  komut(k, a, b, d) { this.koy(k | a << 8 | b << 16 | d << 24); }

  sayıKomut(k, a, b, sayı) { this.komut(k | 128, a, b, sayı); }

  // Bir atlama koyar; hedefi sonra belli olacaktır. Yerini döndürür.
  atla(k, a, zincir) { this.komut(k, a, zincir, 0); return this.Kod - 1; }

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

  geçici() {
    if (this.Y > 250) this.hata('bu iş çok fazla değişken kullanıyor');
    return this.Y++;
  }

  sayı(d) { this.Kt = 0; this.Kd = d; }
  yazmaç(r) { this.Kt = 1; this.Kd = r; }

  // Eldeki değeri r yazmacına koyar.
  yükle(r) {
    const d = this.Kd;
    if (!this.Kt) {
      if (d === d << 16 >> 16) this.komut(K.AL, r, d, 0);
      else { this.komut(K.UZUN, r, 0, 0); this.koy(d); this.Son = -1; }
    } else if (d !== r) {
      if (this.Son > 0 && d >= this.N && (this.sözcük[this.Son] >>> 8 & 255) === d) {
        this.sözcük[this.Son] = this.sözcük[this.Son] & ~0xff00 | r << 8;      // son komut doğrudan r'ye yazsın
      } else this.sayıKomut(K.TOPLA, r, d, 0);
    }
    this.yazmaç(r);
  }

  // Eldeki değeri r yazmacına koyar; r'den sonrası boştur.
  yerleştir(r) { this.Y = r; this.yükle(this.geçici()); }

  // Eldeki değeri bir yazmaca getirir, yazmacı döndürür.
  yazmaca() {
    if (!this.Kt) this.yükle(this.geçici());
    return this.Kd;
  }

  // Eldeki değer, komutun içine sığacak kadar küçük bir sayı mı?
  küçükMü() { return !this.Kt && this.Kd === this.Kd << 24 >> 24; }

  // k komutunu b yazmacı ile eldeki değere uygular; sonuç "taban" yazmacına gelir.
  işle(k, taban, b) {
    if (this.küçükMü()) this.sayıKomut(k, taban, b, this.Kd); else this.komut(k, taban, b, this.yazmaca());
    this.Üst = this.Y;
    this.Y = taban;
    this.yazmaç(this.geçici());
  }

  hesapla(k, x, y) {
    switch (k) {
      case K.TOPLA: return x + y | 0;
      case K.ÇIKAR: return x - y | 0;
      case K.ÇARP: return Math.imul(x, y);
      case K.BÖL: return x / y | 0;
      case K.KALAN: return x % y | 0;
      case K.KESİR: return kesirÇarp(x, y);
      case K.VE: return x & y;
      case K.VEYA: return x | y;
      case K.AYRI: return x ^ y;
      case K.SOLA: return x << y;
      case K.SAĞA: return x >> y;
      case K.İNDİR: return x >>> y | 0;
      case K.EŞİT: return +(x === y);
      case K.KÜÇÜK: return +(x < y);
      case K.ENÇOK: return +(x <= y);
    }
  }

  // Sol işlenen (xt, xd) ile eldeki değeri birleştirir; sonuç "taban" yazmacına gelir.
  birleştir(k, xt, xd, taban) {
    const y = this.Kd;
    if (k > 20) { // kesirli bölme bir iştir
      taban = Math.max(taban, xt * xd);
      this.yerleştir(taban + 1);
      this.Kt = xt; this.Kd = xd;
      this.yükle(taban);
      this.çağır(this.simge('kesir_böl'), 2, taban);
    } else if (k > K.ENÇOK) { // x != y: x == y değil
      this.birleştir(k - 3, xt, xd, taban);
      this.sayıyla(K.EŞİT, 0, taban);
    } else if (xt | this.Kt) {
      if (!xt) {
        this.sayı(xd);
        if (k === K.TOPLA || k === K.ÇARP) xd = y; else { xd = this.yazmaca(); this.yazmaç(y); }
      }
      this.işle(k, taban, xd);
    } else this.sayı(this.hesapla(k, xd, y));
  }

  // Eldeki değeri n sayısıyla birleştirir.
  sayıyla(k, n, taban) {
    const xt = this.Kt, xd = this.Kd;
    this.sayı(n);
    this.birleştir(k, xt, xd, taban);
  }

  // ------------------------------------------------------------------ ifadeler

  ifade() { this.işlemler(2); }

  // Bir değer ve ardından, sıkılığı p'den az olmayan işlemler
  işlemler(p) {
    const taban = this.Y;
    this.tekli();
    for (;;) {
      const t = this.Tür, ö = Öncelik[t];
      if (ö < p) return;
      if (ö < 4) { // "veya" soldaki doluysa, "ve" sıfırsa sağdakini atlar
        this.yerleştir(taban);
        const j = this.atla(K.DOLUYSA + 2 - ö, taban, 0);
        this.sonraki();
        this.işlemler(ö + 1);
        this.yerleştir(taban);
        this.buraya(j);
      } else {
        const xt = this.Kt, xd = this.Kd;
        this.sonraki();
        this.işlemler(ö + 1);
        this.birleştir(Komutu[t], xt, xd, taban);
      }
    }
  }

  tekli() {
    const taban = this.Y, t = this.Tür, s = this.Ad;
    this.derinleş();
    if (t === T.AD) { this.sonraki(); this.adİfadesi(s); }
    else if (t === T.SAYI) { this.sayı(this.Değer); this.sonraki(); }
    else if (t === T.METİN) { this.sayı(this.metinKoy(this.SözcükYeri + 1, this.Yer - 1)); this.sonraki(); }
    else if (t === c('(')) { this.sonraki(); this.ifade(); this.im(c(')')); }
    else if (t === c('[')) this.diziKoy();
    else {
      const k = { [c('-')]: K.ÇARP, [c('~')]: K.AYRI, [T.DEĞİL]: K.EŞİT }[t];
      if (!k) this.hata('burada bir değer bekleniyordu');
      else {
        this.sonraki();
        if (t === T.DEĞİL) this.işlemler(4); else this.tekli();
        this.sayıyla(k, t === T.DEĞİL ? 0 : -1, taban);      // değil x: x == 0, -x: x * -1, ~x: x ^ -1
      }
    }
    this.sonekler(taban);
    this.Derin--;
  }

  // Değerin ardından gelen [ ], { } ve ( )
  sonekler(taban) {
    for (;;) {
      const t = this.Tür;
      if (t !== c('[') && t !== c('{') && t !== c('(')) return;
      const b = this.yazmaca(), y = Math.max(taban, b + 1);
      if (t === c('(')) { this.değerler(y); this.komut(K.ÇAĞIRT, y, b, 0); this.döndü(y); }
      else {
        this.Y = y;
        this.sonraki();
        this.ifade();
        this.im(t + 2);                                       // "[" ile "]", "{" ile "}" arası ikişer
        this.işle(t === c('[') ? K.OKU4 : K.OKU, taban, b);
      }
    }
  }

  // "(" okunmuş durumda; değerleri b, b+1, … yazmaçlarına koyar, sayısını döndürür.
  değerler(b) {
    this.Y = b;
    this.sonraki();
    while (this.Tür !== c(')')) {
      const y = this.Y;
      this.ifade();
      this.yerleştir(y);
      if (this.Tür !== c(',')) break;
      this.sonraki();
    }
    this.im(c(')'));
    return this.Y - b;
  }

  // Derlenirken belli olan bir sayı
  sabitİfade() {
    this.ifade();
    if (this.Kt) this.hata('bu değer derlenirken belli olmalı');
    return this.Kd;
  }

  çağır(s, n, b) {
    if (s.değerSayısı < 0) s.değerSayısı = n;
    if (s.değerSayısı !== n) {
      if (!s.tür && s.alttaki?.değerSayısı === n) this.SözcükYeri = s.yer;      // yanlış olan, ilk çağrıymış
      this.hata('başka sayıda değer ister', s);
    }
    this.işAdresi(K.ÇAĞIR, b, s);
    this.döndü(b);
  }

  // Çağrı bitti; yanıtı b yazmacında.
  döndü(b) { this.Son = -2; this.yazmaç(b); this.Y = b + 1; }

  // Adresi henüz bilinmeyen işlere yapılan göndermeler 16 bitlik alanlarında zincirlenir.
  işAdresi(k, a, s) {
    const y = this.Kod;
    this.komut(k, a, s.değer, 0);
    if (!s.tür) s.değer = y;
  }

  yerelBul(s) {
    for (let i = this.Yereller.length - 1; i >= this.YerelTaban; i--) if (this.Yereller[i] === s) return i - this.YerelTaban;
    return -1;
  }

  yerelEkle(s) {
    if (s && this.büyükMü(s)) this.hata('küçük harfle başlamalı', s);
    this.Yereller.push(s); this.N++; this.Y = this.N;
    if (this.N > 200) this.hata('bu iş çok fazla değişken kullanıyor');
  }

  yerelAt(n) { this.Yereller.length = this.YerelTaban + n; this.N = n; this.Y = n; }

  adİfadesi(s) {
    const b = this.Y;
    let y = this.yerelBul(s);
    if (y < 0 && this.Tür === c('=') && !this.büyükMü(s)) y = b;      // ilk değerini alacak bir yerel
    if (y >= 0) { this.yazmaç(y); return; }
    if (!s.tür && this.büyükMü(s)) {
      s.tür = S.GENEL; s.değer = this.Genel++;
      if (this.Genel === 0xe00 || this.Genel === 0x1000) this.sığmadı();
    }
    const t = s.tür;
    if (t === S.SABİT || t === S.İŞ && this.Tür !== c('(')) { s.anıldığı = this.katman; this.sayı(s.değer); }
    else if (t === S.YERLİ) this.yerliÇağrı(s);
    else if (t === S.GENEL) { this.komut(K.GENELDEN, b, s.değer, 0); this.yazmaç(this.geçici()); }
    else if (this.Tür === c('(')) {
      if (t === S.İŞ && s.katman < this.katman) s = this.yeniSimge(s.ad, s);   // bu adı belki program sonra kendi işine verir
      this.çağır(s, this.değerler(b), b);
    } else {
      this.işAdresi(K.AL, b, s);
      this.yazmaç(this.geçici());
    }
  }

  yerliÇağrı(s) {
    const b = this.Y, k = s.değer;
    if (this.Tür !== c('(')) { this.im(c('(')); return; }
    if (k < K.KOPYALA) { // aygıt
      this.sonraki();
      const no = this.sabitİfade();
      if (this.Tür === c(',')) this.değerler(b); else this.im(c(')'));
      this.komut(K.AYGIT, b, b, no);
    } else {
      if (this.değerler(b) !== 3) this.hata('başka sayıda değer ister', s);
      this.komut(k, b, b + 1, b + 2);
    }
    this.döndü(b);
  }

  // ------------------------------------------------------------------ veri

  veriİlerlet(n) {
    this.Veri += n;
    if (this.Veri === 0x78000 || this.Veri === 0x80000) { this.Veri -= 4; this.sığmadı(); }
  }

  baytKoy(b) { this.bellek[this.Veri] = b; this.veriİlerlet(1); }

  metinKoy(p, son) {
    const adres = this.Veri;
    for (; p < son; p += this.K[p] === 92 ? 2 : 1) this.baytKoy(this.harf(p));
    this.baytKoy(0);
    return adres;
  }

  diziKoy() {
    const baş = this.dizi.length;
    this.sonraki();
    while (this.Tür !== c(']')) {
      this.dizi.push(this.sabitİfade());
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

  // Aynı hizada alt alta duran satırlar
  satırlar() {
    while (this.Tür && this.Girinti >= this.BlokGirintisi) {
      if (this.Girinti !== this.BlokGirintisi) this.hata('bu satır üsttekilerle aynı hizada değil');
      this.deyimler();
      if (this.Tür && this.SözcükYeri !== this.SatırBaşı) this.bekle(T.SATIR, 'satır sonu');
    }
  }

  // ";" ile ayrılmış deyimler
  deyimler() {
    for (;;) {
      this.deyim();
      if (this.Tür !== c(';')) return;
      this.sonraki();
      if (this.Tür < T.YOKSA) return;
    }
  }

  deyimBitti() { return this.Tür < T.DEĞİL || this.Tür === c(';'); }

  deyim() {
    const t = this.Tür, s = this.Ad;
    this.Y = this.N; this.Üst = this.N; this.Son = 0;
    if (t === T.AD || t === c('(')) {
      this.tekli();
      if (Öncelik[this.Tür] === 1) this.atama();
      else if (this.Son > -2) this.hata('bu satır hiçbir şey yapmıyor');
      return;
    }
    if (t < T.İŞ || t > T.YAZ) this.hata('bu satır anlaşılmadı');
    this.sonraki();
    if (t === T.EĞER) this.eğer();
    else if (t === T.DÖNGÜ) this.döngü();
    else if (t === T.DÖN) {
      if (this.deyimBitti()) this.sayı(0); else this.ifade();
      this.işle(K.DÖN, 0, 0);
      this.SonDön = this.Kod;
    } else if (t === T.YAZ) this.yazDeyimi();
    else if (t === T.İŞ) this.işTanımı();
    else if (t === T.SABİT) this.sabitTanımı();
    else if (this.Çık < 0) this.hata('yalnızca döngü içinde olur', s);
    else if (t === T.ÇIK) this.Çık = this.atla(K.GİT, 0, this.Çık);
    else this.Geç = this.atla(K.GİT, 0, this.Geç);
  }

  // Soldaki yere değer verir. Yer ya bir yerelin yazmacıdır ya da son komutun okuduğu yer; oraya
  // yazan komut, okuyanın bir fazlasıdır.
  atama() {
    const s = this.Ad, k = Komutu[this.Tür], ü = this.Üst;
    let y = this.Kd, w = 0;
    if (this.Son || !this.Kt) {
      const o = this.Son > 0 ? this.sözcük[this.Son] : 0;
      if ((o & 31) < K.OKU) { this.hata(s.tür ? 'değiştirilemez' : 'hiç değer almamış', s); return; }
      if ((o & 255) === K.GENELDEN) s.atandı = 1;
      w = (o & ~0xff00) + 1;
      y = ü;
      this.Y = ü;
      if (k) this.sözcük[this.Son] = o & ~0xff00 | this.geçici() << 8; else this.Kod--;
    }
    this.sonraki();
    this.ifade();
    if (k) this.birleştir(k, 1, y, ü);
    if (w) this.koy(w | this.yazmaca() << 8);
    else {
      this.yükle(y);
      if (y === this.N) this.yerelEkle(s);
    }
  }

  // İki noktadan sonra aynı satırda ya da altında daha içeriden yazılmış deyimler
  blok() {
    const n = this.N;
    this.derinleş();
    if (this.Tür !== T.SATIR || this.Satıriçi) {
      this.im(c(':'));
      this.Satıriçi++;
      this.deyimler();
      this.Satıriçi--;
      if (this.Tür === T.SATIR && !this.Satıriçi) this.sonraki();
    } else {
      this.sonraki();
      const g = this.BlokGirintisi;
      this.BlokGirintisi = this.Girinti;
      if (g >= this.BlokGirintisi) this.hata('burada daha içeriden başlayan bir satır bekleniyordu');
      this.satırlar();
      this.BlokGirintisi = g;
    }
    this.Derin--;
    this.yerelAt(n);
  }

  // Eldeki değer doğruysa (t = 1) ya da yanlışsa (t = 0) atlayan komutu z zincirine ekler.
  dallan(z, t) {
    if (this.Kt) {
      const o = this.Son > 0 ? this.sözcük[this.Son] : 0;
      if ((o & 0xff0000ff) === K.EŞİT + 128) { this.Kod--; this.Kd = o >>> 16 & 255; t ^= 1; }      // x == 0: tersine bak
      return this.atla(K.SIFIRSA + t, this.Kd, z);
    }
    return +!this.Kd === t ? z : this.atla(K.GİT, 0, z);
  }

  // Koşulu derler: "ve" ile "veya" değer üretmeden dallanır. Koşul tutmazsa atlayan komutların
  // zincirini döndürür.
  koşul() {
    let yanlış = 0, doğru = 0;
    for (;;) {
      this.Y = this.N; this.işlemler(4);
      const ö = Öncelik[this.Tür];
      if (ö === 2) { doğru = this.dallan(doğru, 1); this.buraya(yanlış); yanlış = 0; }
      else yanlış = this.dallan(yanlış, 0);
      if (ö < 2) break;
      this.sonraki();
    }
    this.buraya(doğru);
    return yanlış;
  }

  eğer() {
    let son = 0, j;
    for (;;) {
      j = this.koşul();
      this.blok();
      if (this.Tür !== T.YOKSA || this.Girinti !== this.BlokGirintisi) break;
      son = this.atla(K.GİT, 0, son);
      this.buraya(j);
      j = 0;
      this.sonraki();
      if (this.Tür !== T.EĞER) { this.blok(); break; }
      this.sonraki();
    }
    this.buraya(j);
    this.buraya(son);
  }

  sayaçlıMı() {
    let p = this.Yer;
    while (this.K[p] === 32) p++;
    return this.K[p] === 61 && this.K[p + 1] !== 61;
  }

  döngü() {
    const eskiÇık = this.Çık, eskiGeç = this.Geç, n = this.N;
    this.Çık = 0; this.Geç = 0;
    if (this.Tür === T.AD && this.sayaçlıMı()) {
      this.sonraki();
      this.yazmaç(n);
      this.atama();
      this.bekle(T.ARALIK, '".."');
      this.ifade();
      if (!this.küçükMü()) { this.yükle(this.N); this.yerelEkle(null); }
      const t = this.Kt, son = this.Kd;
      let adım = 1;
      if (this.Tür === T.ADIM) {
        this.sonraki();
        adım = this.sabitİfade();
        if (!adım) this.hata('adım 0 olamaz');
      }
      const ilk = this.atla(K.GİT, 0, 0), baş = this.etiket();
      this.blok();
      this.buraya(this.Geç);
      this.sayı(adım);
      this.işle(K.TOPLA, this.N, n);
      this.yükle(n);
      this.buraya(ilk);
      this.Kt = t; this.Kd = son;
      const geri = +(adım < 0);                               // ileri: i < son;  geri: değil (i <= son)
      this.işle(K.KÜÇÜK + geri, this.N, n);
      this.zincirle(this.atla(K.DOLUYSA - geri, this.N, 0), baş, 1);
    } else {
      const baş = this.etiket();
      if (this.Tür !== T.SATIR && this.Tür !== c(':')) this.Çık = this.koşul();
      this.blok();
      this.zincirle(this.atla(K.GİT, 0, this.Geç), baş, 1);
    }
    this.buraya(this.Çık);
    this.Çık = eskiÇık; this.Geç = eskiGeç;
    this.yerelAt(n);
  }

  // Tanımlanan adın simgesi. Alttaki sistemin aynı türden bir adı, bu programda daha anılmadıysa,
  // yeni bir simgeyle gölgelenir: sistemin kendisi eskisini kullanmayı sürdürür.
  yeniAd(s, tür) {
    if (!s.tür) return s;
    if (s.katman === this.katman || s.tür !== tür || s.anıldığı === this.katman) this.hata('zaten var', s);
    return this.yeniSimge(s.ad);
  }

  işTanımı() {
    let s = this.Ad;
    if (this.Derin) this.hata('işler yalnızca en dış girintide tanımlanır');
    this.bekle(T.AD, 'bir ad');
    if (this.büyükMü(s)) this.hata('küçük harfle başlamalı', s);
    s = this.yeniAd(s, S.İŞ);
    this.im(c('('));
    const n = this.N;
    this.YerelTaban = n; this.N = 0;                // en dıştaki yereller işin içinden görünmez
    const üstünden = this.atla(K.GİT, 0, 0);
    while (this.Tür === T.AD) {
      this.yerelEkle(this.Ad); this.sonraki();
      if (this.Tür !== c(',')) break;
      this.sonraki();
    }
    this.im(c(')'));
    if (s.değerSayısı >= 0 && s.değerSayısı !== this.N) {
      this.SözcükYeri = s.yer;                      // yanlış olan, önceki çağrıdır
      this.hata('başka sayıda değer ister', s);
    }
    const adres = this.etiket();
    this.zincirle(s.değer, adres, 0);
    s.tür = S.İŞ; s.değer = adres << 16 >> 16; s.değerSayısı = this.N;   // AL'ın yükleyeceği sayı
    this.blok();
    if (this.SonDön !== this.Kod || this.Etiket === this.Kod) this.sayıKomut(K.DÖN, 0, 0, 0);
    this.işler.push([s.ad, adres, this.Kod - 1]);
    this.YerelTaban = 0;
    this.yerelAt(n);
    this.buraya(üstünden);
  }

  sabitTanımı() {
    for (;;) {
      let s = this.Ad;
      this.bekle(T.AD, 'bir ad');
      if (!this.büyükMü(s)) this.hata('büyük harfle başlamalı', s);
      s = this.yeniAd(s, S.SABİT);
      this.im(c('='));
      const n = this.sabitİfade();
      s.tür = S.SABİT; s.değer = n;
      if (this.Tür !== c(',')) return;
      this.sonraki();
    }
  }

  // Eldeki değeri verilen adlı işe yazdırır.
  yazdır(ad) { this.yükle(this.N); this.çağır(this.simge(ad), 1, this.N); this.Y = this.N; }

  // yaz "metin {ifade} metin {ifade:biçim}", ifade, …   Sonda virgül varsa satır atlanmaz.
  yazDeyimi() {
    for (;;) {
      if (this.Tür === T.METİN) this.yazŞablonu(); else { this.ifade(); this.yazdır('yaz_sayı'); }
      if (this.Tür !== c(',')) { this.çağır(this.simge('satır'), 0, this.N); return; }
      this.sonraki();
      if (this.deyimBitti()) return;
    }
  }

  // Metindeki {ifade:biçim} parçalarını derler. İfade metnin dışına taşmasın diye kapanan tırnağın
  // yerine bu sırada 0 konur.
  yazŞablonu() {
    const M = this.K, son = this.Yer - 1;
    let p = this.SözcükYeri + 1;
    M[son] = 0;
    for (;;) {
      let q = p;
      while (M[q] && M[q] !== c('{')) q += M[q] === 92 ? 2 : 1;
      if (q > p) { this.sayı(this.metinKoy(p, q)); this.yazdır('yaz_metin'); }
      if (!M[q]) break;
      this.Yer = q + 1;
      this.sonraki();
      this.ifade();
      let ad = 'yaz_sayı';
      if (this.Tür === c(':')) { this.sonraki(); ad = 'yaz_' + this.Ad.ad; this.bekle(T.AD, 'bir ad'); }
      this.yazdır(ad);
      p = this.Yer;
      this.Yer = son;
      this.im(c('}'));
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
