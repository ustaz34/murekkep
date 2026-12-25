// Kapak: kâğıdı tanıtan sayfa. Başlığı hattat yazar, kâğıdı matbaa basar, büyüteç gezinir.
import { hareketAz, renkler } from './olcu.js';
import { kalemiAç, düzenle, Yazı } from './hattat.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, kâğıdıÇiz } from './kagit.js';
import { dilDeğiştir, sözcük, sayı, süslü } from './diller.js';

const BASKI_SÜRESİ = 1100, YAZI_SÜRESİ = 1900;
const BÜYÜTEÇ = 152, YAKINLIK = 3.1;          // büyütecin eni ve bir gözenin içindeki boyu (CSS pikseli)

export class Kapak {
  // gömülü: { hat, biçim, üstlük, bölümler }; veri(): gömülü bilgisayarın baytları; işler: düğmelerin işleri
  constructor(kap, { gömülü, veri, işçi, işler }) {
    const bul = (s) => kap.querySelector(s);
    Object.assign(this, { kap, gömülü, veri, işçi, a4: bul('.a4'), tuval: bul('.baskı'), mercek: bul('.büyüteç'), başlık: bul('h1 canvas') });
    kalemiAç(gömülü.hat);
    this.yakından = bul('.yakından');
    this.#listeleriDiz();
    bul('[data-iş="dil"]').addEventListener('click', () => { dilDeğiştir(); this.#listeleriDiz(); this.#başlığıYaz(true); });
    for (const ad of ['oku', 'dene', 'sürdür', 'sonuncu']) bul(`[data-iş="${ad}"]`).addEventListener('click', işler[ad]);
    this.sonuncu = bul('[data-iş="sonuncu"]');
    this.#büyüteciKur();
    let saat = 0;
    addEventListener('resize', () => { clearTimeout(saat); saat = setTimeout(() => { if (this.açık) this.tazele(); }, 120); });
  }

  get açık() { return !this.kap.hidden; }

  göster(ilk) {
    this.kap.hidden = false;
    this.kap.inert = false;
    this.kap.classList.remove('soluyor');
    this.#başlığıYaz(!ilk || hareketAz());
    this.#bas(ilk && !hareketAz());
  }

  gizle() { this.kap.hidden = true; if (this.yazı) this.yazı.iptal = true; }

  tazele() { this.#başlığıYaz(true); this.#bas(false); }

  // ---------------------------------------------------------------- yazılar

  #listeleriDiz() {
    const öğe = (ad, ...içi) => { const o = document.createElement(ad); o.append(...içi); return o; };
    const diz = {
      içindekiler: (l) => this.gömülü.bölümler.map(([ad, ne]) => { const d = öğe('div', öğe('dt', ad), öğe('i'), öğe('dd', l[ad] ?? ne)); d.firstChild.lang = 'tr'; return d; }),
      nasıl: (l) => l.map((s) => öğe('li', süslü(s))),
      dipnot: (l) => l.map((s) => öğe('li', s)),
      sözlük: (l) => l.flatMap(([tür, anlam], i) => [öğe('i', `(${tür}) `), `${i + 1}. ${anlam} `]),
    };
    for (const o of this.kap.querySelectorAll('[data-liste]')) o.replaceChildren(...diz[o.dataset.liste](sözcük(o.dataset.liste)));
    this.#sayıyıYaz();
  }

  #sayıyıYaz() { this.yakından.textContent = this.adet ? sözcük('kapak.yakından', { n: sayı(this.adet) }) : ''; }

  #başlığıYaz(hemen) {
    if (this.yazı) this.yazı.iptal = true;
    const d = devicePixelRatio || 1, kutu = this.başlık.parentElement, geniş = innerWidth >= 700 && innerHeight > 500;
    const bölüşler = sözcük('kapak.bölüşler').split('\n').map((s) => s.split('|'));
    const düzen = düzenle(bölüşler, Math.floor(kutu.clientWidth * d), Math.round((geniş ? 64 : 40) * d), Math.round(innerHeight * (geniş ? 0.5 : 0.36) * d));
    this.yazı = new Yazı(this.başlık, düzen, renkler().mürekkep.abgr);
    this.başlık.style.width = `${düzen.en / d}px`;
    if (hemen) this.yazı.ilerle(1); else this.yazı.yaz(YAZI_SÜRESİ);
  }

  // ---------------------------------------------------------------- kâğıt

  async #hazırla() {
    const { biçim, üstlük } = this.gömülü, s = await this.işçi.sor({ iş: 'diz', veri: await this.veri(), biçim, üstlük });
    this.kâğıt = { çap: s.çap, üstlük };
    this.adet = s.adet + üstlük.length / 3;
    this.#sayıyıYaz();
  }

