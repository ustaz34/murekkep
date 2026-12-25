// Okuma: kâğıdı bilgisayara dönüştüren ekran.
//
// İki işçi yan yana çalışır. "İzci" küçültülmüş kareye saniyede birkaç kez bakar, yaprakların
// yerini bulur; çerçeveler kâğıda böyle yapışır. "Çözücü" tam boy kareyi okur, çözdüğü öbekleri
// biriktirir. Çözülen her öbeğin noktaları yaprağın üstünde mürekkeplenir: okur, bilgisayarın
// kâğıttan emildiğini görür. Birkaç kare ya da fotoğraf birbirini tamamlar.
import { İşçi } from './isci.js';
import { Kamera, resimAl, dosyadanAl } from './kamera.js';
import { izdüşüm, uygula, dikdörtgen, matris } from './izdusum.js';
import { sözcük, sayı } from './diller.js';
import { hareketAz, renkler } from './olcu.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, yaprakYeri, yaprakKöşeleri } from './kagit.js';

const YETER_GÖZE = 1.9;        // göze başına bundan az piksel varsa okumaya değmez
const RAHAT_GÖZE = 2.15;       // bundan çoksa hızlı okuyuş yeter
const UNUTMA = 700;            // görünmeyen yaprağın çerçevesi bu kadar ms sonra silinir
const KÂĞIT = '#f7f2e7';       // fotoğraf kâğıdın karasında da ak kâğıtlı gösterilir
const ARAMA_ALANI = 2.6e6;     // yaprakların arandığı karenin pikselleri; uzaktaki gözler de seçilsin
const İZLEME_GÖZESİ = 1.4;     // bulunmuş yaprakları izlerken göze başına bu kadar piksel yeter

// Faresi olana, fotoğrafı sayfaya sürükleyebileceği bu sözlerle birlikte söylenir.
const SÜRÜKLE = new Set(['okuma.kameraYok', 'okuma.güvensiz', 'okuma.izinYok']);

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const orta = (k) => ({ x: (k[0].x + k[1].x + k[2].x + k[3].x) / 4, y: (k[0].y + k[1].y + k[2].y + k[3].y) / 4 });
const uzaklık = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const kenar = (k) => (uzaklık(k[0], k[1]) + uzaklık(k[1], k[2])) / 2;
const yaz = (r) => `rgb(${r.r} ${r.g} ${r.b})`;
const karıştır = (i) => (Math.imul(i ^ i >>> 7, 0x9e3779b1) >>> 16) / 65536;     // sıraya bağlı, rastgele görünen 0 … 1

// Okunmuş bir yaprağı küçük boyda, iki renkle boyar: n, "en" noktalık satırların dizisi.
function yaprağıBoya(n, en, { x0, y0, w, h }, küçük, oran, siyah) {
  if (oran > 0) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y0 + y) * en + x0 + x;
    if (karıştır(i) >= oran) continue;
    const v = küçük ? küçük.koyu[Math.floor(y * küçük.boy / h) * küçük.en + Math.floor(x * küçük.en / w)] : 128;
    if (v * 0.75 + 40 > 255 * karıştır(i * 7 + 3)) n[i] = siyah;
  }
}

// Bir yaprağın, fotoğrafın üstüne serilen mürekkebi
class Örtü {
  constructor(kap, m, n) {
    this.S = 28 * m + 5;
    this.T = 28 * n + 5;
    this.m = m;
    this.n = n;
    this.tuval = document.createElement('canvas');
    this.tuval.width = this.S;
    this.tuval.height = this.T;
    this.çizer = this.tuval.getContext('2d');
    kap.append(this.tuval);
    this.görünen = 0;             // canlandırmada ulaşılan pay
    this.hedef = 0;
  }

  yerleştir(köşeler) {
    this.H = izdüşüm(dikdörtgen(this.S, this.T), köşeler);
    this.tuval.style.transform = matris(this.H);
  }

  doldur(y) {
    this.y = y;
    this.hedef = y.çözülen / y.B;
  }

  // Çözülmüş gözeleri, görünen paya göre boyar; değişen bir şey kaldıysa true.
  canlandır(geçen) {
    if (!this.y || this.görünen >= this.hedef) return false;
    this.görünen = hareketAz() ? this.hedef : Math.min(this.hedef, this.görünen + geçen / 650);
    const { gözeler, küçük } = this.y, { S, T } = this, r = renkler();
    const resim = this.çizer.createImageData(S, T), p = new Uint32Array(resim.data.buffer);
    const ton = Array.from({ length: 16 }, (_, i) => {
      const k = 0.35 + 0.65 * i / 15, c = (a) => Math.round(r.kâğıt[a] + (r.mürekkep[a] - r.kâğıt[a]) * k);
      return (255 << 24 | c('b') << 16 | c('g') << 8 | c('r')) >>> 0;
    });
    // hedef payın gözeleri çözülmüştür; görünen/hedef kadarı şimdiden mürekkeplenir.
    const pay = this.hedef ? this.görünen / this.hedef : 0;
    for (let i = 0; i < p.length; i++) {
      const g = gözeler[i];
      if (!g || karıştır(i) >= pay) continue;
      if (g === 1) { p[i] = r.kâğıt.abgr; continue; }
      const x = i % S / 3 | 0, yy = i / S / 3 | 0;
      p[i] = ton[küçük && x < küçük.en && yy < küçük.boy ? küçük.koyu[yy * küçük.en + x] >> 4 : 12];
    }
    this.çizer.putImageData(resim, 0, 0);
    return true;
  }

