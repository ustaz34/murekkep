// Makine sayfası: ekranı pencereye yerleştirir, parmağı, tuşları, sesi, klavyeyi ve öteki
// aygıtları makineye bağlar.
//
// Ekran hep tam sayı katlarıyla büyütülür: makinenin bir noktası, aygıtın k × k noktasıdır ve
// tuvalin köşesi aygıt noktalarına oturur. Bulanıklık yoktur; yer yetmezse k küçülür.
// Tek ayrıklık küçük ve sık noktalı telefonlardır: k = 1 orada pul kadar kalır, ekran yere sığdığı
// kadar büyütülüp yumuşatılır.
import { EKRAN_ENİ, EKRAN_BOYU } from '../js/makine.js';
import { Bilgisayar } from './bilgisayar.js';
import { Tuşlar } from './tuslar.js';
import { Klavye } from './klavye.js';
import { Eğim } from './egim.js';
import { tercih } from './saklama.js';
import { sözcük } from './diller.js';

const ARAÇ_BOYU = 44, ARAÇ_ENİ = 104;    // araçların altta tuttuğu boy, yanda tuttuğu en (CSS pikseli)
const TAŞMA = 1.02;                       // ekranın bu kadarı kenardan taşabilir: kenarları zaten boştur

export class MakineSayfası {
  // dış: { wasm, ses, dolap, damla, tara, durunca, diğer }
  constructor(kap, dış) {
    const bul = (s) => kap.querySelector(s);
    this.kap = kap;
    this.dış = dış;
    this.kâğıt = bul('.kâğıt');
    this.tuval = bul('canvas');
    this.araçlar = bul('.araçlar');
    this.klavyeKabı = bul('.klavye');
    this.dokunmatik = matchMedia('(pointer: coarse)').matches;
    this.klavyeAçık = false;

    this.bilgisayar = new Bilgisayar(this.tuval, {
      wasm: dış.wasm,
      durunca: dış.durunca,
      aygıtlar: {
        ses: (örnekler) => dış.ses.ekle(örnekler),
        damla: dış.damla,
        tara: dış.tara,
        sakla: (bayt) => dış.dolap.sakla(bayt),
        getir: () => dış.dolap.getir(),
        klavye: (aç) => this.klavyeyi(aç),
      },
    });
    const ver = (tür, değer) => this.bilgisayar.olay(tür, değer);
    this.tuşlar = new Tuşlar(bul('textarea'), { ver, kes: () => this.kes(), etkinMi: () => this.açık });
    this.klavye = new Klavye(this.klavyeKabı, { ver, kapat: () => this.klavyeyi(false) });
    this.eğim = new Eğim(ver);
    this.#parmağıDinle(ver);
    this.#araçlarıKur(bul);
    this.negatif(tercih.al('negatif') === '1');
    window.addEventListener('resize', () => { this.yerleştir(); });
    window.addEventListener('keydown', (e) => {
      // Tuş takımı olan bir aygıtta ekran klavyesine gerek yoktur.
      if (this.açık && e.isTrusted && this.dokunmatik && e.key.length === 1) { this.dokunmatik = false; this.tuşlar.odaklan(); this.klavyeyi(false); }
    });
  }

  get açık() { return !this.kap.hidden && !this.kap.inert; }

  göster() {
    this.kap.hidden = false;
    this.klavye.tazele();
    this.yerleştir();
    this.odaklan();
  }

  odaklan() { if (!this.dokunmatik && this.açık) this.tuşlar.odaklan(); }

  gizle() {
    this.bilgisayar.duraklat();
    this.tuşlar.hepsiniBırak();
    this.kap.hidden = true;
  }

  kes() {
    this.dış.ses.boşalt();
    this.bilgisayar.kes();
    this.dış.kesilince();
  }

  // ---------------------------------------------------------------- yerleşim

