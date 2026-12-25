// Ekran klavyesi: bir hurufat kasası.
//
// Dizgicinin harfleri gözlere ayrılmış bir kasada durur; bu klavye de öyledir: ince mürekkep
// çizgileriyle ayrılmış gözler, basılınca siyaha döner. Harfler Türkçe Q düzenindedir ve
// sütunları masaüstü klavyesiyle birebir aynıdır. En üstteki dar sıra program yazanlar içindir:
// çıkış, sekme, denetim, en çok kullanılan işaretler ve oklar.
import { harfKodu } from '../js/harfler.js';
import { sözcük } from './diller.js';

// Göz: "harf" ya da [ad, kod, genişlik]. "\uE0xx" olanlar makinenin simgeleridir.
const SOL = '\ue001', SAĞ = '\ue002', YUKARI = '\ue003', AŞAĞI = '\ue004', SİL = '\ue00e', GİRİŞ = '\ue00f', ÜST = '\ue010';
const DAR_SIRA = [['çık', 27, 1.3], ['sek', 9, 1.3], ['ctrl', 'denetim', 1.5], '(', ')', '"', ':', '=', [SOL, 1], [YUKARI, 3], [AŞAĞI, 4], [SAĞ, 2], [AŞAĞI, 'indir', 1.3]];
const KATLAR = {
  harf: [
    [...'qwertyuıopğü'],
    [...'asdfghjklşi,'],
    [[ÜST, 'üst'], ...'zxcvbnmöç.', [SİL, 8]],
    [['#12', 'işaret', 2], "'", ['', 32, 6], '?', [GİRİŞ, 10, 2]],
  ],
  işaret: [
    [...'1234567890.,'],
    [...'+-*/%=<>!&|^'],
    [...'[]{}()#~;\\', ['@', 0], [SİL, 8]],
    [['abc', 'harf', 2], '_', ['', 32, 6], '?', [GİRİŞ, 10, 2]],
  ],
};
// Üst karakter tuşuyla: harfler büyür, işaretler masaüstü klavyesindeki eşlerine döner.
const ÜSTTEKİ = { ',': ';', '.': ':', "'": '"', '?': '!', i: 'İ', ı: 'I' };
// Basılı tutulunca: inceltme işareti
const UZUN = { a: 'â', i: 'î', u: 'û', A: 'Â', İ: 'Î', U: 'Û' };

const TEKRAR_BAŞI = 380, TEKRAR = 45, YİNELENEN = new Set([1, 2, 3, 4, 8]);

export class Klavye {
  // ver(tür, kod): olay; kapat(): okur klavyeyi indirdi
  constructor(kap, { ver, kapat }) {
    this.kap = kap;
    this.ver = ver;
    this.kat = 'harf';
    this.üst = 0;                 // 0 kapalı, 1 yalnız sıradaki harf, 2 kilitli
    this.denetim = false;
    this.parmaklar = new Map();
    this.kulak = document.createElement('div');
    this.kulak.className = 'kulak';
    this.kulak.hidden = true;
    this.kapat = kapat;
    this.kasa = document.createElement('div');
    this.kasa.className = 'kasa';
    kap.append(this.kasa, this.kulak);
    this.#diz();
    for (const [ad, iş] of [['pointerdown', this.#değdi], ['pointermove', this.#kaydı], ['pointerup', this.#kalktı], ['pointercancel', this.#kalktı]]) {
      this.kasa.addEventListener(ad, iş);
    }
    kap.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS: çift dokunuş büyütmesin, basılı tutmak seçim başlatmasın
    kap.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  // Dil değişince gözlerin okunuşları da değişir.
  tazele() { this.#diz(); }

  #diz() {
    const göz = (t) => {
      const [ad, kod] = Array.isArray(t) ? t : [t, 0], d = document.createElement('button');
      d.type = 'button';
      d.tabIndex = -1;
      d.className = 'göz';
      if (typeof kod === 'string') d.dataset.iş = kod;
      else if (kod) d.dataset.kod = kod;
      else d.dataset.harf = ad;
      if (kod && kod !== 32) d.classList.add('özel');
      if (ad.length > 2) d.classList.add('sözlü');
      const yüz = document.createElement(kod === 32 ? 'i' : 'span');
      yüz.textContent = ad;
      d.append(yüz);
      const okunuş = { 1: 'sol', 2: 'sağ', 3: 'yukarı', 4: 'aşağı', 8: 'geriSil', 9: 'sekme', 10: 'giriş', 27: 'çıkış', 32: 'boşluk', üst: 'üstKarakter', indir: 'indir' }[kod];
      if (okunuş) d.setAttribute('aria-label', sözcük(`tuş.${okunuş}`));
      return d;
    };
    this.kasa.replaceChildren(...[DAR_SIRA, ...KATLAR[this.kat]].map((s, i) => {
      const sıra = document.createElement('div');
      sıra.className = i ? 'sıra' : 'sıra dar';
      sıra.style.gridTemplateColumns = s.map((t) => `minmax(0, ${(Array.isArray(t) && t[2]) || 1}fr)`).join(' ');
      sıra.append(...s.map(göz));
      return sıra;
    }));
    this.gözler = [...this.kasa.querySelectorAll('.göz')];
    this.#harfleriTazele();
  }

  #harfi(d) {
    const h = d.dataset.harf;
    return this.üst ? ÜSTTEKİ[h] ?? h.toLocaleUpperCase('tr') : h;
  }

  #harfleriTazele() {
    for (const d of this.gözler) {
      if (d.dataset.harf) d.textContent = this.#harfi(d);
      if (d.dataset.iş === 'üst') { d.classList.toggle('açık', this.üst > 0); d.classList.toggle('kilitli', this.üst === 2); }
      if (d.dataset.iş === 'denetim') d.classList.toggle('açık', this.denetim);
    }
  }

  #değdi = (e) => {
    e.preventDefault();
    const d = e.target.closest('.göz');
    if (!d) return;
    this.kasa.setPointerCapture(e.pointerId);
    this.parmaklar.set(e.pointerId, this.#bas(d));
  };

  // Parmak kayarsa altındaki göze geçilir: komşu harfe basan, kaldırmadan düzeltebilir.
  #kaydı = (e) => {
    const p = this.parmaklar.get(e.pointerId);
    if (!p || p.iş) return;
    const k = p.göz.getBoundingClientRect(), pay = 9;
    if (e.clientX > k.left - pay && e.clientX < k.right + pay && e.clientY > k.top - pay && e.clientY < k.bottom + pay) return;
    this.#bırak(p);
    this.parmaklar.delete(e.pointerId);
  };

