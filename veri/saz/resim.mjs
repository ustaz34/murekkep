// Taksimi mürekkeple çizer: her mızrap vuruşu bir fırça izidir; yüksekliği perdesi, kalınlığı
// sesinin gücüdür. Alttaki noktalar dem telleri, üstteki yazılar taksimin bölümleridir.
//
//   node veri/saz/resim.mjs hicaz 3 ud hicaz.svg

import { writeFileSync } from 'node:fs';
import { sazKur, sazDoldur, makamAdları, makamPerdesi, perdeAdı, sınama } from './saz.mjs';
import { yalın } from './dinlet.mjs';

const BÖLÜM = {
  a: 'açılış', Z: 'zemin', c: 'zemin', Q: 'asma karar', G: 'güçlü', M: 'meyan', m: 'meyan',
  N: 'geçki', Y: 'dönüş', r: 'karar',
};
const EN = 1280, SOL = 128, SAĞ = 24, SATIR = 216, SANİYE = 16, ÖRNEKLEME = 22050;

export function çiz(makam, tohum, çalgı) {
  sazKur(makam, tohum, çalgı);
  const h = new Int32Array(sınama.ÖBEK), izler = [], demler = [], bölümler = [];
  let iz = null, n = 0, bölüm = '';
  sınama.izle((ne, ince) => {
    const t = n / ÖRNEKLEME, b = BÖLÜM[String.fromCharCode(sınama.bölüm())];
    if (ne !== 3 && b !== bölüm) { bölümler.push([t, b]); bölüm = b; }
    if (ne === 1) izler.push(iz = []);
    if (ne === 3) demler.push([t, ince]);
  });
  for (let sürüyor = 1; sürüyor; n += h.length) {
    sürüyor = sazDoldur(h, h.length);
    const [ince, tepe] = sınama.tel(0);
    if (iz && tepe > 6e5) iz.push([n / ÖRNEKLEME, ince / 256 - sınama.RAST, tepe]);
  }
  sınama.izle(null);

  const süre = n / ÖRNEKLEME, satır = Math.ceil(süre / SANİYE), boy = 92 + satır * SATIR;
  const dizi = Array.from({ length: 16 }, (_, i) => makamPerdesi(i - 4) / 256 - sınama.RAST);
  const çalınan = izler.flat().map((i) => i[1]);
  const enPes = Math.min(...çalınan) - 5, enTiz = Math.max(...çalınan) + 5;
  const X = (t) => SOL + (t % SANİYE) / SANİYE * (EN - SOL - SAĞ);
  const Y = (t, k) => 80 + Math.floor(t / SANİYE) * SATIR + 26 + (enTiz - k) / (enTiz - enPes) * (SATIR - 70);
  const s = (x) => x.toFixed(1);
  const çıktı = [];
  for (let r = 0; r < satır; r++) {
    const t0 = r * SANİYE, x1 = r === satır - 1 ? X(süre) : EN - SAĞ;
    let önceki = 1e9, kenar = 0;
    dizi.forEach((k, i) => {
      if (k < enPes || k > enTiz) return;
      const ana = i === 4, y = Y(t0, k);
      çıktı.push(`<path d="M${SOL} ${s(y)}H${s(x1)}" stroke="#1d1a16" stroke-opacity="${ana ? 0.55 : 0.13}" stroke-width="${ana ? 1 : 0.7}"/>`);
      kenar = önceki - y < 10 && !kenar ? 58 : 0;       // sık perdelerin adları iki sütuna dağılır
      önceki = y;
      çıktı.push(`<text x="${SOL - 8 - kenar}" y="${s(y + 3)}" text-anchor="end" fill-opacity="${ana ? 1 : 0.62}">${perdeAdı(makamPerdesi(i - 4))}</text>`);
    });
  }
  for (const i of izler) {
    if (i.length < 3) continue;
    const en = (a) => 0.35 + 3.6 * Math.min(1, a / 1.1e7) ** 0.7, üst = [], alt = [];
    const r = Math.floor(i[0][0] / SANİYE);
    let sx = -9, sy = -9, sw = -9;
    i.forEach(([t, k, a], j) => {
      if (Math.floor(t / SANİYE) !== r) return;
      const x = X(t), y = Y(t, k), w = en(a) * Math.min(1, (j + 2) / 7);        // uç yumuşak değer
      if (j < i.length - 1 && x - sx < 7 && Math.abs(y - sy) < 0.35 && Math.abs(w - sw) < 0.25) return;
      sx = x; sy = y; sw = w;
      üst.push(`${s(x)} ${s(y - w)}`); alt.unshift(`${s(x)} ${s(y + w)}`);
    });
    çıktı.push(`<path d="M${üst.join('L')}L${alt.join('L')}Z"/>`);
  }
  for (const [t, k] of demler) çıktı.push(`<circle cx="${s(X(t))}" cy="${s(Y(t, enPes) + 8 + k * 5)}" r="${k ? 1.5 : 2.1}"/>`);
  for (const [t, b] of bölümler) çıktı.push(`<text x="${s(X(t))}" y="${s(Y(t, enTiz) - 9)}" fill="#a3281c" font-style="italic" font-size="13">${b}</text>`);
  const ad = makamAdları()[makam];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EN} ${boy}" font-family="Georgia, 'Times New Roman', serif" font-size="10.5" fill="#1d1a16">
<rect width="${EN}" height="${boy}" fill="#f7f2e6"/>
<text x="${SOL}" y="50" font-size="30">${ad} taksim</text>
<text x="${EN - SAĞ}" y="50" font-size="13" text-anchor="end" fill-opacity="0.7">${çalgı ? 'ud' : 'tanbur'}, tohum ${tohum}, ${Math.floor(süre / 60)} dakika ${Math.round(süre % 60)} saniye</text>
${çıktı.join('\n')}
</svg>
`;
}

if (import.meta.filename === process.argv[1]) {
  const [ad = '', tohum = '1', çalgı = 'tanbur', hedef = 'taksim.svg'] = process.argv.slice(2);
  const m = makamAdları().findIndex((a) => yalın(a) === yalın(ad));
  if (m < 0) { console.log('kullanım: node resim.mjs <makam> [tohum] [tanbur|ud] [dosya.svg]'); process.exit(1); }
  writeFileSync(hedef, çiz(m, +tohum, çalgı === 'ud' ? 1 : 0));
  console.log(hedef);
}
