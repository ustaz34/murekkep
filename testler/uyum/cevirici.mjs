// Çevirici: uyum sınamalarının yazıldığı küçük "assembly" dilini makine komutlarına çevirir.
//
//     baş:    UZUN r1 0x80000000      # etiketin değeri, bulunduğu yerin sözcük numarasıdır
//             BÖL r3 r1 -1            # son işlenen yazmaç değilse sayıdır (sayı işareti)
//             SIFIRSA r3 baş          # atlamalarda etiket yazılır, uzaklığı çevirici bulur
//             UZUN r2 tablo*4         # işlenenlerde + - * ve ayraç kullanılabilir
//             AYGIT r0 r0 0
//     tablo:  SÖZCÜK 1 2 -3           # olduğu gibi sözcükler
//             YER 0x400               # bundan sonrası bu sözcükten başlar
//
// Bir satıra ";" ile birden çok komut yazılabilir.
import { KOMUTLAR } from '../../js/makine.js';

// Komutların işlenenleri. a b c: yazmaç, y: yazmaç ya da küçük sayı, n: 16 bitlik sayı,
// w: arkadan gelen sözcük, h: atlanacak yer, s: düz sayı (bir bayt)
const BİÇİM = ['a b s', 'a n', 'a w', ...Array(19).fill('a b y'), 'a n', 'a n', 'h', 'a h', 'a h', 's n', 's b', 'y', 'a b c', 'a b c'];

export function çevir(metin) {
  const satırlar = [], etiketler = new Map();
  let yer = 0;
  for (const ham of metin.replace(/#.*/g, '').split(/[\n;]/)) {
    let s = ham.trim();
    for (let e; (e = /^([\p{L}\d_]+):\s*/u.exec(s)); s = s.slice(e[0].length)) {
      if (etiketler.has(e[1])) throw new Error(`etiket iki kez: ${e[1]}`);
      etiketler.set(e[1], yer);
    }
    if (!s) continue;
    const [ad, ...işlenen] = s.split(/\s+/);
    if (ad === 'YER') { yer = değer(işlenen[0]); continue; }
    satırlar.push({ yer, ad, işlenen, s });
    yer += ad === 'SÖZCÜK' ? işlenen.length : ad === 'UZUN' ? 2 : 1;
  }

  function değer(m) {
    const ifade = m.replace(/(?<![\p{L}\d_])\p{L}[\p{L}\d_]*/gu, (e) => {
      if (!etiketler.has(e)) throw new Error(`bilinmeyen etiket: ${e}`);
      return etiketler.get(e);
    });
    if (!/^[-+*()\da-fx]+$/i.test(ifade)) throw new Error(`anlaşılmayan işlenen: ${m}`);
    return Function(`return ${ifade}`)();
  }

  const çıktı = new Map();
  for (const { yer, ad, işlenen, s } of satırlar) {
    if (ad === 'SÖZCÜK') { işlenen.forEach((m, i) => çıktı.set(yer + i, değer(m) | 0)); continue; }
    const k = KOMUTLAR.indexOf(ad), biçim = BİÇİM[k]?.split(' ');
    if (!biçim || biçim.length !== işlenen.length) throw new Error(`anlaşılmayan komut: ${s}`);
    let w = k, konum = 'yhw'.includes(biçim[0]) ? 24 : 8;
    işlenen.forEach((m, i) => {
      const b = biçim[i], yazmaç = /^r(\d+)$/.exec(m);
      if ('abc'.includes(b) !== !!yazmaç && b !== 'y') throw new Error(`işlenen yanlış türden: ${s}`);
      const v = yazmaç ? +yazmaç[1] : değer(m);
      const sığar = (alt, üst) => { if (v < alt || v > üst) throw new Error(`sığmayan işlenen: ${s}`); };
      if (b === 'n') { sığar(-32768, 65535); w |= v << 16; }
      else if (b === 'h') { const n = /^[-+\d]/.test(m) ? v : v - yer - 1; if (n < -32768 || n > 32767) throw new Error(`uzak atlama: ${s}`); w |= n << 16; }
      else if (b === 'w') çıktı.set(yer + 1, v | 0);
      else if (b === 'y' && !yazmaç) { sığar(-128, 127); w |= 128 | v << 24; }
      else { sığar(0, 255); w |= v << konum; }
      konum += 8;
    });
    çıktı.set(yer, w);
  }
  const son = Math.max(-1, ...çıktı.keys()) + 1, sözcükler = new Int32Array(son);
  for (const [y, w] of çıktı) sözcükler[y] = w;
  const komutlar = satırlar.filter((s) => s.ad !== 'SÖZCÜK').map((s) => s.yer);
  return Object.assign(new Uint8Array(sözcükler.buffer), { etiketler, komutlar });
}

// Tek bir komutu okunur biçimde yazar.
export function sök(w) {
  const k = w & 31, a = w >>> 8 & 255, b = w >>> 16 & 255, c = w >>> 24;
  const işlenenler = BİÇİM[k].split(' ').map((h, i, hepsi) =>
    h === 'n' ? (k === 1 ? w >> 16 : w >>> 16) : h === 'h' ? `${w >> 16 < 0 ? '' : '+'}${w >> 16}` : h === 'w' ? '…'
      : h === 'y' ? (w & 128 ? w >> 24 : `r${c}`) : h === 's' ? [a, b, c][i]
        : `r${[a, b, c][i]}`);
  return [KOMUTLAR[k], ...işlenenler].join(' ');
}