  #bas(canlı) { return this.basım = this.#dök(canlı); }

  async #dök(canlı) {
    const no = this.basımNo = (this.basımNo ?? 0) + 1, d = devicePixelRatio || 1;
    this.resim = null;
    this.hazırlık ??= this.#hazırla();
    await this.hazırlık;
    if (no !== this.basımNo || !this.açık) return;
    const en = Math.round(this.a4.clientWidth * d), boy = Math.round(en * KÂĞIT_BOYU / KÂĞIT_ENİ), r = renkler();
    const görünüş = { en, boy, ölçek: en / KÂĞIT_ENİ, kâğıt: r.kâğıt.abgr, mürekkep: r.mürekkep.abgr };
    const { resim } = await this.işçi.sor({ iş: 'çiz', görünüş });
    if (no !== this.basımNo) return;
    this.tuval.width = en;
    this.tuval.height = boy;
    this.ölçek = en / KÂĞIT_ENİ / d;
    const ç = this.tuval.getContext('2d');
    this.a4.classList.add('basılı');
    if (!canlı) { ç.putImageData(resim, 0, 0); this.#mercekle(); return; }
    this.resim = resim;
    // Yukarıdan aşağı basılır; basılan sınır tek bir çizgi değil, damla damla dökülen bir şerittir.
    const kaynak = new Uint32Array(resim.data.buffer), taslak = ç.createImageData(en, boy), hedef = new Uint32Array(taslak.data.buffer);
    const şerit = Math.round(boy / 7);
    let baş = null, biten = 0;
    const kare = (t) => {
      if (no !== this.basımNo) return;
      baş ??= t;
      const u = Math.min(1, (t - baş) / BASKI_SÜRESİ), uç = Math.round((boy + şerit) * u);
      for (let y = biten; y < Math.min(boy, uç); y++) {
        const olasılık = u === 1 ? 1 : (uç - y) / şerit;
        if (olasılık >= 1) { hedef.set(kaynak.subarray(y * en, (y + 1) * en), y * en); if (y === biten) biten++; continue; }
        for (let x = 0, p = y * en; x < en; x++, p++) if (!hedef[p] && (Math.imul(p ^ p >>> 9, 0x9e3779b1) >>> 16) / 65536 < olasılık * olasılık) hedef[p] = kaynak[p];
      }
      ç.putImageData(taslak, 0, 0);
      if (u < 1) requestAnimationFrame(kare); else { this.resim = null; this.#mercekle(); }
    };
    requestAnimationFrame(kare);
  }

  // Bütünüyle basılmış kâğıdın bir eşi: okur, baskının bitmesini beklemeden de kapıdan geçebilir.
  async levha() {
    for (let b = null; b !== this.basım;) await (b = this.basım);
    const t = document.createElement('canvas'), { width, height } = this.tuval;
    Object.assign(t, { width, height });
    if (this.resim) t.getContext('2d').putImageData(this.resim, 0, 0); else t.getContext('2d').drawImage(this.tuval, 0, 0);
    return t;
  }

  // ---------------------------------------------------------------- büyüteç

  // Büyüteç işaretçinin altındadır; işaretçi yoksa kâğıdın üstünde ağır ağır kendi gezinir.
  #büyüteciKur() {
    const { a4 } = this;
    a4.addEventListener('pointermove', (e) => {
      const k = a4.getBoundingClientRect();
      this.elde = { x: (e.clientX - k.left) / k.width, y: (e.clientY - k.top) / k.height, an: performance.now() };
    });
    a4.addEventListener('pointerleave', () => { if (this.elde) this.elde.an = performance.now() - 1200; });
    new IntersectionObserver(([g]) => { this.görünür = g.isIntersecting; this.#mercekle(); }, { threshold: 0.12 }).observe(a4);
    document.addEventListener('visibilitychange', () => this.#mercekle());
  }

  #mercekle() {
    if (this.döngü || !this.kâğıt || !this.ölçek) return;
    let kare = 0;
    const dön = (t) => {
      this.döngü = null;
      if (!this.açık || !this.görünür || document.hidden) return;
      const elde = this.elde && t - this.elde.an < 1800;
      // Gezinti: kâğıdın ilginç yerlerinden geçen kapalı bir eğri
      const a = t / 9000, gezinti = { x: 0.5 + 0.33 * Math.sin(a), y: 0.5 + 0.3 * Math.sin(a * 0.62 + 2.6) };
      const hedef = elde ? this.elde : hareketAz() ? { x: 0.36, y: 0.46 } : gezinti;
      this.yeri ??= { ...hedef };
      const hız = elde ? 0.35 : 0.05;
      const eski = { ...this.yeri };
      this.yeri.x += (hedef.x - this.yeri.x) * hız;
      this.yeri.y += (hedef.y - this.yeri.y) * hız;
      const oynadı = Math.hypot(eski.x - this.yeri.x, eski.y - this.yeri.y) > 1e-5;
      if (elde ? oynadı : kare++ % 2 === 0) this.#mercekÇiz();
      if (hareketAz() && !oynadı && !elde) return;
      this.döngü = requestAnimationFrame(dön);
    };
    this.mercek.classList.add('açık');
    this.döngü = requestAnimationFrame(dön);
  }

  #mercekÇiz() {
    const d = devicePixelRatio || 1, n = Math.round(BÜYÜTEÇ * d), r = renkler(), { göze } = this.gömülü.biçim, { mercek } = this;
    const ölçek = YAKINLIK * d / göze, X = this.yeri.x * KÂĞIT_ENİ * ölçek, Y = this.yeri.y * KÂĞIT_BOYU * ölçek;
    if (mercek.width !== n) mercek.width = mercek.height = n;
    const resim = kâğıdıÇiz(this.kâğıt, this.gömülü.biçim, { en: n, boy: n, ölçek, x0: X - n / 2, y0: Y - n / 2, kâğıt: r.kâğıt.abgr, mürekkep: r.mürekkep.abgr });
    const ç = mercek.getContext('2d');
    ç.globalCompositeOperation = 'copy';
    this.ara ??= document.createElement('canvas');
    if (this.ara.width !== n) this.ara.width = this.ara.height = n;
    this.ara.getContext('2d').putImageData(resim, 0, 0);
    ç.drawImage(this.ara, 0, 0);
    // Kâğıttaki gözler gibi: iç içe iki halka
    const halka = (R, en, renk) => { ç.beginPath(); ç.arc(n / 2, n / 2, R * d, 0, 7); ç.lineWidth = en * d; ç.strokeStyle = renk; ç.stroke(); };
    const yaz = (k) => `rgb(${k.r} ${k.g} ${k.b})`, R = BÜYÜTEÇ / 2;
    ç.globalCompositeOperation = 'destination-in';
    ç.beginPath(); ç.arc(n / 2, n / 2, (R - 1) * d, 0, 7); ç.fill();
    ç.globalCompositeOperation = 'source-over';
    halka(R - 5, 4, yaz(r.kâğıt));
    halka(R - 2.5, 5, yaz(r.mürekkep));
    halka(R - 8, 1, yaz(r.mürekkep));
    const px = Math.round(this.yeri.x * this.a4.clientWidth * d - n / 2) / d, py = Math.round(this.yeri.y * this.a4.clientHeight * d - n / 2) / d;
    mercek.style.transform = `translate(${px}px, ${py}px)`;
  }
}