  // Ekranın pencerede duracağı yer: { k, d, sol, üst, en, boy, yanda } — k aygıt noktası, ötekiler
  // CSS pikseli. Araçlar ekranın altında ya da sağ kenar boşluğunda durur; hangisinde ekran
  // daha büyük çıkıyorsa o. Telefonda ekran üste yaslanır: altı klavyenindir.
  yerleşim() {
    const d = devicePixelRatio || 1, g = this.#güvenliAlan();
    const W = innerWidth - g.sol - g.sağ, H = innerHeight - g.üst - g.alt;
    const kat = (en, boy) => {
      const k = Math.min(en * d / EKRAN_ENİ, boy * TAŞMA * d / EKRAN_BOYU) + 1e-3;
      return k < 2 && d >= 1.5 ? Math.max(1, Math.floor(k * 100) / 100) : Math.max(1, Math.floor(k));
    };
    const altta = kat(W, H - ARAÇ_BOYU), yanda = kat(W - 2 * ARAÇ_ENİ, H);
    const y = yanda > altta || (yanda === altta && W > H), k = Math.max(altta, yanda);
    const en = k * EKRAN_ENİ / d, boy = k * EKRAN_BOYU / d, artan = H - boy, geniş = y || W - en > 48;
    const yuvarla = (v) => Math.round(v * d) / d;
    return {
      k, d, en, boy, yanda: y, geniş,
      sol: yuvarla(g.sol + (W - en) / 2),
      üst: yuvarla(g.üst + (y ? artan / 2 : geniş ? (artan - ARAÇ_BOYU) / 2 : Math.max(0, Math.min(8, artan - ARAÇ_BOYU)))),
      araçBoyu: Math.max(28, Math.min(ARAÇ_BOYU, artan)),
      // Tam ekranda ekran daha büyük görünecekse, okura söylenir.
      büyür: !document.fullscreenElement && kat(screen.width - 2 * ARAÇ_ENİ, screen.height) > k,
    };
  }