  #kalktı = (e) => {
    const p = this.parmaklar.get(e.pointerId);
    if (!p) return;
    this.parmaklar.delete(e.pointerId);
    this.#bırak(p);
  };

  #bas(d) {
    const p = { göz: d, iş: d.dataset.iş };
    d.classList.add('basılı');
    if (p.iş) { this.#işle(p.iş); return p; }
    const harf = d.dataset.harf && this.#harfi(d);
    p.kod = harf ? harfKodu(harf) : +d.dataset.kod;
    if (this.denetim && harf) {
      this.ver(7, harfKodu(harf.toLocaleLowerCase('tr')));
      this.denetim = false;
      p.kod = 0;
      this.#harfleriTazele();
      return p;
    }
    this.ver(1, p.kod);
    if (harf) this.#kulağıAç(d, harf);
    if (YİNELENEN.has(p.kod)) {
      const yinele = () => { this.ver(1, p.kod); p.saat = setTimeout(yinele, TEKRAR); };
      p.saat = setTimeout(yinele, TEKRAR_BAŞI);
    } else if (UZUN[harf]) {
      p.saat = setTimeout(() => {
        // Harf zaten yazıldı: geri silinip inceltmelisi konur.
        this.ver(2, p.kod);
        this.ver(1, 8); this.ver(2, 8);
        this.ver(1, p.kod = harfKodu(UZUN[harf]));
        this.#kulağıAç(d, UZUN[harf]);
      }, TEKRAR_BAŞI);
    }
    if (this.üst === 1 && harf) { this.üst = 0; this.#harfleriTazele(); }
    return p;
  }

  #bırak(p) {
    clearTimeout(p.saat);
    p.göz.classList.remove('basılı');
    this.kulak.hidden = true;
    if (p.kod) this.ver(2, p.kod);
  }

  #işle(iş) {
    if (iş === 'üst') {
      const t = performance.now();
      this.üst = this.üst === 1 && t - this.üstAnı < 350 ? 2 : this.üst ? 0 : 1;
      this.üstAnı = t;
    } else if (iş === 'denetim') this.denetim = !this.denetim;
    else if (iş === 'indir') { this.kapat(); return; }
    else { this.kat = iş; this.#diz(); return; }
    this.#harfleriTazele();
  }

  // Basılan harf parmağın altında kaybolmasın diye üstünde büyük bir damga belirir.
  #kulağıAç(d, harf) {
    const k = d.getBoundingClientRect(), a = this.kap.getBoundingClientRect();
    this.kulak.textContent = harf;
    this.kulak.hidden = false;
    const en = k.width * 1.5, x = Math.max(2, Math.min(a.width - en - 2, k.left - a.left + (k.width - en) / 2));
    Object.assign(this.kulak.style, { left: `${x}px`, width: `${en}px`, height: `${k.height}px`, top: `${k.top - a.top - k.height - 4}px` });
  }

  // Klavye kapanınca basılı kalan bir şey olmasın.
  bırak() {
    for (const p of this.parmaklar.values()) this.#bırak(p);
    this.parmaklar.clear();
    this.üst = 0;
    this.denetim = false;
    if (this.kat !== 'harf') { this.kat = 'harf'; this.#diz(); } else this.#harfleriTazele();
  }
}
