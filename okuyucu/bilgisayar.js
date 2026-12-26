// Bilgisayar: makineyi sayfanın içinde yaşatır.
//
// Makine her karede EKRAN aygıtında durur; bir sonraki ekran tazelenmesinde yanıtlanıp yeniden
// yürütülür. Bir kareye sığmayan uzun işler kısa dilimlere bölünür, arada tarayıcı nefes alır:
// sayfa hiçbir zaman donmaz, DUR tuşu her zaman çalışır. Sayfa görünmezken makine de uyur ve
// uyuduğu süre saatinden düşülür.
import { EKRAN_ENİ, EKRAN_BOYU, SATIR_BAYTI, BELLEK_BOYU, BÜTÇE, EKRAN, DURDU, TARA } from '../js/makine.js';
import { metne } from '../js/harfler.js';
import { makineKur } from './makine-wasm.js';

const ADIM = 200_000;         // bir seferde yürütülen komut
const DİLİM = 9;              // tarayıcıya dönmeden en çok bu kadar milisaniye
const SABIR = 30_000;         // uyanan makineden bu kadar ms ses çıkmazsa beklenmez
const EN_KISA_KARE = 10;      // 120 Hz ekranlarda iki tazelenmede bir kare
const RESİM_BOYU = SATIR_BAYTI * EKRAN_BOYU;

// Tarayıcıya nefes aldırır (setTimeout burada en az 4 ms bekletirdi)
const nefes = () => new Promise((tamam) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); tamam(); };
  port2.postMessage(0);
});

