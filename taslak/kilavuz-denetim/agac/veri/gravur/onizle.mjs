// Gravürün önizlemeleri: resmin kendisi, ekran ve simge boyları, kâğıttaki hâli, uzaktan görünüşü.
//
//   node veri/gravur/onizle.mjs [dizin]       (olağan dizin: veri/gravur/onizleme)
//
// Kâğıdı makine kendi matbaasında basar; dökülen damlalar burada 10 nokta/mm çözünürlükle boyanır.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { png } from '../../araclar/ortak.mjs';
import { gravür, ÇİZİM, EN, BOY } from './gravur.mjs';
import { SİMGE_96, SİMGE_48, SİMGE_24, eni, svg } from './simge.mjs';

const DİZİN = process.argv[2] ?? fileURLToPath(new URL('./onizleme', import.meta.url));
mkdirSync(DİZİN, { recursive: true });
const yaz = (ad, { en, boy, gri }) => { writeFileSync(join(DİZİN, ad), png(gri, en, boy)); console.log(ad.padEnd(24), `${en} × ${boy}`); };

const kes = ({ en, gri }, x0, y0, g, b) => {
  const c = new Uint8Array(g * b);
  for (let y = 0; y < b; y++) c.set(gri.subarray((y0 + y) * en + x0, (y0 + y) * en + x0 + g), y * g);
  return { en: g, boy: b, gri: c };
};

// ---- resmin kendisi; kat = 2: iki kat büyük çizilip kenarları yumuşatılmış
function resim(ölçek, kat = 1, çizim = ÇİZİM) {
  const W = Math.round(EN * ölçek / 256), H = Math.round(BOY * ölçek / 256), en = W * kat, t = new Uint8Array(en * H * kat);
  gravür(t, en, H * kat, ölçek * kat, çizim);
  const gri = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let j = 0; j < kat; j++) for (let i = 0; i < kat; i++) v += t[(y * kat + j) * en + x * kat + i];
    gri[y * W + x] = 255 - Math.round(v / kat / kat);
  }
  return { en: W, boy: H, gri };
}
yaz('gravur.png', resim(256));
yaz('gravur-buyuk.png', resim(512, 2));

// ---- ekran ve simge boyları: yalnız siyah ile beyaz
const eşik = (r) => ({ ...r, gri: r.gri.map((v) => v > 127 ? 255 : 0) });
yaz('ekran-360x474.png', eşik(resim(131)));
// Yalnızca üst bölüm: kuleler ve uçan adam yarım kalacağına hiç çizilmez.
const üstte = ÇİZİM.split('\n').filter((s) => (s.charCodeAt(3) - 35) * 91 + s.charCodeAt(4) - 35 < 1080).join('\n');
yaz('ekran-360x300.png', kes(eşik(resim(131, 1, üstte)), 0, 0, 360, 300));
for (const s of [SİMGE_96, SİMGE_48, SİMGE_24]) {
  yaz(`simge-${eni(s)}.png`, { en: eni(s), boy: s.length, gri: Uint8Array.from(s.join(''), (h) => h === '#' ? 0 : 255) });
}
writeFileSync(join(DİZİN, 'simge.svg'), svg(SİMGE_96, 3));

// ---- kâğıt: her noktada mürekkebin örttüğü alan, 0 … 1
const { bastır, kâğıtBiçimi } = await import('../../okuyucu/araclar/bas.mjs');
const PPM = 10, ALT = 4;                                               // nokta/mm; kenar yumuşatma: 4 × 4
function boya({ en: kEn, boy: kBoy, damlalar }) {
  const en = kEn * PPM / 100, boy = kBoy * PPM / 100, alan = new Float32Array(en * boy);
  for (const [mx, my, çap] of damlalar) {                               // eksi çap kâğıt rengidir
    const x = mx * PPM / 100, y = my * PPM / 100, r = Math.abs(çap) * PPM / 200;
    for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) {
      let n = 0;
      for (let k = 0; k < ALT * ALT; k++) n += Math.hypot(i + (k % ALT + 0.5) / ALT - x, j + ((k / ALT | 0) + 0.5) / ALT - y) < r;
      const p = j * en + i, a = n / ALT / ALT;
      alan[p] = çap > 0 ? 1 - (1 - alan[p]) * (1 - a) : alan[p] * (1 - a);
    }
  }
  return { en, boy, alan };
}

// Gözün uzaktan gördüğü: ışık doğrusal ortalanır, sonra ekranın eğrisine çevrilir.
function uzaktan({ en, boy, alan }, W) {
  const H = Math.round(boy * W / en), top = new Float64Array(W * H), n = new Float64Array(W * H);
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) {
    const p = Math.floor((y + 0.5) * H / boy) * W + Math.floor((x + 0.5) * W / en);
    top[p] += alan[y * en + x]; n[p]++;
  }
  const gri = Uint8Array.from(top, (v, p) => {
    const ışık = 1 - 0.94 * v / n[p];
    return Math.round(255 * (ışık <= 0.0031308 ? 12.92 * ışık : 1.055 * ışık ** (1 / 2.4) - 0.055));
  });
  return { en: W, boy: H, gri };
}

const A4 = boya(bastır()[0]), düz = { en: A4.en, gri: Uint8Array.from(A4.alan, (v) => 255 - Math.round(v * 255)) };
yaz('kagit.png', uzaktan(A4, 1050));
yaz('kagit-uzaktan.png', uzaktan(A4, 240));                             // üç metreden: A4'ün eni 4 derece, göz bir derecede 60 nokta ayırır

// Bire bir parçalar; ortaları resmin biriminde
const { m, ara, göze, sol, üst } = kâğıtBiçimi(), birim = ((56 * m + 10 + ara) * 256 / EN | 0) / 256 * göze * PPM / 100;
for (const [ad, x, y] of [['goz', 262, 425], ['manto', 330, 190], ['kule', 190, 700], ['yazi', 540, 740]]) {
  yaz(`kagit-${ad}.png`, kes(düz, Math.round(sol * PPM / 100 + x * birim) - 450, Math.round(üst * PPM / 100 + y * birim) - 450, 900, 900));
}
