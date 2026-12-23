// Mürekkep'in kendi harflerinden tarayıcı yazı tipi yapar.
//
// Kaynak, kâğıda basılan dosyanın ta kendisidir: kaynak/hurufat.kalem. Her noktadan bir kare,
// yan yana karelerden bir çevre çizgisi çıkar; sonuç TrueType tablolarına yazılır ve WOFF olarak
// paketlenir. 1 em hep 16 noktadır: yazı boyu 16 · n piksel seçilirse bir nokta tam n piksel
// tutar ve harfler ekranda makinedekiyle aynı keskinlikte görünür.
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const EM = 1024, NOKTA = EM / 16;
const TABAN = { Defter: 12, Daktilo: 9 }, YÜKSEKLİK = { Defter: 16, Daktilo: 12 };

// 1–31 numaralı simgeler özel kullanım alanına konur: 1 → U+E001
export const SİMGE = 0xe000;

// → { Defter: Map(kod → { en, satır: [16 sayı] }), Daktilo: … }
export function hurufatOku(yol) {
  const yüzler = {};
  for (const [, ad, ilk, dizgi] of readFileSync(yol, 'utf8').matchAll(/^hurufat_aç\(([^,]+), (\d+), "(.*)"\)$/gm)) {
    const yüz = yüzler[ad] ??= new Map();
    let i = 0, kod = +ilk;
    const hane = () => parseInt(dizgi[i++], 16);
    while (i < dizgi.length) {
      const en = dizgi.charCodeAt(i++) - 48, satır = new Array(16).fill(0);
      if (en) {
        const üst = hane(), alt = üst + hane();
        for (let y = üst; y <= alt; y++) for (let x = 0; x < en; x += 4) satır[y] |= hane() << x;
        yüz.set(kod, { en, satır });
      }
      kod++;
    }
  }
  return yüzler;
}

// Makinenin yaptığı gibi: kalın, harfi bir nokta sağa bir daha basar; eğik, satırları kaydırır.
function biçimle({ en, satır }, { kalın, eğik, yükseklik }) {
  return {
    en: en + (kalın ? 1 : 0),
    satır: satır.map((s, i) => {
      if (kalın) s |= s << 1;
      return eğik ? s << (yükseklik - i >> 2) >> 1 : s;
    }),
  };
}

// Dolu karelerin çevresi: her karenin dört kenarından, komşu karelerle ortak olanlar silinir;
// kalanlar uç uca eklenip düz giden noktalar atılır. Delikler kendiliğinden ters yönde çıkar.
function çevreler({ satır }) {
  const dolu = (x, y) => x >= 0 && y >= 0 && y < 16 && satır[y] >> x & 1;
  const kenarlar = new Map();
  const ekle = (x0, y0, x1, y1) => {
    const k = `${x0},${y0}`;
    if (!kenarlar.has(k)) kenarlar.set(k, []);
    kenarlar.get(k).push([x1, y1]);
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) {
    if (!dolu(x, y)) continue;
    if (!dolu(x, y - 1)) ekle(x, y, x + 1, y);
    if (!dolu(x + 1, y)) ekle(x + 1, y, x + 1, y + 1);
    if (!dolu(x, y + 1)) ekle(x + 1, y + 1, x, y + 1);
    if (!dolu(x - 1, y)) ekle(x, y + 1, x, y);
  }
  const sonuç = [];
  for (const [baş, çıkan] of kenarlar) {
    while (çıkan.length) {
      const yol = [baş.split(',').map(Number)];
      let [x, y] = çıkan.pop(), [px, py] = yol[0];
      while (`${x},${y}` !== baş) {
        yol.push([x, y]);
        const seç = kenarlar.get(`${x},${y}`);
        // Çapraz değen iki kare: sağa dönen kenar seçilir, kareler ayrı kalır.
        let i = seç.findIndex(([a, b]) => (x - px) * (b - y) - (y - py) * (a - x) > 0);
        if (i < 0) i = 0;
        const [n] = seç.splice(i, 1);
        [px, py] = [x, y];
        [x, y] = n;
      }
      const n = yol.length;
      sonuç.push(yol.filter(([a, b], i) => {
        const [c, d] = yol[(i + n - 1) % n], [e, f] = yol[(i + 1) % n];
        return (a - c) * (f - b) !== (b - d) * (e - a);
      }));
    }
  }
  return sonuç;
}

// ---------------------------------------------------------------- TrueType