export class Bilgisayar {
  // aygıtlar: ses, damla, tara, sakla, getir, klavye (hepsi seçimlik); biçimleri bu dosyanın
  // kur() işinde. durunca(günlük): makine durduğunda çağrılır.
  constructor(tuval, { wasm, aygıtlar = {}, durunca, boyanınca } = {}) {
    this.tuval = tuval;
    this.wasm = wasm;
    this.dış = aygıtlar;
    this.durunca = durunca;
    this.boyanınca = boyanınca;
    tuval.width = EKRAN_ENİ;
    tuval.height = EKRAN_BOYU;
    this.çizer = tuval.getContext('2d', { alpha: false });
    this.resim = this.çizer.createImageData(EKRAN_ENİ, EKRAN_BOYU);
    this.noktalar = new Uint32Array(this.resim.data.buffer);
    this.basılı = new Uint8Array(RESİM_BOYU);        // tuvalde şu anda duran resim
    this.renkler = [0xffffffff, 0xff000000];         // kâğıt, mürekkep (ABGR)
    this.kanal = new MessageChannel();
    this.kanal.port1.onmessage = () => this.#sürdür();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.#uyu();
      else if (this.çalışıyor) { this.#uyan(); this.#sürdür(); }
    });
  }

  async kur(veri) {
    this.duraklat();
    this.olaylar = [];
    this.günlük = [];
    this.adres = 0;
    // Kâğıttaki görüntünün içinden önce bir yazı, sonra derleyicinin kodu açılır; bellekte nereden
    // nereye konacakları görüntünün başında yazar (kaynak/tohum.kalem). açılan: ikisinin o ana
    // kadar açılmış bölümü, 0 … 1; bilinmiyorsa null
    const baştaki = veri.length > 28 ? new Int32Array(veri.slice(0, 28).buffer) : [];
    this.açılacak = [[baştaki[4], baştaki[5]], [0x38000, baştaki[6]]];
    this.açılan = this.açılacak.every(([baş, son]) => baş > 0 && son > baş && son <= BELLEK_BOYU) ? 0 : null;
    this.sordu = this.uyanık = false;
    this.basılı.fill(0);
    this.#hepsiniBoya();
    const D = this.dış, m = () => this.makine;
    this.makine = await makineKur(this.wasm, {
      ekran: (adres) => { this.adres = adres; },
      saat: (soru) => this.#saat(soru),
      olay: () => { this.sordu = true; return this.olaylar.shift() ?? 0; },
      ses: (yer, n) => D.ses?.(n > 0 ? m().sözcük.subarray(yer, yer + n) : null) ?? 0,
      damla: (x, y, çap) => D.damla?.(x, y, çap),
      tara: D.tara && ((adres, n) => {
        // Yanıt sonra gelir; o zamana kadar makine TARA durumunda bekler.
        const makine = this.makine;
        D.tara(n).then((yaprak) => {
          if (this.makine !== makine) return;
          const boy = Math.min(yaprak?.length ?? 0, n, BELLEK_BOYU - adres);
          if (boy > 0) makine.bayt.set(yaprak.subarray(0, boy), adres);
          makine.yanıtla(Math.max(0, boy));
          this.#sürdür();
        });
      }),
      sakla: (adres, n) => (D.sakla?.(m().bayt.slice(adres, adres + Math.max(0, n))) ? 1 : 0),
      getir: (adres, n) => {
        const b = D.getir?.();
        if (!b || n <= 0) return 0;
        const boy = Math.min(n, b.length, BELLEK_BOYU - adres);
        m().bayt.set(b.subarray(0, boy), adres);
        return boy;
      },
      klavye: (aç) => D.klavye?.(aç !== 0) ?? EKRAN_BOYU,
      günlük: (harf) => { if (this.günlük.push(harf) > 4000) this.günlük.splice(0, 2000); },
    });
    this.makine.aç(veri);
    this.doğum = performance.now();
    this.uyku = document.hidden ? this.doğum : 0;
  }

  // Makineyi ilk sayfasını gösterene kadar yürütür; sayfayı tuvale koymadan döndürür. Makine
  // olay sormaya başlayınca uyanmıştır. Kâğıttan uyanan bilgisayar önce kendini açar, bu sırada
  // dolan belleği ekranından akar; akıt denmişse tuvalden de akar. İlk sayfa küçük bir lekeyse
  // büyümesi durana kadar bakılır. iptal: AbortSignal
  async uyandır({ akıt = true, iptal } = {}) {
    const { makine } = this;
    let son = performance.now() + SABIR;
    for (let akan = 0, sayfa = 0, önceki = 0; sayfa < 60 && performance.now() < son;) {
      const d = this.#dilim();
      if (d === EKRAN) {
        const bölüm = this.sordu ? null : this.#açılanBölüm();
        son = performance.now() + SABIR;
        if (bölüm > this.açılan) {
          this.açılan = bölüm;
          if (akıt && this.adres > akan) { akan = this.adres; this.#boya(); }
        } else {
          const leke = this.mürekkep();
          if (this.sordu && (leke > 400 || (leke && leke === önceki))) break;
          önceki = leke;
          sayfa++;
        }
        makine.yanıtla(this.ms());
      } else if (d !== BÜTÇE) break;
      await nefes();
      if (iptal?.aborted || this.makine !== makine) return null;
    }
    this.uyanık = true;
    this.#uyu();
    return this.ekran();
  }

  // Bir şey açılırken ekran, belleğin dolan yerinin hemen ardına bakar.
  #açılanBölüm() {
    const uç = this.adres + RESİM_BOYU;
    let toplam = 0, biten = null;
    for (const [baş, son] of this.açılacak) {
      if (uç > baş && uç <= son) biten = toplam + uç - baş;
      toplam += son - baş;
    }
    return biten && biten / toplam;
  }

  // Sırası gelmiş sayfayı tuvale koyar.
  göster() { this.#boya(); }

  başlat() {
    if (this.çalışıyor) return;
    this.çalışıyor = true;
    if (!document.hidden) this.#uyan();
    this.#boya();
    this.#sürdür();
    this.tik ??= requestAnimationFrame(this.#tazelenme);
  }

  duraklat() {
    this.çalışıyor = false;
    this.#uyu();
    if (this.tik) cancelAnimationFrame(this.tik);
    this.tik = null;
  }

  // DUR tuşu: çalışan program kesilir, sistem İçindekiler'e döner.
  kes() {
    this.olaylar.length = 0;
    this.makine?.kes(1);
    this.#sürdür();
  }

  olay(tür, değer) {
    if (!this.uyanık) return;
    // Yetişemeyen makineye hareket yığılmaz; basmak ve bırakmak hiç atılmaz.
    if ((tür === 4 || tür === 6) && this.olaylar.length > 200) return;
    this.olaylar.push(tür << 24 | değer & 0xffffff);
  }

  ms() { return Math.floor((this.uyku || performance.now()) - this.doğum); }

  ekran() { return this.makine.bayt.subarray(this.adres, this.adres + RESİM_BOYU); }

  mürekkep() {
    const w = new Uint32Array(this.ekran().slice().buffer);
    let n = 0;
    for (let v of w) { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); n += Math.imul(v + (v >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; }
    return n;
  }

  renk(kâğıt, mürekkep) {
    this.renkler = [kâğıt, mürekkep];
    this.#hepsiniBoya();
  }

  günlükMetni() { return metne(this.günlük); }

  // ---------------------------------------------------------------- işleyiş

  #tazelenme = (t) => {
    this.tik = this.çalışıyor ? requestAnimationFrame(this.#tazelenme) : null;
    if (!this.çalışıyor || t - (this.sonKare ?? 0) < EN_KISA_KARE) return;
    if (this.makine.durum !== EKRAN) return;
    this.sonKare = t;
    this.makine.yanıtla(this.ms());
    this.#sürdür();
  };

  #dilim() {
    const son = performance.now() + DİLİM;
    let d;
    do d = this.makine.yürüt(ADIM); while (d === BÜTÇE && performance.now() < son);
    return d;
  }

  #sürdür() {
    if (!this.çalışıyor || document.hidden) return;
    const d = this.#dilim();
    if (d === BÜTÇE) this.kanal.port2.postMessage(0);
    else if (d === EKRAN) this.#boya();
    else if (d === DURDU) { this.duraklat(); this.durunca?.(this.günlükMetni()); }
  }

  // Makinenin saati yalnız makine çalışırken yürür.
  #uyu() { this.uyku ||= performance.now(); }
  #uyan() {
    if (this.uyku) this.doğum += performance.now() - this.uyku;
    this.uyku = 0;
  }

  #saat(soru) {
    if (soru === 0) return this.ms();
    const t = new Date();
    if (soru === 1) return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000);
    if (soru === 2) return ((t.getHours() * 60 + t.getMinutes()) * 60 + t.getSeconds()) * 1000 + t.getMilliseconds();
    return 0;
  }

  // ---------------------------------------------------------------- ekran

  #boya() {
    if (this.makine.durum !== EKRAN) return;
    const yeni = this.ekran();
    let değişti = false;
    for (let i = 0; i < RESİM_BOYU; i++) if (yeni[i] !== this.basılı[i]) { değişti = true; break; }
    if (!değişti) return;
    this.basılı.set(yeni);
    this.#hepsiniBoya();
    this.boyanınca?.();
  }

  #hepsiniBoya() {
    const [kâğıt, mürekkep] = this.renkler, { basılı, noktalar } = this;
    for (let y = 0, p = 0; y < EKRAN_BOYU; y++) {
      for (let i = y * SATIR_BAYTI, son = i + EKRAN_ENİ / 8; i < son; i++) {
        for (let b = basılı[i], k = 0; k < 8; k++, b >>= 1) noktalar[p++] = b & 1 ? mürekkep : kâğıt;
      }
    }
    this.çizer.putImageData(this.resim, 0, 0);
  }
}
