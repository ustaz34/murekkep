// Tuşlar: bilgisayarın klavyesini makinenin olaylarına çevirir.
//
// Olağan harfler basıldıkları anda gönderilir. Ölü tuşlar (^ ardından a → â) ve birleştirmeli
// girişler ise görünmez bir metin kutusunda tarayıcıya tamamlattırılır, çıkan harf oradan alınır.
import { harfKodu } from '../js/harfler.js';

const ÖZEL = {
  ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4, F5: 5,
  Backspace: 8, Tab: 9, Enter: 10, Escape: 27, Delete: 127,
};
// Bu harflerle kısayollar tarayıcınındır: sekme, pencere, adres çubuğu, yenileme, çıkış
const TARAYICININ = 'lnqrtw';

export class Tuşlar {
  // kutu: görünmez <textarea>; etkinMi(): makine şu an klavyeyi dinliyor mu
  // ver(tür, kod): olayı makineye iletir; kes(): DUR
  constructor(kutu, { ver, kes, etkinMi }) {
    Object.assign(this, { kutu, ver, kes, etkinMi });
    this.basılı = new Map();       // tuşun yeri (KeyA …) → gönderilen kod
    this.ölü = false;              // son basılan ölü tuştu; sıradakini tarayıcı tamamlayacak
    this.yapıştırılan = [];
    window.addEventListener('keydown', (e) => this.#bas(e));
    window.addEventListener('keyup', (e) => this.#bırak(e.code));
    window.addEventListener('blur', () => this.hepsiniBırak());
    kutu.addEventListener('compositionend', () => this.#kutudanAl());
    kutu.addEventListener('input', (e) => { if (!e.isComposing) this.#kutudanAl(); });
    kutu.addEventListener('paste', (e) => {
      e.preventDefault();
      this.yapıştır(e.clipboardData?.getData('text/plain') ?? '');
    });
  }

  odaklan() { this.kutu.focus({ preventScroll: true }); }

  #bas(e) {
    if (!this.etkinMi() || (e.target !== this.kutu && e.target !== document.body)) return;
    if (e.isComposing || e.key === 'Process') return;
    const altgr = e.getModifierState?.('AltGraph');
    const denetim = (e.ctrlKey || e.metaKey) && !altgr;
    if (e.key === 'Pause' || (denetim && (e.key === '.' || e.key === 'Cancel'))) {
      e.preventDefault();
      this.kes();
      return;
    }
    if (e.key === 'Dead') {
      this.ölü = true;
      this.odaklan();
      return;
    }
    let kod = ÖZEL[e.key] ?? 0;
    if (kod === 9 && (e.shiftKey || e.altKey)) return;          // araç çubuğuna geçiş
    if (denetim) {
      if (e.key === 'Enter') kod = 5;
      else {
        const harf = e.key.length === 1 ? e.key.toLocaleLowerCase('tr') : '';
        if (harf < 'a' || e.shiftKey || e.altKey || TARAYICININ.includes(harf)) return;
        e.preventDefault();
        // Ctrl+I, Türkçe küçük harfe çevrilince ı olur; makineye i olarak gider.
        this.ver(7, harfKodu(harf === 'ı' ? 'i' : harf));
        return;
      }
    }
    if (!kod && e.key.length === 1) {
      if (this.ölü) { this.ölü = false; this.bekleyen = e.code; return; }
      kod = harfKodu(e.key);
    }
    if (!kod) return;
    e.preventDefault();
    this.ölü = false;
    this.ver(1, kod);
    if (!e.repeat) this.#tut(e.code, kod);
  }

  #tut(yer, kod) {
    this.#bırak(yer);
    this.basılı.set(yer, kod);
  }

  #bırak(yer) {
    const kod = this.basılı.get(yer);
    if (kod === undefined) return;
    this.basılı.delete(yer);
    this.ver(2, kod);
  }

  hepsiniBırak() { for (const yer of [...this.basılı.keys()]) this.#bırak(yer); }

  #kutudanAl() {
    const metin = this.kutu.value;
    this.kutu.value = '';
    this.ölü = false;
    for (const h of metin.normalize('NFC')) {
      const kod = h === '\n' ? 10 : harfKodu(h);
      if (!kod) continue;
      this.ver(1, kod);
      if (this.bekleyen) this.#tut(this.bekleyen, kod); else this.ver(2, kod);
      this.bekleyen = null;
    }
  }

  // Dışarıdan yapıştırılan metin, makinenin kuyruğu taşmasın diye karelere yayılarak yazılır.
  yapıştır(metin) {
    const kodlar = [...metin.replace(/\r\n?/g, '\n').normalize('NFC')].map((h) => (h === '\n' ? 10 : h === '\t' ? 9 : harfKodu(h))).filter(Boolean);
    const sürüyor = this.yapıştırılan.length > 0;
    this.yapıştırılan.push(...kodlar);
    if (sürüyor) return;
    const ver = () => {
      for (const k of this.yapıştırılan.splice(0, 60)) { this.ver(1, k); this.ver(2, k); }
      if (this.yapıştırılan.length) setTimeout(ver, 40);
    };
    ver();
  }
}
