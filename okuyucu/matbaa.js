// Matbaa: makinenin DAMLA aygıtı. Dökülen damlaları biriktirir; kâğıt çıkınca okura gösterir,
// PDF olarak indirir ya da yazdırır. Art arda çıkan kâğıtlar tek belgenin yüzleridir.
import { sözcük, sayı } from './diller.js';
import { renkler } from './olcu.js';
import { pdfYap } from './pdf.js';

const BİRİKTİRME = 1500;            // son kâğıttan bu kadar sonra (ms) belge tamam sayılır

export class Matbaa {
  constructor(pusula, { kapanınca }) {
    const bul = (s) => pusula.querySelector(s);
    Object.assign(this, { pusula, yüzler: bul('.yüzler'), sayım: bul('.sayım') });
    this.#yeniKâğıt();
    this.kâğıtlar = [];
    const iş = (ad, yap) => bul(`[data-iş="${ad}"]`).addEventListener('click', yap);
    iş('indir', async () => {
      const a = document.createElement('a');
      a.href = await this.#adres();
      a.download = 'murekkep-baski.pdf';
      a.click();
    });
    iş('yazdır', () => this.#yazdır());
    iş('paylaş', async () => { navigator.share({ files: [await this.#dosya()] }).catch(() => {}); });
    iş('at', () => pusula.close());
    pusula.addEventListener('close', () => { this.#boşalt(); kapanınca?.(); });
    pusula.addEventListener('cancel', (e) => e.preventDefault());       // çıkan kâğıt yanlışlıkla atılmasın
    this.paylaş = bul('[data-iş="paylaş"]');
  }

  #yeniKâğıt() { this.d = new Int32Array(3 << 14); this.n = 0; }

  // DAMLA aygıtı: çap 0 ise en × boy'luk kâğıt çıkar.
  damla(x, y, çap) {
    if (çap) {
      if (this.n === this.d.length) { const b = new Int32Array(this.n * 2); b.set(this.d); this.d = b; }
      this.d[this.n++] = x; this.d[this.n++] = y; this.d[this.n++] = çap;
      return;
    }
    if (x > 0 && y > 0 && this.n) this.kâğıtlar.push({ en: x, boy: y, damlalar: this.d.slice(0, this.n) });
    this.#yeniKâğıt();
    this.pdf = null;
    clearTimeout(this.saat);
    if (this.kâğıtlar.length) this.saat = setTimeout(() => this.göster(), BİRİKTİRME);
  }

  // DUR'a basıldı: yarım kalan kâğıdın damlaları sonrakine karışmasın.
  vazgeç() { this.#yeniKâğıt(); }

  göster() {
    const { pusula, kâğıtlar } = this;
    if (!pusula.open) pusula.showModal();
    this.yüzler.replaceChildren(...kâğıtlar.map((k) => this.#önizle(k)));
    this.sayım.textContent = sözcük('baskı.sayfa', { n: kâğıtlar.length, damla: sayı(kâğıtlar.reduce((t, k) => t + k.damlalar.length / 3, 0)) });
    this.paylaş.hidden = !navigator.canShare?.({ files: [new File([new Uint8Array(1)], 'a.pdf', { type: 'application/pdf' })] });
  }

  // Kâğıdın küçük resmi: her damla, alanı kadar koyuluk bırakır.
  #önizle({ en, boy, damlalar: d }) {
    const t = document.createElement('canvas'), k = devicePixelRatio || 1, r = renkler();
    const W = Math.round(Math.min(150, 212 * en / boy) * k), H = Math.round(W * boy / en), ölçek = W / en, a = new Float32Array(W * H);
    t.width = W;
    t.height = H;
    t.style.width = `${W / k}px`;
    for (let i = 0; i < d.length; i += 3) {
      const x = d[i] * ölçek, y = d[i + 1] * ölçek, R = Math.abs(d[i + 2]) * ölçek / 2;
      if (R < 0.8) {
        const p = Math.floor(y) * W + Math.floor(x);
        if (x >= 0 && x < W && p >= 0 && p < a.length) a[p] += Math.sign(d[i + 2]) * Math.PI * R * R;
        continue;
      }
      for (let yy = Math.max(0, Math.floor(y - R)); yy <= Math.min(H - 1, y + R); yy++) for (let xx = Math.max(0, Math.floor(x - R)); xx <= Math.min(W - 1, x + R); xx++) {
        if (Math.hypot(xx + 0.5 - x, yy + 0.5 - y) <= R) a[yy * W + xx] = d[i + 2] > 0 ? 1 : 0;
      }
    }
    const ç = t.getContext('2d'), resim = ç.createImageData(W, H);
    for (let i = 0; i < a.length; i++) {
      const m = Math.max(0, Math.min(1, a[i]));
      for (const [j, c] of ['r', 'g', 'b'].entries()) resim.data[4 * i + j] = r.kâğıt[c] + (r.mürekkep[c] - r.kâğıt[c]) * m;
      resim.data[4 * i + 3] = 255;
    }
    ç.putImageData(resim, 0, 0);
    return t;
  }

  async #dosya() {
    this.pdf ??= pdfYap(this.kâğıtlar);
    return new File([await this.pdf], 'murekkep-baski.pdf', { type: 'application/pdf' });
  }

  async #adres() {
    if (this.adres) URL.revokeObjectURL(this.adres);
    return this.adres = URL.createObjectURL(await this.#dosya());
  }

  // Belge gizli bir çerçevede açılıp yazdırılır; tarayıcı izin vermezse yeni sekmede açılır.
  async #yazdır() {
    const sekme = /iP(hone|ad|od)|Android/.test(navigator.userAgent) ? window.open('', '_blank') : null, adres = await this.#adres();
    if (sekme) { sekme.location = adres; return; }
    this.çerçeve?.remove();
    const ç = this.çerçeve = document.createElement('iframe');
    ç.className = 'saklı';
    ç.src = adres;
    ç.addEventListener('load', () => { try { ç.contentWindow.focus(); ç.contentWindow.print(); } catch { window.open(adres, '_blank'); } });
    document.body.append(ç);
  }

  #boşalt() {
    this.kâğıtlar = [];
    this.pdf = null;
    this.yüzler.replaceChildren();
    if (this.adres) { const a = this.adres; this.adres = null; setTimeout(() => URL.revokeObjectURL(a), 60000); }
  }
}
