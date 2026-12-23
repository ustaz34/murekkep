// Tek renkli ekrandan hareketli GIF. Her karede yalnızca değişen dikdörtgen yazılır; onun içinde
// değişmeyen noktalar saydamdır, böylece dosya küçük kalır.
//
//   const g = new Gif(360, 512);  g.kare(noktalar, saliseler);  writeFileSync('a.gif', g.bitir());
//
// noktalar: nokta başına bir bayt; 1 mürekkep, 0 kâğıt.

const KÂĞIT = [0xf7, 0xf2, 0xe7], MÜREKKEP = [0x16, 0x13, 0x0f], SAYDAM = 2;

export class Gif {
  constructor(en, boy) {
    this.en = en; this.boy = boy; this.önceki = null; this.b = [];
    this.#yaz('GIF89a', [en & 255, en >> 8, boy & 255, boy >> 8, 0x91, 0, 0], KÂĞIT, MÜREKKEP, KÂĞIT, KÂĞIT,
      [0x21, 0xff, 11], 'NETSCAPE2.0', [3, 1, 0, 0, 0]);
  }

  #yaz(...parçalar) {
    for (const p of parçalar) for (const x of p) this.b.push(typeof x === 'string' ? x.charCodeAt(0) : x);
  }

  // Kareyi ekler. Öncekinin aynısıysa onun süresini uzatır.
  kare(noktalar, süre = 4) {
    const { en, boy, önceki } = this;
    let x0 = 0, y0 = 0, x1 = en, y1 = boy;
    if (önceki) {
      x0 = en; y0 = boy; x1 = 0; y1 = 0;
      for (let y = 0, i = 0; y < boy; y++) for (let x = 0; x < en; x++, i++) if (noktalar[i] !== önceki[i]) {
        if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; y1 = y + 1;
      }
      if (!x1) { this.#süreEkle(süre); return; }
    }
    const g = x1 - x0, h = y1 - y0, veri = new Uint8Array(g * h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < g; x++, i++) {
      const k = (y + y0) * en + x + x0;
      veri[i] = önceki && önceki[k] === noktalar[k] ? SAYDAM : noktalar[k];
    }
    this.süreYeri = this.b.length + 4;
    this.#yaz([0x21, 0xf9, 4, 1 << 2 | 1, 0, 0, SAYDAM, 0], [0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, g & 255, g >> 8, h & 255, h >> 8, 0]);
    this.#süreEkle(süre);
    this.#lzw(veri);
    this.önceki = noktalar.slice();
  }

  #süreEkle(süre) {
    const t = this.b[this.süreYeri] + (this.b[this.süreYeri + 1] << 8) + süre;
    this.b[this.süreYeri] = t & 255; this.b[this.süreYeri + 1] = t >> 8;
  }

  #lzw(veri) {
    const SİL = 4, SON = 5, bayt = [];
    let tampon = 0, bit = 0, kodBoyu = 3, sonraki = 6, tablo = new Map();
    const koy = (kod) => {
      tampon |= kod << bit; bit += kodBoyu;
      while (bit >= 8) { bayt.push(tampon & 255); tampon >>>= 8; bit -= 8; }
    };
    koy(SİL);
    let ön = veri[0];
    for (let i = 1; i < veri.length; i++) {
      const c = veri[i], anahtar = ön << 2 | c, var_ = tablo.get(anahtar);
      if (var_ !== undefined) { ön = var_; continue; }
      koy(ön);
      if (sonraki === 4096) { koy(SİL); tablo = new Map(); sonraki = 6; kodBoyu = 3; }
      else { if (sonraki === 1 << kodBoyu) kodBoyu++; tablo.set(anahtar, sonraki++); }
      ön = c;
    }
    koy(ön); koy(SON);
    if (bit) bayt.push(tampon & 255);
    this.b.push(2);
    for (let i = 0; i < bayt.length; i += 255) { const p = bayt.slice(i, i + 255); this.b.push(p.length); for (const x of p) this.b.push(x); }
    this.b.push(0);
  }

  bitir() { this.b.push(0x3b); return Uint8Array.from(this.b); }
}
