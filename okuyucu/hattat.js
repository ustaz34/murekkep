// Hattat: başlığı, makinedeki kesik uçlu kalemle sayfaya yazar (veri/hat/hat.mjs).
import { hatYukle, hatCiz, hatOlc } from '../veri/hat/hat.mjs';

export const kalemiAç = (hatMetni) => hatYukle(hatMetni);

// Satırlar, verilen genişliğe sığan en iri boyla. Boy, küçük harf yüksekliğidir (aygıt noktası).
function boySeç(satırlar, en, enÇok) {
  let boy = enÇok;
  const g = Math.max(...satırlar.map((s) => hatOlc(s, 64).en)) / 64;
  boy = Math.min(boy, Math.floor(en / (g + 0.9)));
  while (boy > 8 && Math.max(...satırlar.map((s) => hatOlc(s, boy).en)) + boy * 0.9 > en) boy--;
  return boy;
}

// bölüşler: aynı sözün değişik satırlara bölünmüş hâlleri; en iri yazılabileni seçilir.
export function düzenle(bölüşler, en, enÇok, enÇokBoy = Infinity) {
  const düzenler = bölüşler.map((satırlar) => {
    let boy = boySeç(satırlar, en, enÇok);
    while (boy > 8 && Math.round(boy * (2.45 * (satırlar.length - 1) + 3.45)) > enÇokBoy) boy--;
    return { satırlar, boy };
  });
  const { satırlar, boy } = düzenler.reduce((a, b) => (b.boy > a.boy * 1.08 ? b : a));
  const aralık = Math.round(boy * 2.45);
  return { satırlar, boy, aralık, en, yükseklik: aralık * (satırlar.length - 1) + Math.round(boy * 3.45), taban: Math.round(boy * 2.2), sol: Math.round(boy * 0.35) };
}

export class Yazı {
  constructor(tuval, düzen, renk) {
    Object.assign(this, { tuval, düzen, renk });
    tuval.width = düzen.en;
    tuval.height = düzen.yükseklik;
    this.çizer = tuval.getContext('2d');
    this.bit = { en: düzen.en, boy: düzen.yükseklik, satir: düzen.en + 7 >> 3, veri: new Uint8Array((düzen.en + 7 >> 3) * düzen.yükseklik) };
    this.süreler = düzen.satırlar.map((s) => hatOlc(s, düzen.boy).sure);
    this.toplam = this.süreler.reduce((a, b) => a + b, 0);
    this.geçen = 0;
  }

  // Yazının t payını (0 … 1) yazılmış kılar.
  ilerle(t) {
    const { satırlar, boy, aralık, taban, sol } = this.düzen, hedef = Math.ceil(this.toplam * t);
    let baş = 0;
    satırlar.forEach((s, i) => {
      const n = this.süreler[i], a = Math.max(0, this.geçen - baş), b = Math.min(n, hedef - baş);
      if (b > a) hatCiz(this.bit, s, sol, taban + i * aralık, boy, 0, 0, t >= 1 ? -1 : b, a);
      baş += n;
    });
    this.geçen = hedef;
    this.#bas();
  }

  #bas() {
    const { en, boy, satir, veri } = this.bit, resim = this.çizer.createImageData(en, boy), n = new Uint32Array(resim.data.buffer);
    for (let y = 0; y < boy; y++) for (let i = 0; i < satir; i++) {
      for (let b = veri[y * satir + i], x = i * 8; b; b >>= 1, x++) if (b & 1) n[y * en + x] = this.renk;
    }
    this.çizer.putImageData(resim, 0, 0);
  }

  // Canlı yazar; süre ms.
  yaz(süre) {
    return new Promise((bitti) => {
      let baş = null;
      const kare = (an) => {
        baş ??= an;
        const t = Math.min(1, (an - baş) / süre);
        this.ilerle(t);
        if (t < 1 && !this.iptal) requestAnimationFrame(kare); else bitti();
      };
      requestAnimationFrame(kare);
    });
  }
}