  kaldır() { this.tuval.remove(); }
}

export class Okuma {
  // biçim: kâğıdın düzeni (kagit.js); boylar'daki yapraklar beklenir, başka boydakiler de okunur
  constructor(kap, işçiMetni, biçim) {
    const bul = (s) => kap.querySelector(s);
    Object.assign(this, {
      kap, biçim, boylar: biçim.boylar, vizör: bul('.vizör'), video: bul('video'), foto: bul('.foto'), yaprakKabı: bul('.yapraklar'),
      çizgiler: bul('.çizgiler'), özet: bul('.özet'), söz: bul('.söz'), dosya: bul('label input'), telefon: bul('.telefon'),
      izci: new İşçi(işçiMetni), çözücü: new İşçi(işçiMetni), kamera: new Kamera(bul('video')),
    });
    this.düğmeler = Object.fromEntries([...kap.querySelectorAll('[data-iş]')].map((d) => [d.dataset.iş, d]));
    this.düğmeler.vazgeç.addEventListener('click', () => this.vazgeç());
    this.düğmeler.hazır.addEventListener('click', () => { if (this.açık && !this.bitiyor) this.#bitir({ veri: this.hazır, levhalar: [] }); });
    // Sayfadan tam boy fotoğraf çekilemeyen telefonlarda (iPhone) telefonun kendi kamerası açılır.
    this.düğmeler.çek.addEventListener('click', () => { if (this.kamera.fotoğrafÇekebilir || !this.dokunmatik) this.çekilsin = true; else this.telefon.click(); });
    this.düğmeler.kamera.addEventListener('click', () => this.#kamerayıAç());
    this.düğmeler.ışık.addEventListener('click', async (e) => {
      this.yanan = await this.kamera.ışık(!this.yanan) && !this.yanan;
      e.currentTarget.setAttribute('aria-pressed', !!this.yanan);
    });
    this.dokunmatik = matchMedia('(pointer: coarse)').matches;
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.açık) { e.preventDefault(); this.vazgeç(); } });
    for (const d of [this.dosya, this.telefon]) d.addEventListener('change', () => { this.dosyalar([...d.files]); d.value = ''; });
    addEventListener('resize', () => { if (!kap.hidden) { this.#ölçüAl(); this.#tazele(); } });
    // Telefon yan çevrilince görüntünün eni boyu değişir.
    this.video.addEventListener('resize', () => {
      if (!this.kaynak?.canlı || !this.kamera.açık) return;
      Object.assign(this.kaynak, { en: this.kamera.en, boy: this.kamera.boy });
      this.#ölçüAl();
    });
    document.addEventListener('visibilitychange', () => { if (this.açık && this.kamera.açık && !document.hidden) this.video.play().catch(() => {}); });
  }

  get açık() { return !this.kap.hidden; }

  // Kâğıdı okutur. → { veri, levhalar } ya da vazgeçildiyse null.
  // tür 0: bilgisayar, 1: ek yaprak. dosyalar verilirse kamera açılmaz. hazır: kâğıdı olmayana
  // verilecek yaprağın baytları
  oku({ tür = 0, dosyalar = null, hazır = null } = {}) {
    this.tür = tür;
    this.hazır = hazır;
    this.düğmeler.hazır.hidden = !hazır;
    this.çerçeveler = [];
    this.ilerleme = null;
    this.okunan = new Map();
    this.kuyruk = [];
    this.bitiyor = false;
    this.kaynak = null;
    this.yaprakKabı.replaceChildren();
    this.kap.hidden = false;
    this.foto.hidden = true;
    this.#ölçüAl();
    this.#özetiÇiz();
    this.çözücü.sor({ iş: 'baştan', tür });
    this.#de('okuma.açılıyor');
    const söz = new Promise((bitti) => { this.bitti = bitti; });
    if (dosyalar) this.dosyalar(dosyalar); else this.#kamerayıAç();
    this.#canlandır(performance.now());
    this.düğmeler.vazgeç.focus({ preventScroll: true });
    return söz;
  }

  // ---------------------------------------------------------------- kamera

  async #kamerayıAç() {
    const { düğmeler, kamera } = this;
    düğmeler.kamera.hidden = true;
    this.#de('okuma.açılıyor');
    try {
      await kamera.aç();
    } catch (e) {
      if (e.message === 'geçti') return;
      this.kap.classList.add('kamerasız');
      düğmeler.çek.hidden = düğmeler.ışık.hidden = true;
      düğmeler.kamera.hidden = e.message === 'kameraYok' || e.message === 'güvensiz';
      this.#de(`okuma.${e.message}`);
      this.#ölçüAl();
      this.#tazele();
      return;
    }
    this.kap.classList.remove('kamerasız');
    this.foto.hidden = true;
    this.video.hidden = false;
    düğmeler.çek.hidden = false;
    düğmeler.ışık.hidden = !kamera.ışıklı;
    this.yanan = false;
    this.kaynak = { en: kamera.en, boy: kamera.boy, canlı: true };
    this.#ölçüAl();
    this.sonSöz = null;
    this.#yolGöster();
    this.#izle();
    this.#çöz();
  }

  // İzci: çerçeveleri kâğıda yapıştırır, uzaklığı ve titremeyi ölçer.
  async #izle() {
    const kaynak = this.kaynak;
    let baştan = true, arasın = true;
    this.göze = this.gözSayısı = this.gözAnı = 0;
    while (this.açık && this.kaynak === kaynak && !this.bitiyor) {
      const t = performance.now();
      if (document.hidden) { await bekle(300); continue; }
      const izlemeAlanı = kaynak.en * kaynak.boy * (İZLEME_GÖZESİ / this.göze) ** 2;
      const k = await this.kamera.kare(arasın || !this.göze ? ARAMA_ALANI : Math.max(3e5, Math.min(ARAMA_ALANI, izlemeAlanı))).catch(() => null);
      if (!k) { await bekle(200); continue; }
      const s = await this.izci.sor({ iş: 'izle', boylar: this.boylar, baştan, arasın, ...k }, [k.resim]);
      baştan = false;
      if (this.kaynak !== kaynak || this.bitiyor) return;
      if (!s.hata) { arasın = s.arasın; this.#izlendi(s, kaynak.en, t); }
      await bekle(Math.max(4, 33 - (performance.now() - t)));
    }
  }

  #izlendi({ dörtlüler, gözSayısı, göze }, oran, t) {
    // Bütün kareye bakılmayan karelerde az göz sayılır: son görülen çokluk bir süre geçerlidir.
    if (gözSayısı >= this.gözSayısı || t - this.gözAnı > 1500) Object.assign(this, { gözSayısı, gözAnı: t });
    this.göze = göze * oran;
    let kayma = 0, sayılan = 0;
    for (const d of dörtlüler) {
      const köşeler = d.köşeler.map(({ x, y }) => ({ x: x * oran, y: y * oran }));
      const ç = this.#eşle(köşeler);
      if (ç) {
        kayma += uzaklık(orta(ç.köşeler), orta(köşeler)) / Math.max(1, t - ç.an);
        sayılan++;
        // Yön bilinmez: izcinin köşe sırası, bilinen sıraya en yakın dönüşle hizalanır.
        ç.köşeler = hizala(köşeler, ç.köşeler);
        ç.an = t;
        ç.kaçan = 0;
      } else this.çerçeveler.push({ köşeler, m: d.m, n: d.n, an: t, kaçan: 0 });
    }
    this.kayma = sayılan ? kayma / sayılan : 0;              // kaynak pikseli / ms
    this.çerçeveler = this.çerçeveler.filter((ç) => t - ç.an < UNUTMA || ++ç.kaçan < 3 || (ç.örtü?.kaldır(), false));
    this.#tazele();
    this.#yolGöster();
  }

  #eşle(köşeler, liste = this.çerçeveler) {
    const o = orta(köşeler), sınır = kenar(köşeler) * 0.45;
    let en = null, uz = sınır;
    for (const ç of liste) { const u = uzaklık(orta(ç.köşeler), o); if (u < uz) { uz = u; en = ç; } }
    return en;
  }

