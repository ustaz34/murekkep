// Taksimi mürekkeple çizer: her mızrap vuruşu bir fırça izidir; yüksekliği perdesi, kalınlığı
// sesinin gücüdür. Alttaki noktalar dem telleri, üstteki yazılar taksimin bölümleridir. Sazende
// sayfasında dereceler eşit aralıklı durur, burada perdelerin arası gerçek ölçüsündedir.
//
//   node veri/saz/resim.mjs hicaz 3 ud hicaz.svg

import { writeFileSync } from 'node:fs';
import { Saz, ÇALGILAR, yalın, istenenMakam } from './makinede.mjs';

const EN = 1280, SOL = 128, SAĞ = 24, SATIR = 216;
const MÜREKKEP = '#1d1a16', KÂĞIT = '#f7f2e6', KIRMIZI = '#a3281c';
const s = (x) => x.toFixed(1);

// Taksimi çalar; iz: ezgi telinin [an, perde (rasttan koma), genlik, yeni bir vuruş mu] noktaları
function dinle(saz, makam, tohum, çalgı) {
  const iz = [], demler = [], bölümler = [];
  let bölüm = '', süre = 0;
  for (const { an, vurulan } of saz.adımla(makam, tohum, çalgı)) {
    const ad = saz.metin(saz.dizi('Bölüm_adları', 12)[saz.oku('Bölüm')]), ezgide = vurulan.includes(0);
    if (vurulan.length) süre = an + 2;                // son çınlamanın başı da görünsün
    if (ezgide && ad !== bölüm) bölümler.push([an, bölüm = ad]);
    for (const t of vurulan) if (t) demler.push([an, t - 1]);
    if (!ezgide && !iz.length) continue;
    const tel = saz.dizi('Teller', 200, saz.sabit('TEL_BOYU') / 4 - 200);
    iz.push([an, saz.oku('Duyulan') / 256, tel.reduce((a, b) => Math.max(a, Math.abs(b)), 0), ezgide]);
  }
  return { süre, iz: iz.filter(([an]) => an < süre), demler, bölümler };
}

export function çiz(saz, makam, tohum, çalgı) {
  const { süre, iz, demler, bölümler } = dinle(saz, makam, tohum, çalgı);
  const satır = Math.round(süre / 16), SANİYE = süre / satır, boy = 92 + satır * SATIR;
  const uçta = (hangi, i) => iz.reduce((a, b) => hangi(a, b[i]), iz[0][i]);
  const enGür = uçta(Math.max, 2), enPes = uçta(Math.min, 1) - 5, enTiz = uçta(Math.max, 1) + 5;
  const satırı = (an) => Math.floor(an / SANİYE);
  const X = (an) => SOL + (an % SANİYE) / SANİYE * (EN - SOL - SAĞ);
  const Y = (an, koma) => 106 + satırı(an) * SATIR + (enTiz - koma) / (enTiz - enPes) * (SATIR - 70);

  const çıktı = [];
  const metin = (x, y, yazı, ek = '') => çıktı.push(`<text x="${s(x)}" y="${s(y)}"${ek}>${yazı}</text>`);
  const inen = [...saz.dizi('İnen', 16, -4)];
  for (let r = 0; r < satır; r++) {                   // perdelerin çizgileri ve adları
    const an = (r + 0.5) * SANİYE;
    let önceki = 1e9, kenar = 0;
    inen.forEach((ince, i) => {
      const koma = ince / 256, y = Y(an, koma);
      if (koma < enPes || koma > enTiz) return;
      çıktı.push(`<path class="${i === 4 ? 'durak' : 'perde'}" d="M${SOL} ${s(y)}H${EN - SAĞ}"/>`);
      kenar = önceki - y < 10 && !kenar ? 58 : 0;     // sık perdelerin adları iki sütuna dağılır
      önceki = y;
      metin(SOL - 8 - kenar, y + 3, saz.metin(saz.çağır('perde_adı', ince)), i === 4 ? ' class="ana"' : ' class="ad"');
    });
  }
  let üst = [], alt = [], j = 0, sx, sy, sw;
  const iziBitir = () => {
    if (üst.length > 1) çıktı.push(`<path d="M${üst.join('L')}L${alt.reverse().join('L')}Z"/>`);
    üst = []; alt = [];
  };
  iz.forEach(([an, koma, genlik, yeni], i) => {
    const dönüş = i && satırı(an) !== satırı(iz[i - 1][0]);      // satır bitti, iz sürüyor
    if (yeni || dönüş) { iziBitir(); sx = -99; }
    if (yeni) j = 0;
    const x = X(an), y = Y(an, koma), sonu = iz[i + 1]?.[3] ?? true;
    const w = (0.4 + 6 * (genlik / enGür) ** 0.8) * Math.min(1, ++j / 6);    // fırça yumuşak değer
    if (x - sx < 7 && Math.abs(y - sy) < 0.35 && Math.abs(w - sw) < 0.25 && !sonu) return;
    sx = x; sy = y; sw = w;
    üst.push(`${s(x)} ${s(y - w)}`);
    alt.push(`${s(x)} ${s(y + w)}`);
  });
  iziBitir();
  for (const [an, tel] of demler) {
    çıktı.push(`<circle cx="${s(X(an))}" cy="${s(Y(an, enPes) + 8 + tel * 5)}" r="${tel ? 1.5 : 2.1}"/>`);
  }
  for (const [an, b] of bölümler) metin(X(an), Y(an, enTiz) - 9, b, ' class="bölüm"');

  metin(SOL, 50, `${saz.makamlar[makam]} taksim`, ' font-size="30"');
  metin(EN - SAĞ, 50, `${ÇALGILAR[çalgı]}, tohum ${tohum}, ${süre / 60 | 0} dakika ${süre % 60 | 0} saniye`, ' class="künye"');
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
  const [ad, tohum = '1', çalgı = 'tanbur', hedef = 'taksim.svg'] = process.argv.slice(2);
  const saz = new Saz(), m = istenenMakam(saz, ad), ç = ÇALGILAR.indexOf(çalgı);
  if (m < 0 || ç < 0) {
    console.log('kullanım: node resim.mjs <makam> [tohum] [tanbur|ud] [dosya.svg]');
    console.log('makamlar: ' + saz.makamlar.map(yalın).join(', '));
    process.exit(1);
  }
  writeFileSync(hedef, çiz(saz, m, +tohum, ç));
  console.log(hedef);
}