const b16 = (...d) => d.flatMap((v) => [v >> 8 & 255, v & 255]);
const b32 = (...d) => d.flatMap((v) => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255]);

function şekil(harf, taban) {
  const ç = çevreler(harf);
  if (!ç.length) return { bayt: [], kutu: [0, 0, 0, 0], nokta: 0, çevre: 0 };
  const p = ç.flat().map(([x, y]) => [x * NOKTA, (taban - y) * NOKTA]);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const kutu = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let son = -1;
  const uçlar = ç.map((y) => son += y.length);
  const bayrak = [], X = [], Y = [];
  let ox = 0, oy = 0;
  for (const [x, y] of p) {
    let f = 1;                                               // eğrinin üstünde bir nokta
    const yaz = (d, kısa, aynı, dizi) => {
      if (d === 0) f |= aynı;
      else if (Math.abs(d) < 256) { f |= kısa | (d > 0 ? aynı : 0); dizi.push(Math.abs(d)); }
      else dizi.push(...b16(d));
    };
    yaz(x - ox, 2, 16, X);
    yaz(y - oy, 4, 32, Y);
    [ox, oy] = [x, y];
    bayrak.push(f);
  }
  const bayt = [...b16(ç.length, ...kutu, ...uçlar, 0), ...bayrak, ...X, ...Y];
  while (bayt.length & 3) bayt.push(0);
  return { bayt, kutu, nokta: p.length, çevre: ç.length };
}