  #güvenliAlan() {
    const s = getComputedStyle(this.kap);
    const [üst, sağ, alt, sol] = ['Top', 'Right', 'Bottom', 'Left'].map((y) => parseFloat(s[`padding${y}`]) || 0);
    return { üst, sağ, alt, sol };
  }

  yerleştir() {
    if (this.kap.hidden) return;
    const y = this.y = this.yerleşim(), px = (v) => `${v}px`;
    this.kap.classList.toggle('geniş', y.geniş);
    this.kap.classList.toggle('yanda', y.yanda);
    this.kap.classList.toggle('ara', y.k % 1 > 0);
    Object.assign(this.kâğıt.style, { left: px(y.sol), top: px(y.üst), width: px(y.en), height: px(y.boy) });
    Object.assign(this.araçlar.style, y.yanda
      ? { left: px(y.sol + y.en), top: px(Math.max(0, y.üst)), height: '' }
      : { left: '', top: px(y.geniş ? y.üst + y.boy : innerHeight - this.#güvenliAlan().alt - y.araçBoyu), height: px(y.araçBoyu) });
    this.kap.querySelector('[data-araç="tam"]').classList.toggle('öner', y.büyür);
    this.araçlar.classList.remove('sık');
    this.araçlar.classList.toggle('sık', !y.yanda && this.araçlar.scrollWidth > this.araçlar.clientWidth);
  }

  // KLAVYE aygıtı: klavyeyi açar ya da kapar, ekranda görünür kalan satır sayısını döndürür.
  klavyeyi(aç) {
    aç = aç && this.dokunmatik;
    if (aç !== this.klavyeAçık) {
      this.klavyeAçık = aç;
      this.klavyeKabı.classList.toggle('açık', aç);
      this.klavyeKabı.inert = !aç;
      if (!aç) this.klavye.bırak();
    }
    if (!aç) return EKRAN_BOYU;
    const üstü = innerHeight - this.klavyeKabı.offsetHeight;
    return Math.max(0, Math.min(EKRAN_BOYU, Math.floor((üstü - this.y.üst) * this.y.d / this.y.k)));
  }

  // ---------------------------------------------------------------- parmak ve fare

  #parmağıDinle(ver) {
    const t = this.tuval;
    let parmak = null;
    const yeri = (e) => {
      const k = t.getBoundingClientRect();
      const x = Math.floor((e.clientX - k.left) * EKRAN_ENİ / k.width), y = Math.floor((e.clientY - k.top) * EKRAN_BOYU / k.height);
      return Math.max(0, Math.min(EKRAN_ENİ - 1, x)) << 12 | Math.max(0, Math.min(EKRAN_BOYU - 1, y));
    };
    let son = -1;
    t.addEventListener('pointerdown', (e) => {
      this.dış.ses.başlat();
      if (parmak !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      this.dokunmatik = e.pointerType === 'touch';
      if (!this.dokunmatik) { this.tuşlar.odaklan(); if (this.klavyeAçık) this.klavyeyi(false); }
      parmak = e.pointerId;
      t.setPointerCapture(parmak);
      ver(3, son = yeri(e));
    });
    t.addEventListener('pointermove', (e) => {
      if (e.pointerId !== parmak) return;
      // Tarayıcının birleştirdiği ara noktalar da verilir: hattatın çizgisi köşeli olmasın.
      for (const a of e.getCoalescedEvents?.() ?? [e]) { const y = yeri(a); if (y !== son) ver(4, son = y); }
    });
    const kalk = (e) => { if (e.pointerId === parmak) { parmak = null; ver(5, yeri(e)); } };
    t.addEventListener('pointerup', kalk);
    t.addEventListener('pointercancel', kalk);
    t.addEventListener('contextmenu', (e) => e.preventDefault());
    t.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  // ---------------------------------------------------------------- araçlar

  #araçlarıKur(bul) {
    const { ses } = this.dış;
    const araç = (ad, varMı, iş) => {
      const d = bul(`[data-araç="${ad}"]`);
      d.hidden = !varMı;
      d.addEventListener('click', async () => { ses.başlat(); await iş(d); if (ad !== 'diğer') this.odaklan(); });
      return d;
    };
    const açKapa = (d, açık) => d.setAttribute('aria-pressed', açık);

    araç('dur', true, () => this.kes());
    araç('klavye', this.dokunmatik, () => this.klavyeyi(!this.klavyeAçık));
    // Kapalıyken düğmede ne yapacağı yazar. Seçim saklanmaz: bilgisayar hep sesli açılır.
    const s = araç('ses', true, (d) => {
      ses.aç(!ses.açık);
      d.dataset.söz = ses.açık ? 'makine.ses' : 'makine.sesiAç';
      d.textContent = sözcük(d.dataset.söz);
      açKapa(d, ses.açık);
      this.yerleştir();
    });
    açKapa(s, ses.açık);
    // iOS'ta eğim ancak istenince açılır; öteki aygıtlarda baştan açıktır.
    const e = araç('eğim', Eğim.bulunabilir(), async (d) => {
      this.eğimli = !this.eğimli && await this.eğim.aç();
      if (!this.eğimli) this.eğim.kapat();
      açKapa(d, this.eğimli);
    });
    this.eğimli = Eğim.bulunabilir() && !Eğim.izinGerek();
    if (this.eğimli) this.eğim.aç();
    açKapa(e, this.eğimli);

    const kök = document.documentElement;
    const tam = araç('tam', !!(document.fullscreenEnabled && !matchMedia('(display-mode: standalone)').matches), async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await kök.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
        // Çıkış tuşu tam ekranda da makinenin olsun (destekleyen tarayıcılarda)
        navigator.keyboard?.lock?.(['Escape']).catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', () => { açKapa(tam, !!document.fullscreenElement); this.yerleştir(); });
    açKapa(tam, false);
    araç('diğer', true, () => this.dış.diğer());
  }

  negatif(evet) {
    this.negatifMi = evet;
    document.documentElement.classList.toggle('negatif', evet);
    const s = getComputedStyle(document.documentElement);
    const renk = (ad) => {
      const [, r, g, b] = s.getPropertyValue(ad).trim().match(/^#(..)(..)(..)$/).map((h) => parseInt(h, 16));
      return (255 << 24 | b << 16 | g << 8 | r) >>> 0;
    };
    this.bilgisayar.renk(renk('--kâğıt'), renk('--mürekkep'));
    document.querySelector('meta[name=theme-color]').content = s.getPropertyValue('--kâğıt').trim();
  }
}