  get uzak() { return this.göze < YETER_GÖZE; }
  get titrek() { return this.kayma * 12 > Math.max(1, this.göze * 0.6); }          // 12 ms: olağan poz süresi
  #okundu(ç) { return this.ilerleme?.yapraklar[ç.no]?.oran === 1; }
  #eksik() { const i = this.ilerleme; return i?.kunye ? i.kunye.D - i.yapraklar.filter((y) => y.oran === 1).length : 0; }

  // Beklenen boylar ve izcinin gördükleri. Başkasının değiştirip bastığı bir kâğıdın yaprakları
  // başka boyda olabilir; izci onları kenarlarındaki pullardan tanır, çözücüye söyler.
  #boyları(görülen) {
    const yeni = görülen.filter(({ m, n }) => m && !this.boylar.some(([a, b]) => Math.min(a, b) === Math.min(m, n) && Math.max(a, b) === Math.max(m, n)));
    return [...yeni.map(({ m, n }) => [m, n]), ...this.boylar];
  }

  // Çözücü: durulan anda tam boy bir kare alır, okur; yetmezse fotoğraf çeker.
  async #çöz() {
    const kaynak = this.kaynak, { kamera } = this;
    let sonÇekim = -1e9, sonOkuma = -1e9, boş = 0;
    this.seçemiyor = false;
    while (this.açık && this.kaynak === kaynak && !this.bitiyor) {
      const an = performance.now(), { uzak, titrek } = this;
      // Görünenlerin hepsi okunmuşsa ara sıra bakmak yeter: ekrandaki yapraklar sırayla değişir.
      const iş = !this.çerçeveler.length || this.çerçeveler.some((ç) => !this.#okundu(ç)) || an - sonOkuma > 700;
      if (document.hidden || !(this.çekilsin || (this.gözSayısı >= 3 && iş))) { await bekle(60); continue; }
      const fotoğraf = this.çekilsin || (kamera.fotoğrafÇekebilir && an - sonÇekim > 3500 && !titrek && (uzak ? this.göze > 0.7 : boş >= 3));
      if (!fotoğraf && (uzak || titrek)) { await bekle(60); continue; }
      let k;
      if (fotoğraf) {
        this.çekiyor = !this.çekilsin || kamera.fotoğrafÇekebilir;
        this.#yolGöster();
        k = await kamera.çek().catch(() => null);
        this.çekilsin = this.çekiyor = false;
        sonÇekim = performance.now();
        boş = 0;
      } else k = await kamera.kare().catch(() => null);
      sonOkuma = performance.now();
      if (!k) { await bekle(200); continue; }
      const oAnki = this.çerçeveler.map((ç) => ({ ç, köşeler: ç.köşeler }));
      const önce = this.ilerleme?.oran ?? 0;
      const yerleştir = fotoğraf && k.öğe ? null : kaynak.en / k.en;
      const s = await this.çözücü.sor({ iş: 'oku', canlı: !fotoğraf && this.göze > RAHAT_GÖZE, boylar: this.#boyları(this.çerçeveler), resim: k.resim, en: k.en, boy: k.boy }, [k.resim],
        (ara) => { if (this.kaynak === kaynak && !this.bitiyor) this.#çözüldü(ara, yerleştir, oAnki); });
      if (this.kaynak !== kaynak || this.bitiyor) return;
      if (s.hata) { await bekle(300); continue; }
      // Fotoğrafın boyu ve kırpılışı görüntününkinden başka olabilir; yalnız kareler eşlenir.
      this.#çözüldü(s, yerleştir, oAnki);
      boş = (this.ilerleme?.oran ?? 0) > önce ? 0 : boş + 1;
      this.seçemiyor = boş >= 4 && this.çerçeveler.some((ç) => ç.no === undefined);
    }
  }

  #çözüldü({ yapraklar, ilerleme, veri }, oran, oAnki = []) {
    const t = performance.now();
    this.ilerleme = ilerleme;
    this.yabancı = yapraklar.find((y) => y.künye && !y.uygun)?.künye ?? null;
    if (ilerleme.oran > 0) this.yabancı = null;
    for (const y of yapraklar) {
      if (y.no === undefined || !y.uygun) continue;
      this.okunan.set(y.no, y);
      let ç = this.çerçeveler.find((b) => b.no === y.no);
      if (oran) {
        const köşeler = y.köşeler.map((p) => ({ x: p.x * oran, y: p.y * oran }));
        const eski = this.#eşle(köşeler, oAnki);
        const bulunan = eski && this.çerçeveler.includes(eski.ç) ? eski.ç : this.#eşle(köşeler);
        if (bulunan && bulunan !== ç) {
          // Çerçeve artık kim olduğunu biliyor; köşelerini de asıl sırasına çevir.
          if (bulunan.örtü) { bulunan.örtü.kaldır(); bulunan.örtü = null; }
          if (ç) { bulunan.örtü = ç.örtü; ç.örtü = null; ç.no = undefined; }
          ç = bulunan;
        }
        if (!ç) this.çerçeveler.push(ç = { köşeler, an: t, kaçan: 0 });
        ç.köşeler = eski && eski.ç === ç ? hizala(ç.köşeler, köşeler) : t - ç.an > 150 ? köşeler : hizala(ç.köşeler, köşeler);
        ç.an = Math.max(ç.an, t - 200);
        ç.kaçan = 0;
      }
      if (!ç) continue;
      Object.assign(ç, { no: y.no, m: y.m, n: y.n });
      ç.örtü ??= new Örtü(this.yaprakKabı, y.m, y.n);
      ç.örtü.doldur(y);
    }
    this.#özetiÇiz();
    this.#tazele();
    if (veri) this.#tamamlandı(veri); else this.#yolGöster();
  }

  // ---------------------------------------------------------------- fotoğraflar

  // Seçilen, bırakılan ya da yapıştırılan dosyalar sırayla okunur.
  async dosyalar(dosyalar) {
    if (!dosyalar.length) return;
    this.kuyruk.push(...dosyalar);
    if (this.okunuyor) return;
    this.okunuyor = true;
    this.kamera.kapat();
    this.kap.classList.add('kamerasız');
    this.video.hidden = true;
    this.düğmeler.çek.hidden = this.düğmeler.ışık.hidden = true;
    let hata = null, bulundu = false, okundu = false, küçük = false;
    while (this.kuyruk.length && this.açık && !this.bitiyor) {
      const dosya = this.kuyruk.shift();
      for (const ç of this.çerçeveler) ç.örtü?.kaldır();
      this.çerçeveler = [];
      this.kaynak = null;
      this.foto.hidden = true;
      this.#de('okuma.bakıyor');
      this.#ölçüAl();
      this.#tazele();
      let k;
      try { k = await dosyadanAl(dosya); } catch (e) { hata = `okuma.${e.message}`; continue; }
      if (!this.açık) break;
      this.kaynak = { en: k.en, boy: k.boy };
      this.#fotoğrafıGöster(k.öğe, k.en, k.boy);
      this.kap.classList.add('bakıyor');
      const ufak = await resimAl(k.öğe, k.en, k.boy, ARAMA_ALANI), önce = this.ilerleme?.oran ?? 0;
      const izci = this.izci.sor({ iş: 'izle', boylar: this.boylar, baştan: true, arasın: true, ...ufak }, [ufak.resim]).then((s) => {
        if (s.hata) return [];
        if (this.kaynak && !this.çerçeveler.length) {
          this.çerçeveler = s.dörtlüler.map((d) => ({ ...d, köşeler: d.köşeler.map((p) => ({ x: p.x * k.en, y: p.y * k.en })), an: Infinity }));
          this.#tazele();
        }
        return s.dörtlüler;
      });
      const çöz = ({ resim, en, boy }, boylar) => this.çözücü.sor({ iş: 'oku', canlı: false, boylar, resim, en, boy }, [resim],
        (ara) => { if (this.kaynak && !this.bitiyor) this.#çözüldü(ara, 1); });
      let s = await çöz(k, this.boylar);
      const boylar = this.#boyları(await izci);
      if (!s.hata && !s.yapraklar.some((y) => y.künye) && boylar.length > this.boylar.length) s = await çöz(await resimAl(k.öğe, k.en, k.boy), boylar);
      this.kap.classList.remove('bakıyor');
      if (s.hata) { hata = 'okuma.bozuk'; continue; }
      this.#çözüldü(s, 1);
      okundu ||= s.ilerleme.oran > önce || s.yapraklar.some((y) => y.B && y.çözülen === y.B);
      bulundu ||= this.çerçeveler.length > 0;
      küçük ||= this.çerçeveler.some((ç) => kenar(ç.köşeler) / (14 * (ç.m + ç.n) + 5) < YETER_GÖZE);
      for (const ç of this.çerçeveler) ç.an = Infinity;
      if (this.bitiyor) break;
      await bekle(this.kuyruk.length ? 700 : 0);
    }
    this.okunuyor = false;
    if (this.bitiyor || !this.açık) return;
    this.düğmeler.kamera.hidden = !navigator.mediaDevices?.getUserMedia;
    const sonuç = okundu ? 'yetmedi' : küçük ? 'küçük' : bulundu ? 'seçemedim' : 'bulunamadı';
    this.#de(this.yabancı ? this.#yabancıSözü() : hata ?? `okuma.${sonuç}`, { n: sayı(this.#eksik()) });
  }

  #fotoğrafıGöster(öğe, en, boy) {
    const { foto } = this;
    this.#ölçüAl();
    const d = devicePixelRatio || 1, { s } = this.yer;
    foto.width = Math.round(en * s * d);
    foto.height = Math.round(boy * s * d);
    // İki renkli bir baskı gibi: önce renkleri alınır, sonra kâğıt rengiyle çarpılır.
    const ç = foto.getContext('2d');
    ç.drawImage(öğe, 0, 0, foto.width, foto.height);
    for (const [işlem, renk] of [['saturation', '#000'], ['multiply', KÂĞIT]]) {
      ç.globalCompositeOperation = işlem;
      ç.fillStyle = renk;
      ç.fillRect(0, 0, foto.width, foto.height);
    }
    Object.assign(foto.style, { left: `${this.yer.x}px`, top: `${this.yer.y}px`, width: `${en * s}px`, height: `${boy * s}px` });
    foto.hidden = false;
  }

  // ---------------------------------------------------------------- görünüş

  // Kaynak pikselinin vizördeki yeri: canlı görüntü vizörü doldurur, fotoğraf içine sığar.
  #ölçüAl() {
    const W = this.vizör.clientWidth, H = this.vizör.clientHeight, { kaynak } = this, d = devicePixelRatio || 1;
    this.çizgiler.width = Math.round(W * d);
    this.çizgiler.height = Math.round(H * d);
    if (!kaynak) return;
    const s = (kaynak.canlı ? Math.max : Math.min)(W / kaynak.en, H / kaynak.boy);
    this.yer = { s, x: (W - kaynak.en * s) / 2, y: (H - kaynak.boy * s) / 2 };
  }

  #ekranda(köşeler) { const { s, x, y } = this.yer; return köşeler.map((p) => ({ x: p.x * s + x, y: p.y * s + y })); }

  // Elde görüntü yokken vizörde, aranan kâğıdın kalıbı durur: dört yaprak, köşelerinde gözleri.
  // Okunmuş yapraklar kalıpta doludur.
  #kalıbıÇiz(ç, d, r) {
    const { width: W, height: H } = this.çizgiler, { biçim } = this, tek = this.tür === 1;
    const boy = Math.round(Math.min(0.8 * H, 0.62 * W * KÂĞIT_BOYU / KÂĞIT_ENİ, 520 * d)), en = Math.round(boy * KÂĞIT_ENİ / KÂĞIT_BOYU);
    const x0 = W - en >> 1, y0 = (H - boy >> 1) - Math.round(3 * d), s = en / KÂĞIT_ENİ, çizgi = Math.max(1, Math.round(1.5 * d));
    const resim = ç.createImageData(en, boy), n = new Uint32Array(resim.data.buffer).fill(r.kâğıt.abgr);
    const S = 28 * biçim.m + 5, T = 28 * biçim.n + 5, gözler = [], pul = Math.max(1, Math.round(1.2 * d));
    for (let no = 0; no < (tek ? 1 : 4); no++) {
      const [gx, gy] = yaprakYeri(biçim, no), w = Math.round(S * biçim.göze * s), h = Math.round(T * biçim.göze * s);
      const x = tek ? en - w >> 1 : Math.round((biçim.sol + gx * biçim.göze) * s), y = tek ? boy - h >> 1 : Math.round((biçim.üst + gy * biçim.göze) * s);
      const örtü = this.çerçeveler.find((b) => b.no === no)?.örtü, oran = Math.min(this.ilerleme?.yapraklar[no]?.oran ?? 0, örtü ? örtü.görünen : 1);
      yaprağıBoya(n, en, { x0: x, y0: y, w, h }, this.okunan.get(no)?.küçük, oran, r.mürekkep.abgr);
      if (!oran) for (let j = 0; j <= biçim.n; j++) for (let i = 0; i <= biçim.m; i++) {
        const a = x + Math.round((2.5 + 28 * i) * w / S - pul / 2), b = y + Math.round((2.5 + 28 * j) * h / T - pul / 2);
        for (let k = 0; k < pul; k++) n.fill(r.mürekkep.abgr, (b + k) * en + a, (b + k) * en + a + pul);
      }
      for (const b of [0, 1]) for (const a of [0, 1]) gözler.push([x + (a ? w - 6.5 * d : 6.5 * d), y + (b ? h - 6.5 * d : 6.5 * d)]);
    }
    ç.setTransform(1, 0, 0, 1, 0, 0);
    ç.fillStyle = yaz(r.mürekkep);
    const gölge = Math.round(7 * d), kat = Math.max(1, Math.round(d));
    for (let b = 0; b * kat < boy; b++) for (let a = b & 1; a * kat < en; a += 2) ç.fillRect(x0 + gölge + a * kat, y0 + gölge + b * kat, kat, kat);
    ç.fillRect(x0 - çizgi, y0 - çizgi, en + 2 * çizgi, boy + 2 * çizgi);
    ç.putImageData(resim, x0, y0);
    for (const [x, y] of gözler) {
      for (const [yarıçap, renk] of [[7.5, r.kâğıt], [6, r.mürekkep], [4.3, r.kâğıt], [2.4, r.mürekkep]]) {
        ç.fillStyle = yaz(renk);
        ç.beginPath();
        ç.arc(x0 + x, y0 + y, yarıçap * d, 0, 7);
        ç.fill();
      }
    }
  }

  #tazele() {
    const ç2 = this.çizgiler.getContext('2d'), d = devicePixelRatio || 1, r = renkler();
    ç2.setTransform(d, 0, 0, d, 0, 0);
    ç2.clearRect(0, 0, this.çizgiler.width, this.çizgiler.height);
    if (!this.kaynak) { if (this.kap.classList.contains('kamerasız')) this.#kalıbıÇiz(ç2, d, r); return; }
    for (const ç of this.çerçeveler) {
      const k = this.#ekranda(ç.köşeler);
      ç.örtü?.yerleştir(k);
      // Baskı ustasının kesim çizgileri gibi: köşelerden dışarı taşan ince imler
      const pay = Math.min(22, kenar(k) * 0.14);
      const H = izdüşüm(dikdörtgen(1, 1), k), b = pay / kenar(k);
      const çiz = (en, renk) => {
        ç2.lineWidth = en;
        ç2.strokeStyle = renk;
        ç2.beginPath();
        for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const o = 0.012, X = x ? 1 + o : -o, Y = y ? 1 + o : -o, sx = x ? -1 : 1, sy = y ? -1 : 1;
          const [p, q, w] = [uygula(H, X + sx * b * 1.33, Y), uygula(H, X, Y), uygula(H, X, Y + sy * b)];
          ç2.moveTo(p.x, p.y); ç2.lineTo(q.x, q.y); ç2.lineTo(w.x, w.y);
        }
        ç2.stroke();
      };
      çiz(5, yaz(r.kâğıt));
      çiz(2, yaz(r.mürekkep));
    }
  }

  #canlandır = (t) => {
    if (!this.açık) return;
    const geçen = Math.min(60, t - (this.önceki ?? t));
    this.önceki = t;
    let sürüyor = false;
    for (const ç of this.çerçeveler) sürüyor = ç.örtü?.canlandır(geçen) || sürüyor;
    this.dolma = Math.min(this.ilerleme?.oran ? 1 : 0, (this.dolma ?? 0) + geçen / 650);
    if (sürüyor) this.#özetiÇiz();
    this.boyanıyor = sürüyor;
    requestAnimationFrame(this.#canlandır);
  };

  // Tezgâhtaki küçük kâğıt: hangi yaprağın ne kadarı okundu
  #özetiÇiz() {
    const { özet, ilerleme } = this, d = devicePixelRatio || 1, r = renkler();
    const adet = ilerleme?.yapraklar.length || (this.tür ? 1 : 4);
    const sütun = adet === 1 ? 1 : adet <= 4 ? 2 : Math.ceil(Math.sqrt(adet * 1.3)), sıra = Math.ceil(adet / sütun);
    const boy = Math.floor(özet.clientHeight * d) || 1, çizgi = Math.max(1, Math.round(d)), ara = 3 * çizgi;
    const h = Math.floor((boy - ara * (sıra - 1)) / sıra), w = Math.round(h * 341 / 453);
    özet.width = w * sütun + ara * (sütun - 1);
    özet.height = boy;
    özet.style.width = `${özet.width / d}px`;
    const ç = özet.getContext('2d'), resim = ç.createImageData(özet.width, boy), p = new Uint32Array(resim.data.buffer);
    for (let no = 0; no < adet; no++) {
      const x0 = no % sütun * (w + ara), y0 = Math.floor(no / sütun) * (h + ara);
      const örtü = this.çerçeveler.find((b) => b.no === no)?.örtü;
      const oran = Math.min(ilerleme?.yapraklar[no]?.oran ?? 0, örtü ? örtü.görünen : 1);
      yaprağıBoya(p, özet.width, { x0, y0, w, h }, this.okunan.get(no)?.küçük, oran, r.mürekkep.abgr);
      for (let k = 0; k < çizgi; k++) {
        for (let x = 0; x < w; x++) p[(y0 + k) * özet.width + x0 + x] = p[(y0 + h - 1 - k) * özet.width + x0 + x] = r.mürekkep.abgr;
        for (let y = 0; y < h; y++) p[(y0 + y) * özet.width + x0 + k] = p[(y0 + y) * özet.width + x0 + w - 1 - k] = r.mürekkep.abgr;
      }
    }
    ç.putImageData(resim, 0, 0);
    özet.setAttribute('aria-label', (ilerleme?.yapraklar ?? []).map((y) => sözcük('yer.durum', { n: y.no + 1, yüzde: Math.round(100 * y.oran) })).join(', ') || sözcük('okuma.başlık'));
  }

  // ---------------------------------------------------------------- sözler

  #de(ad, değerler) {
    const s = sözcük(ad, değerler) + (this.dokunmatik || !SÜRÜKLE.has(ad) ? '' : ` ${sözcük('okuma.sürükle')}`);
    if (this.söz.textContent !== s) this.söz.textContent = s;
  }

  #yabancıSözü() { return this.tür ? 'okuma.bilgisayar' : 'okuma.başkaTür'; }

  // Tek bir söz: okurun şimdi yapacağı şey. Söz, göz alacak kadar durur; sık sık değişmez.
  #yolGöster() {
    if (this.bitiyor || !this.kaynak?.canlı) return;
    const i = this.ilerleme, t = performance.now();
    let ad, d = {};
    if (this.çekiyor) ad = 'okuma.çekiliyor';
    else if (this.yabancı) ad = this.#yabancıSözü();
    else if (this.göze && this.uzak) ad = 'okuma.yaklaş';
    else if (this.seçemiyor) ad = 'okuma.seçemiyor';
    else if (this.çerçeveler.some((ç) => ç.no === undefined)) ad = this.titrek ? 'okuma.netleş' : 'okuma.sabit';
    else if (i?.oran > 0) {
      const yarım = this.çerçeveler.find((ç) => !this.#okundu(ç)), eksik = this.#eksik();
      if (yarım) { ad = 'okuma.sürüyor'; d = { yer: this.#yerAdı(yarım.no) }; }
      else if (eksik > 1) { ad = 'okuma.eksikler'; d = { n: sayı(eksik) }; }
      else ad = 'okuma.birDaha';
    } else ad = this.gözSayısı >= 3 ? 'okuma.yaklaş' : this.tür ? 'okuma.ekAra' : this.#tekTek() ? 'okuma.araTek' : 'okuma.ara';
    if (ad === this.sonSöz && this.sonYer === d.yer && ad !== 'okuma.eksikler') return;
    if (t - (this.sözAnı ?? 0) < 900 && ad !== 'okuma.çekiliyor') return;
    this.sözAnı = t;
    this.sonSöz = ad;
    this.sonYer = d.yer;
    this.#de(ad, d);
  }

  // Kâğıdın tamamı kadraja sığınca gözeler okunamayacak kadar küçük mü kalır?
  #tekTek() { return !this.kamera.fotoğrafÇekebilir && Math.min(this.kaynak.en, this.kaynak.boy) < 900 * YETER_GÖZE; }

  #yerAdı(no) {
    return (this.ilerleme?.yapraklar.length ?? 4) === 4 ? sözcük(`yer.${no}`) : sözcük('yer.n', { n: no + 1 });
  }

  // ---------------------------------------------------------------- bitiş

  async #tamamlandı(veri) {
    this.bitiyor = true;
    this.#de('okuma.bitti');
    // Son kare donar; görünen yapraklar bütünüyle mürekkeplenir.
    if (this.kamera.açık) {
      this.#fotoğrafıGöster(this.video, this.kaynak.en, this.kaynak.boy);
      this.kamera.kapat();
      this.video.hidden = true;
    }
    this.çerçeveler = this.çerçeveler.filter((ç) => ç.örtü);
    this.#tazele();
    if (!hareketAz()) {
      const dolsun = async () => {
        const { yapraklar = [] } = await this.çözücü.sor({ iş: 'kalanlar', biçim: this.biçim });
        for (const y of yapraklar) this.#kendiDolar(y);
        while (this.çerçeveler.some(({ örtü }) => örtü.görünen < örtü.hedef)) await bekle(30);
      };
      await Promise.race([Promise.all([bekle(750), dolsun()]), bekle(2500)]);
    }
    for (const { örtü } of this.çerçeveler) örtü.canlandır(1e6);
    // Geçişe verilecek levhalar: görünen yapraklar fotoğraftaki yerlerinden, ötekiler
    // tezgâhtaki küçük kâğıttan havalanır.
    const v = this.vizör.getBoundingClientRect(), ö = this.özet.getBoundingClientRect(), levhalar = [];
    for (const [no, y] of this.okunan) {
      const ç = this.çerçeveler.find((b) => b.no === no), S = 28 * y.m + 5, T = 28 * y.n + 5;
      let tuval = ç?.örtü?.tuval, nereden = ç && this.#ekranda(ç.köşeler).map((p) => ({ x: p.x + v.left, y: p.y + v.top }));
      if (!tuval) {
        const örtü = new Örtü(document.createElement('div'), y.m, y.n), x = ö.left + (no & 1) * ö.width / 2, yy = ö.top + (no >> 1) * ö.height / 2;
        örtü.doldur(y);
        örtü.canlandır(1e6);
        tuval = örtü.tuval;
        nereden = dikdörtgen(ö.width / 2, ö.height / 2).map(([a, b]) => ({ x: x + a, y: yy + b }));
      }
      levhalar.push({ no, m: y.m, n: y.n, S, T, tuval, nereden, gözeler: y.gözeler, küçük: y.küçük });
    }
    this.#bitir({ veri, levhalar });
  }

  // Okunmayan yaprak ötekilerden çıkarıldı: fotoğraftaki yerinde kendi kendine mürekkeplenir. Yeri
  // görülmemişse onu, yanındaki yaprakla altındaki (ya da üstündeki) yaprağın dış kenarları söyler.
  #kendiDolar(y) {
    const bul = (no) => this.çerçeveler.find((ç) => ç.no === no), komşular = [bul(y.no ^ 1), bul(y.no ^ 2)];
    this.okunan.set(y.no, y);
    this.ilerleme.yapraklar[y.no].oran = 1;
    if (!bul(y.no) && komşular.every(Boolean)) {
      const kâğıtta = (no) => yaprakKöşeleri(this.biçim, no).map((k) => [k.x, k.y]);
      const çiftler = komşular.flatMap(({ no, köşeler }) => (no & 1 ? [1, 2] : [0, 3]).map((i) => [kâğıtta(no)[i], köşeler[i]]));
      const H = izdüşüm(çiftler.map((ç) => ç[0]), çiftler.map((ç) => ç[1])), köşeler = kâğıtta(y.no).map((k) => uygula(H, ...k));
      this.çerçeveler.push({ no: y.no, m: y.m, n: y.n, köşeler, an: Infinity, kaçan: 0, örtü: new Örtü(this.yaprakKabı, y.m, y.n) });
      this.#tazele();
    }
    bul(y.no)?.örtü.doldur(y);
    this.#özetiÇiz();
  }

  vazgeç() { if (this.açık && !this.bitiyor) this.#bitir(null); }

  #bitir(sonuç) {
    this.bitiyor = true;
    this.kamera.kapat();
    this.kaynak = null;
    this.bitti(sonuç);
  }

  // Geçiş canlandırması örtüleri devraldıktan sonra çağrılır.
  kapat() {
    this.kap.hidden = true;
    this.foto.width = 0;
    this.yaprakKabı.replaceChildren();
    this.çerçeveler = [];
    // Çözücü çok bellek tutar; sıradaki okumada yeniden başlar.
    this.izci.bitir();
    this.çözücü.bitir();
  }
}

// Köşe sırasını (dört dönüş ve aynaları) örneğe en yakın olana çevirir.
function hizala(köşeler, örnek) {
  let en = köşeler, uz = Infinity;
  for (const ters of [0, 1]) {
    const a = ters ? [köşeler[1], köşeler[0], köşeler[3], köşeler[2]] : köşeler;
    for (let d = 0; d < 4; d++) {
      const b = a.map((_, i) => a[(i + d) % 4]), o = orta(b), p = orta(örnek);
      const u = b.reduce((t, k, i) => t + Math.hypot(k.x - o.x - örnek[i].x + p.x, k.y - o.y - örnek[i].y + p.y), 0);
      if (u < uz) { uz = u; en = b; }
    }
  }
  return en;
}
