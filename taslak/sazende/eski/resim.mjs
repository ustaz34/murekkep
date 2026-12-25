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
const MÜREKKEP = '#1d1a16', KÂĞIT = '#f7f2e6', KIRMIZI = '#a3281c';
const komaya = (ince) => ince / 256 - sınama.RAST;
const s = (x) => x.toFixed(1);

// Taksimi çalar; izler: her vuruşun [an, perde, tepe] noktaları
function dinle(makam, tohum, çalgı) {
  sazKur(makam, tohum, çalgı);
  const ses = new Int32Array(sınama.ÖBEK), izler = [], demler = [], bölümler = [];
  let iz = null, n = 0, bölüm = '';
  sınama.izle((ne, ince) => {
    const an = n / ÖRNEKLEME, b = BÖLÜM[String.fromCharCode(sınama.bölüm())];
    if (ne !== 3 && b !== bölüm) { bölümler.push([an, b]); bölüm = b; }
    if (ne === 1) izler.push(iz = []);
    if (ne === 3) demler.push([an, ince]);
  });
  for (let sürüyor = 1; sürüyor; n += ses.length) {
    sürüyor = sazDoldur(ses, ses.length);
    const [ince, tepe] = sınama.tel(0);
    if (iz && tepe > 6e5) iz.push([n / ÖRNEKLEME, komaya(ince), tepe]);
  }
  sınama.izle(null);
  const süre = 1 + Math.max(iz.at(-1)[0], demler.at(-1)[0]);           // son çınlama çizilmez
  return { süre, izler: izler.filter((i) => i.length > 2), demler, bölümler };
}

export function çiz(makam, tohum, çalgı) {
  const { süre, izler, demler, bölümler } = dinle(makam, tohum, çalgı);
  const satır = Math.ceil(süre / SANİYE), boy = 92 + satır * SATIR;
  const çalınan = izler.flat().map((i) => i[1]);
  const enPes = Math.min(...çalınan) - 5, enTiz = Math.max(...çalınan) + 5;
  const X = (an) => SOL + (an % SANİYE) / SANİYE * (EN - SOL - SAĞ);
  const Y = (an, koma) => 106 + Math.floor(an / SANİYE) * SATIR
    + (enTiz - koma) / (enTiz - enPes) * (SATIR - 70);

  const çıktı = [];
  const metin = (x, y, yazı, ek = '') => {
    çıktı.push(`<text x="${s(x)}" y="${s(y)}"${ek}>${yazı}</text>`);
  };
  for (let r = 0; r < satır; r++) {                   // perdelerin çizgileri ve adları
    const an = r * SANİYE, uç = r === satır - 1 ? X(süre) : EN - SAĞ;
    let önceki = 1e9, kenar = 0;
    for (let d = -4; d < 12; d++) {
      const koma = komaya(makamPerdesi(d)), y = Y(an, koma);
      if (koma < enPes || koma > enTiz) continue;
      çıktı.push(`<path class="${d ? 'perde' : 'durak'}" d="M${SOL} ${s(y)}H${s(uç)}"/>`);
      kenar = önceki - y < 10 && !kenar ? 58 : 0;     // sık perdelerin adları iki sütuna dağılır
      önceki = y;
      metin(SOL - 8 - kenar, y + 3, perdeAdı(makamPerdesi(d)), d ? ' class="ad"' : ' class="ana"');
    }
  }
  for (const iz of izler) {
    const üst = [], alt = [], r = Math.floor(iz[0][0] / SANİYE);
    let sx = -9, sy = -9, sw = -9;
    iz.forEach(([an, koma, tepe], j) => {
      if (Math.floor(an / SANİYE) !== r) return;
      const x = X(an), y = Y(an, koma);
      let w = 0.35 + 3.6 * Math.min(1, tepe / 1.1e7) ** 0.7;
      w *= Math.min(1, (j + 2) / 7);                  // fırçanın ucu yumuşak değer
      const durgun = x - sx < 7 && Math.abs(y - sy) < 0.35 && Math.abs(w - sw) < 0.25;
      if (durgun && j < iz.length - 1) return;
      sx = x; sy = y; sw = w;
      üst.push(`${s(x)} ${s(y - w)}`);
      alt.unshift(`${s(x)} ${s(y + w)}`);
    });
    çıktı.push(`<path d="M${üst.join('L')}L${alt.join('L')}Z"/>`);
  }
  for (const [an, tel] of demler) {
    const y = Y(an, enPes) + 8 + tel * 5;
    çıktı.push(`<circle cx="${s(X(an))}" cy="${s(y)}" r="${tel ? 1.5 : 2.1}"/>`);
  }
  for (const [an, b] of bölümler) metin(X(an), Y(an, enTiz) - 9, b, ' class="bölüm"');

  const dakika = `${süre / 60 | 0} dakika ${süre % 60 | 0} saniye`;
  metin(SOL, 50, `${makamAdları()[makam]} taksim`, ' font-size="30"');
  metin(EN - SAĞ, 50, `${çalgı ? 'ud' : 'tanbur'}, tohum ${tohum}, ${dakika}`, ' class="künye"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EN} ${boy}">
<style>
  svg { font: 10.5px Georgia, 'Times New Roman', serif; fill: ${MÜREKKEP} }
  .perde { stroke: ${MÜREKKEP}; stroke-opacity: .13; stroke-width: .7 }
  .durak { stroke: ${MÜREKKEP}; stroke-opacity: .55 }
  .ad, .ana { text-anchor: end }
  .ad { fill-opacity: .62 }
  .bölüm { font: italic 13px Georgia, 'Times New Roman', serif; fill: ${KIRMIZI} }
  .künye { font-size: 13px; text-anchor: end; fill-opacity: .7 }
</style>
<rect width="${EN}" height="${boy}" fill="${KÂĞIT}"/>
${çıktı.join('\n')}
</svg>
`;
}

if (import.meta.filename === process.argv[1]) {
  const [ad = '', tohum = '1', çalgı = 'tanbur', hedef = 'taksim.svg'] = process.argv.slice(2);
  const m = makamAdları().findIndex((a) => yalın(a) === yalın(ad));
  if (m < 0) {
    console.log('kullanım: node resim.mjs <makam> [tohum] [tanbur|ud] [dosya.svg]');
    process.exit(1);
  }
  writeFileSync(hedef, çiz(m, +tohum, çalgı === 'ud' ? 1 : 0));
  console.log(hedef);
}