// yüz: hurufatOku()'nun verdiği harfler; harfler: [unicode, kod] çiftleri. → WOFF baytları
export function yazıTipi(ad, yüz, harfler, { kalın = false, eğik = false } = {}) {
  const taban = TABAN[ad], yükseklik = YÜKSEKLİK[ad];
  const sıralı = harfler.filter(([, k]) => yüz.has(k)).sort((a, b) => a[0] - b[0]);
  const kare = { en: 8, satır: Array.from({ length: 16 }, (_, y) => (y > 2 && y < 12 ? (y === 3 || y === 11 ? 126 : 66) : 0)) };
  const harf = [kare, ...sıralı.map(([, k]) => biçimle(yüz.get(k), { kalın, eğik, yükseklik }))];
  const şekiller = harf.map((h) => şekil(h, taban));
  const glyf = şekiller.flatMap((s) => s.bayt);
  const loca = [0];
  for (const s of şekiller) loca.push(loca.at(-1) + s.bayt.length);
  const enler = harf.map((h) => h.en * NOKTA);
  const kutu = [0, 1].map((i) => Math.min(...şekiller.map((s) => s.kutu[i]))).concat([2, 3].map((i) => Math.max(...şekiller.map((s) => s.kutu[i]))));
  const ortaEn = Math.round(enler.reduce((a, b) => a + b) / enler.length);
  const üst = taban * NOKTA, alt = (taban - yükseklik) * NOKTA;
  const biçim = (kalın ? 1 : 0) | (eğik ? 2 : 0);

  // cmap, 4. biçim: ardışık kodlar tek dilimdir
  const dilim = [];
  sıralı.forEach(([u], i) => {
    const d = dilim.at(-1);
    if (d && u === d.son + 1) d.son = u; else dilim.push({ ilk: u, son: u, no: i + 1 });
  });
  dilim.push({ ilk: 0xffff, son: 0xffff, no: 0 });
  const n = dilim.length, kat = 2 ** Math.floor(Math.log2(n));
  const alt4 = [...b16(n * 2, kat * 2, Math.log2(kat), (n - kat) * 2), ...b16(...dilim.map((d) => d.son)), 0, 0,
    ...b16(...dilim.map((d) => d.ilk)), ...b16(...dilim.map((d) => (d.no ? d.no - d.ilk : 1) & 0xffff)), ...b16(...dilim.map(() => 0))];

  const aile = `Mürekkep ${ad}`, altaile = ['Regular', 'Bold', 'Italic', 'Bold Italic'][biçim];
  const kayıt = [[1, aile], [2, altaile], [3, `${aile} ${altaile}`], [4, `${aile} ${altaile}`], [5, 'Version 1.0'], [6, `Murekkep${ad}-${altaile.replace(' ', '')}`]];
  let kay = 0;
  const adDizini = [], adVerisi = [];
  for (const [no, m] of kayıt) {
    const v = [...m].flatMap((h) => b16(h.charCodeAt(0)));
    adDizini.push(...b16(3, 1, 0x409, no, v.length, kay));
    adVerisi.push(...v);
    kay += v.length;
  }

  const tablolar = {
    'OS/2': [...b16(4, ortaEn, kalın ? 700 : 400, 5, 0, 640, 640, 0, 128, 640, 640, 0, 448, 64, 320, 0), ...new Array(10).fill(0),
      ...b32(0x27, 0, 0, 0), 0x4d, 0x52, 0x4b, 0x50, ...b16(biçim & 2 ? (kalın ? 0x21 : 0x01) : kalın ? 0x20 : 0x40, sıralı[0][0], Math.min(0xffff, sıralı.at(-1)[0]),
        üst, alt, 0, üst, -alt), ...b32(0x20000011, 0), ...b16(6 * NOKTA, 9 * NOKTA, 0, 32, 1)],
    cmap: [...b16(0, 1, 3, 1), ...b32(12), ...b16(4, alt4.length + 6, 0), ...alt4],
    glyf,
    head: [...b32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...b16(0x000b, EM), ...b32(0, 0x7c25b080, 0, 0x7c25b080), ...b16(...kutu, biçim, 8, 2, 1, 0)],
    hhea: [...b32(0x10000), ...b16(üst, alt, 0, Math.max(...enler), 0, 0, kutu[2], 1, 0, 0, 0, 0, 0, 0, 0, harf.length)],
    hmtx: enler.flatMap((e, i) => b16(e, şekiller[i].kutu[0])),
    loca: loca.flatMap((v) => b32(v)),
    maxp: [...b32(0x10000), ...b16(harf.length, Math.max(...şekiller.map((s) => s.nokta)), Math.max(...şekiller.map((s) => s.çevre)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: [...b16(0, kayıt.length, 6 + kayıt.length * 12), ...adDizini, ...adVerisi],
    post: [...b32(0x30000, eğik ? 0xfff20000 : 0), ...b16(-NOKTA * 2, NOKTA), ...b32(ad === 'Daktilo' ? 1 : 0, 0, 0, 0, 0)],
  };
  return woff(tablolar);
}

const topla = (b) => {
  let t = 0;
  for (let i = 0; i < b.length; i += 4) t = t + ((b[i] << 24 | (b[i + 1] ?? 0) << 16 | (b[i + 2] ?? 0) << 8 | (b[i + 3] ?? 0)) >>> 0) >>> 0;
  return t;
};

function woff(tablolar) {
  const adlar = Object.keys(tablolar).sort(), n = adlar.length;
  const dolgu = (b) => [...b, ...new Array(-b.length & 3).fill(0)];
  // Dosya toplamı, sıkıştırılmamış SFNT dizinine göre hesaplanıp head tablosuna yazılır.
  const kat = 2 ** Math.floor(Math.log2(n));
  const dizin = [...b32(0x10000), ...b16(n, kat * 16, Math.log2(kat), (n - kat) * 16)];
  let yer = 12 + 16 * n;
  for (const a of adlar) {
    dizin.push(...a.split('').map((h) => h.charCodeAt(0)), ...b32(topla(tablolar[a]), yer, tablolar[a].length));
    yer += dolgu(tablolar[a]).length;
  }
  let bütün = topla(dizin);
  for (const a of adlar) bütün = bütün + topla(tablolar[a]) >>> 0;
  const toplamlar = Object.fromEntries(adlar.map((a) => [a, topla(tablolar[a])]));
  tablolar.head.splice(8, 4, ...b32(0xb1b0afba - bütün >>> 0));

  const parça = adlar.map((a) => {
    const ham = Buffer.from(tablolar[a]), sıkı = deflateSync(ham, { level: 9 });
    return { a, ham, veri: sıkı.length < ham.length ? sıkı : ham };
  });
  let uç = 44 + 20 * n;
  const baş = [];
  for (const p of parça) {
    baş.push(...p.a.split('').map((h) => h.charCodeAt(0)), ...b32(uç, p.veri.length, p.ham.length, toplamlar[p.a]));
    uç += p.veri.length + (-p.veri.length & 3);
  }
  const üstbilgi = [...b32(0x774f4646, 0x10000, uç), ...b16(n, 0), ...b32(yer), ...b16(1, 0), ...b32(0, 0, 0, 0, 0)];
  return Buffer.concat([Buffer.from(üstbilgi), Buffer.from(baş), ...parça.flatMap((p) => [p.veri, Buffer.alloc(-p.veri.length & 3)])]);
}
