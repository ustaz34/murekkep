// Röntgen sayfası: büyüteç kâğıdın üstünde gezer, altındaki noktaların ne taşıdığı yanında yazar.
//
// Kâğıt kapaktakinin aynıdır. İşçi filmi çeker (js/rontgen.js); gerisi, büyütecin durduğu gözeye
// bakıp bulunanı göstermektir. Bakılan yer adrese yazılır: rontgen.html#yaprak.göze.sıra
import { sayfayıÇevir, dilDeğiştir, sözcük, sayı, süslü } from './diller.js';
import { ölçüleriKur, renkler } from './olcu.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, haritaBoyu, yaprakYeri, kâğıdıÇiz } from './kagit.js';
import { bak, çevre, bedel, dosyanınYeri } from '../js/rontgen.js';
import { kalemiAç, düzenle, Yazı } from './hattat.js';
import { İşçi } from './isci.js';

const bul = (s) => document.querySelector(s);
const öğe = (ad, özellik = {}, ...içi) => { const o = Object.assign(document.createElement(ad), özellik); o.append(...içi); return o; };
const baytlar = (b64) => Uint8Array.from(atob(b64), (h) => h.charCodeAt(0));
const açılmış = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

const BÜYÜTEÇ = 200, YAKINLIK = 11;              // büyütecin eni ve bir gözenin içindeki boyu (CSS pikseli)
const SATIR = 7;                                 // gösterilen kaynak satırı

const gömülü = JSON.parse(bul('#gömülü').textContent), { biçim } = gömülü;
const işçi = new İşçi(bul('#röntgen-işçisi').textContent);
const a4 = bul('.a4'), baskı = bul('.baskı'), işaret = bul('.işaret'), mercek = bul('.büyüteç');
const { en: HEN, boy: HBOY } = haritaBoyu(biçim), S = 28 * biçim.m + 5, T = 28 * biçim.n + 5;

let kâğıt = null, film = null, bulgu = null, seçiliDosya = null;
let yer = { x: HEN >> 1, y: HBOY >> 1 };          // büyütecin ortasındaki göze (haritada)

// ---------------------------------------------------------------- kâğıt ile haritanın yerleri

const kâğıtta = ({ x, y }) => ({ x: (biçim.sol + x * biçim.göze) / KÂĞIT_ENİ, y: (biçim.üst + y * biçim.göze) / KÂĞIT_BOYU });
const haritada = (x, y) => ({
  x: Math.max(0, Math.min(HEN - 1, Math.round((x * KÂĞIT_ENİ - biçim.sol) / biçim.göze))),
  y: Math.max(0, Math.min(HBOY - 1, Math.round((y * KÂĞIT_BOYU - biçim.üst) / biçim.göze))),
});
// Haritadaki göze hangi yaprağın hangi gözesi? Yaprakların arasında no −1'dir.
function yaprakta({ x, y }) {
  const sağ = x >= S + biçim.ara, alt = y >= T + biçim.ara, a = x - sağ * (S + biçim.ara), b = y - alt * (T + biçim.ara);
  return a < S && b < T ? { no: sağ + 2 * alt, x: a, y: b } : { no: -1 };
}
const gözenin = (no, g) => { const [x0, y0] = yaprakYeri(biçim, no); return { x: x0 + g % S, y: y0 + Math.floor(g / S) }; };

// ---------------------------------------------------------------- bakmak

function git(yeni, yaz = true) {
  yer = { x: Math.max(0, Math.min(HEN - 1, yeni.x)), y: Math.max(0, Math.min(HBOY - 1, yeni.y)) };
  if (!film) { çiz(); return; }
  const { no, x, y } = yaprakta(yer);
  bulgu = no < 0 ? { tür: 'ara', no } : { no, x, y, ...bak(film, no, x, y) };
  seçiliDosya = bulgu.tür === 'kaynak' ? çevre(film, bulgu, 1)?.ad : null;
  çiz();
  if (yaz) history.replaceState(null, '', no < 0 ? '#' : `#${no + 1}.${x}.${y}`);
}

let sırada = false;
function çiz() {
  if (sırada) return;
  sırada = true;
  requestAnimationFrame(() => { sırada = false; mercekÇiz(); işaretle(); anlat(); });
}

// ---------------------------------------------------------------- anlatmak

const doldur = (o, ...içi) => o.replaceChildren(...içi);

function anlat() {
  if (!bulgu) return;
  const b = bulgu, { tür } = b, ç = çevre(film, b, SATIR);
  bul('.kaynak').hidden = !ç;
  if (ç) kaynağıYaz(ç, b);
  const ne = tür === 'sözcük' ? sözcük('röntgen.sözcük', { ne: sözcük('röntgen.sözcükler')[b.kaçıncı], sayı: sayı(b.sayı) })
    : tür === 'kaynak' ? sözcük('röntgen.kaynak') : sözcük(`röntgen.${tür}`, { k: film?.k });
  if (bul('.ne').textContent !== ne) bul('.ne').textContent = ne;
  // Ekran okuyucuya: hangi dosya, hangi satır, hangi harfler
  bul('[role=status]').textContent = tür === 'kaynak' && ç ? `${ç.ad}, ${bul('.yer i').textContent}: ${film.metin.slice(b.harf, b.son)}` : ne;
  doldur(bul('.yol'), ...(b.değerler ? yolu(b) : []));
  for (const d of bul('.adlar').children) d.classList.toggle('seçili', d.dataset.ad === seçiliDosya);
}

function yolu(b) {
  const madde = (ad, değer, ...ek) => öğe('li', {}, ...ek, öğe('p', {}, süslü(sözcük(`röntgen.yol.${ad}`, değer))));
  const v = b.değerler[b.no], ötekiler = b.değerler.filter((_, i) => i !== b.no);
  // Sekiz göze, örtüsü ve altından çıkan bayt; kâğıttaki sırasıyla
  const bitler = (n) => Array.from({ length: 8 }, (_, i) => n >> i & 1), ham = bitler(v ^ b.örtü);
  const sıra = (dizi, not, çiz = (x) => String(x)) => öğe('tr', {}, ...dizi.map((x, i) => öğe('td', { className: i === b.bit ? 'bu' : '' }, çiz(x))), öğe('th', {}, not));
  const çizelge = öğe('table', {}, öğe('tbody', {}, sıra(ham, sözcük('röntgen.göze'), (x) => öğe('i', { className: x ? 'dolu' : 'boş' })),
    sıra(bitler(b.örtü), sözcük('röntgen.örtü')), sıra(bitler(v), sözcük('röntgen.değer', { v }))));
  const yol = [
    madde('bayt', {}, çizelge),
    madde('öbek', { öbek: b.öbek + 1, B: film.B, hata: film.p >> 1 }),
    madde('eşlik', {}, öğe('p', { className: 'hesap' }, `${ötekiler.join(' ^ ')} = ${v}`)),
  ];
  if (b.harf !== undefined) {
    const bit = (b.adres - film.akış) * 8, n = b.son - b.harf;
    yol.push(madde('sayı', { n: sayı((film.görüntü.length - film.akış) * 8), i: sayı(bit + 1) }));
    if (b.tür === 'kaynak') yol.push(madde('harf', { n, ortalama: sayı(Math.round(bedel(film, film.arşiv, film.metin.length) / (film.metin.length - film.arşiv) * 10) / 10) }));
  }
  return yol;
}

// Kaynak satırları. Her harfin altındaki çubuk, o harfin kâğıtta tuttuğu nokta sayısıdır.
function kaynağıYaz(ç, b) {
  const kap = bul('.satırlar'), pre = kap.querySelector('pre'), tuval = kap.querySelector('canvas');
  bul('.yer b').textContent = ç.ad ?? sözcük(`röntgen.ad.${b.tür}`);
  const n = ç.no + ç.satırlar.findLastIndex((s) => s.yer <= b.harf);
  bul('.yer i').textContent = !ç.ad ? '' : n ? sözcük('röntgen.satır', { n }) : sözcük('röntgen.adı');
  const kod = b.tür === 'kod' || b.tür === 'tohum' || b.tür === 'model', harfEni = ölçü.harf, sığan = Math.floor(kap.clientWidth / harfEni);
  const satırı = ç.satırlar.find((s) => ç.baş >= s.yer && ç.baş <= s.yer + s.metin.length) ?? ç.satırlar[0];
  const kayma = kod ? 0 : Math.max(0, Math.min(ç.son - satırı.yer + 4, satırı.metin.length + 1) - sığan);
  const seçili = (yer) => yer >= ç.baş && yer < ç.son;
  doldur(pre, ...ç.satırlar.map((s) => {
    if (kod) return öğe('div', { className: seçili(s.yer) ? 'seçili' : '' }, öğe('span', {}, s.yer.toString(16).toUpperCase().padStart(5, '0')), `  ${s.metin}`);
    const a = Math.max(0, Math.min(s.metin.length, ç.baş - s.yer)), z = Math.max(0, Math.min(s.metin.length, ç.son - s.yer)), k = (x) => Math.max(kayma, x);
    const parça = [s.metin.slice(kayma, k(a)), s.metin.slice(k(a), k(z)), s.metin.slice(k(z), kayma + sığan)];
    // Satır sonu da bir harftir
    const uç = seçili(s.yer + s.metin.length) ? öğe('mark', { className: 'uç' }, ' ') : '';
    return öğe('div', {}, parça[0], parça[1] ? öğe('mark', {}, parça[1]) : '', parça[2], uç || (s.metin.slice(kayma) ? '' : ' '));
  }));
  const d = devicePixelRatio || 1, n1 = Math.round(ölçü.n1 * d), en = Math.round(kap.clientWidth * d), boy = Math.round(kap.clientHeight * d);
  tuval.width = en; tuval.height = boy;
  if (kod || b.tür !== 'kaynak') return;
  const t = tuval.getContext('2d'), r = renkler().mürekkep, adım = harfEni * d;
  t.fillStyle = `rgb(${r.r} ${r.g} ${r.b})`;
  ç.satırlar.forEach((s, i) => {
    const üst = Math.round((i * ölçü.satır + ölçü.harfBoyu) * d);
    for (let j = kayma; j <= s.metin.length && j < kayma + sığan; j++) {
      const nokta = Math.round(bedel(film, s.yer + j)), x = Math.round((j - kayma) * adım), sol = x + n1, g = Math.round(adım) - 2 * n1;
      if (seçili(s.yer + j)) t.fillRect(sol, üst, g, nokta * n1);
      else for (let q = 0; q < nokta; q++) for (let p = q & 1; p * n1 < g; p += 2) t.fillRect(sol + p * n1, üst + q * n1, n1, n1);
    }
  });
}

// ---------------------------------------------------------------- kâğıdın üstündekiler

const ölçü = { n1: 1, harf: 8, satır: 32, harfBoyu: 17 };
function ölç() {
  ölçüleriKur();
  ölçü.n1 = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--n1'));
  // Bir harfin eni ile bir satırın boyu, görünmeyen bir satırdan ölçülür
  const sına = öğe('div', {}, öğe('span', {}, '0'.repeat(50))), pre = öğe('pre', { className: 'saklı' }, sına), kaynak = bul('.kaynak'), gizli = kaynak.hidden;
  kaynak.hidden = false;
  bul('.satırlar').append(pre);
  ölçü.harf = sına.firstChild.getBoundingClientRect().width / 50;
  ölçü.satır = sına.getBoundingClientRect().height;
  ölçü.harfBoyu = 17 * ölçü.n1;
  pre.remove();
  kaynak.hidden = gizli;
}

// Büyüteç: ortasında bakılan göze; o gözenin baytını taşıyan sekiz göze çerçeve içindedir.
function mercekÇiz() {
  if (!kâğıt) return;
  const d = devicePixelRatio || 1, n = Math.round(BÜYÜTEÇ * d), r = renkler(), yaz = (k) => `rgb(${k.r} ${k.g} ${k.b})`;
  const ölçek = YAKINLIK * d / biçim.göze, o = kâğıtta(yer), X = o.x * KÂĞIT_ENİ * ölçek, Y = o.y * KÂĞIT_BOYU * ölçek;
  const resim = kâğıdıÇiz(kâğıt, biçim, { en: n, boy: n, ölçek, x0: X - n / 2, y0: Y - n / 2, kâğıt: r.kâğıt.abgr, mürekkep: r.mürekkep.abgr });
  if (mercek.width !== n) mercek.width = mercek.height = n;
  const ç = mercek.getContext('2d'), kat = YAKINLIK * d, R = BÜYÜTEÇ / 2;
  ç.globalCompositeOperation = 'source-over';
  ç.putImageData(resim, 0, 0);
  if (bulgu?.bayt !== undefined && bulgu.no >= 0) {
    // Baytın gözeleri; yan yana olanlar tek çerçevede toplanır
    const yerler = bulgu.tür === 'künye' ? film.kunyeYeri : film.govdeYeri, çerçeveler = [];
    for (let i = 0; i < 8; i++) {
      const g = gözenin(bulgu.no, yerler[bulgu.bayt * 8 + i]), s = çerçeveler.at(-1);
      if (s && s.y === g.y && s.x + s.en === g.x) s.en++; else çerçeveler.push({ ...g, en: 1 });
    }
    // Önce kâğıt renginde kalın bir kenar, üstüne mürekkeple ince çizgi: koyu yerde de seçilsin
    for (const [renk, kalın, taş] of [[yaz(r.kâğıt), 4, 4 * d], [yaz(r.mürekkep), 2, 2 * d]]) {
      ç.strokeStyle = ç.fillStyle = renk; ç.lineWidth = kalın * d;
      for (const s of çerçeveler) ç.strokeRect(n / 2 + (s.x - yer.x - 0.5) * kat - taş, n / 2 + (s.y - yer.y - 0.5) * kat - taş, s.en * kat + 2 * taş, kat + 2 * taş);
      // Bakılan gözeyi iki ok gösterir
      for (const yön of [-1, 1]) {
        const uç = n / 2 + yön * (kat / 2 + 4 * d), geri = uç + yön * 9 * d;
        ç.beginPath(); ç.moveTo(n / 2, uç); ç.lineTo(n / 2 - 5 * d, geri); ç.lineTo(n / 2 + 5 * d, geri); ç.closePath();
        if (kalın > 2) ç.stroke(); else ç.fill();
      }
    }
  }
  const halka = (yarı, kalın, renk) => { ç.beginPath(); ç.arc(n / 2, n / 2, yarı * d, 0, 7); ç.lineWidth = kalın * d; ç.strokeStyle = renk; ç.stroke(); };
  ç.globalCompositeOperation = 'destination-in';
  ç.beginPath(); ç.arc(n / 2, n / 2, (R - 1) * d, 0, 7); ç.fill();
  ç.globalCompositeOperation = 'source-over';
  halka(R - 5, 4, yaz(r.kâğıt)); halka(R - 2.5, 5, yaz(r.mürekkep)); halka(R - 8, 1, yaz(r.mürekkep));
  mercek.style.transform = `translate(${Math.round((o.x * a4.clientWidth - R) * d) / d}px, ${Math.round((o.y * a4.clientHeight - R) * d) / d}px)`;
  mercek.classList.add('açık');
}

// Öbeğin öteki baytları halkayla, seçilen dosyanın yeri çevresi soluklaştırılarak gösterilir.
let üstünde = null;                              // adının üstünde durulan dosya
function işaretle() {
  const d = devicePixelRatio || 1, en = Math.round(a4.clientWidth * d), boy = Math.round(a4.clientHeight * d), r = renkler();
  if (işaret.width !== en || işaret.height !== boy) { işaret.width = en; işaret.height = boy; }
  const ç = işaret.getContext('2d');
  ç.clearRect(0, 0, en, boy);
  if (!film) return;
  const nokta = (g) => { const k = kâğıtta(g); return [k.x * en, k.y * boy]; };
  if (üstünde) {
    // Dosyanın dışında kalan her yere kâğıt renginde seyrek noktalar serpilir
    const adım = Math.max(2, Math.round(1.5 * d)), kap = new Path2D();
    const kutu = (no, y1, y2, x1 = 0, x2 = S - 1) => { const [x0, y0] = yaprakYeri(biçim, no), a = nokta({ x: x0 + x1 - 0.5, y: y0 + y1 - 0.5 }), b = nokta({ x: x0 + x2 + 0.5, y: y0 + y2 + 0.5 }); kap.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
    for (const { no, baş, son } of dosyanınYeri(film, üstünde)) {
      const a = film.govdeYeri[baş * 8], b = film.govdeYeri[son * 8 - 1], y1 = Math.floor(a / S), y2 = Math.floor(b / S);
      if (y1 === y2) { kutu(no, y1, y1, a % S, b % S); continue; }
      kutu(no, y1, y1, a % S, S - 1); if (y2 > y1 + 1) kutu(no, y1 + 1, y2 - 1); kutu(no, y2, y2, 0, b % S);
    }
    const seyrek = document.createElement('canvas'), k = r.kâğıt;
    seyrek.width = seyrek.height = 4 * adım;
    const s = seyrek.getContext('2d');
    s.fillStyle = `rgb(${k.r} ${k.g} ${k.b})`; s.fillRect(0, 0, 4 * adım, 4 * adım);
    s.clearRect(0, 0, adım, adım); s.clearRect(2 * adım, 2 * adım, adım, adım);
    ç.fillStyle = ç.createPattern(seyrek, 'repeat'); ç.fillRect(0, 0, en, boy);
    ç.save(); ç.clip(kap); ç.clearRect(0, 0, en, boy); ç.restore();
    return;
  }
  if (bulgu?.bayt === undefined || bulgu.no < 0) return;
  const { B } = film, yerler = bulgu.tür === 'künye' ? Array.from({ length: 64 }, (_, i) => film.kunyeYeri[i * 8])
    : bulgu.öbek === undefined ? [] : Array.from({ length: 255 }, (_, i) => film.govdeYeri[(bulgu.öbek + i * B) * 8 + 3]);
  for (const [renk, yarı, kalın] of [[r.kâğıt, 3, 3.4], [r.mürekkep, 3, 1.4]]) {
    ç.strokeStyle = `rgb(${renk.r} ${renk.g} ${renk.b})`; ç.lineWidth = kalın * d;
    ç.beginPath();
    for (const g of yerler) { const [x, y] = nokta(gözenin(bulgu.no, g)); ç.moveTo(x + yarı * d, y); ç.arc(x, y, yarı * d, 0, 7); }
    // Eşi olan baytlar: öteki yaprakların aynı yeri, kare içinde
    if (bulgu.değerler) for (let no = 0; no < 4; no++) if (no !== bulgu.no) { const [x, y] = nokta(gözenin(no, bulgu.y * S + bulgu.x)); ç.rect(x - 5 * d, y - 5 * d, 10 * d, 10 * d); }
    ç.stroke();
  }
}

// ---------------------------------------------------------------- adlar

const dosyaAdı = (f) => f.ad;
// Dosyanın kâğıttaki ilk gözesi
function başı(f) { const [{ no, baş }] = dosyanınYeri(film, f); return { no, ...gözenin(no, film.govdeYeri[baş * 8]) }; }

function adDüğmesi(f, kap) {
  const { no, x, y } = başı(f), d = öğe('button', { type: 'button', className: 'bağ' }, dosyaAdı(f), ...kap(f));
  d.dataset.ad = f.ad;
  const göster = (evet) => { üstünde = evet ? f : null; mercek.classList.toggle('açık', !evet); işaretle(); };
  d.addEventListener('click', () => { göster(false); git({ x, y }); if (!yanYana()) a4.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  d.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') göster(true); });
  d.addEventListener('pointerleave', () => göster(false));
  d.addEventListener('focus', () => göster(d.matches(':focus-visible')));
  d.addEventListener('blur', () => göster(false));
  return { d, no, x, y };
}

const yanYana = () => matchMedia('(min-width: 1180px)').matches;

// Geniş ekranda adlar kâğıdın iki yanına, başladıkları sıranın hizasına yazılır; sıkışanlar kayar
// ve bir iple yerlerine bağlanır. Dar ekranda hepsi sayfanın sonundaki dizindedir.
function adlarıDiz() {
  if (!film) return;
  const kap = bul('.adlar'), ip = bul('.ipler'), dizin = bul('.dizin div');
  kap.replaceChildren(); dizin.replaceChildren();
  const bayt = (f) => Math.round(bedel(film, f.baş, f.son) / 8);
  for (const f of film.dosyalar) dizin.append(adDüğmesi(f, () => [öğe('i', {}, ` ${sayı(bayt(f))}`)]).d);
  ip.hidden = kap.hidden = !yanYana();
  if (kap.hidden) return;
  const d = devicePixelRatio || 1, levha = kap.parentElement.getBoundingClientRect(), kutu = a4.getBoundingClientRect();
  ip.width = Math.round(levha.width * d); ip.height = Math.round(levha.height * d);
  const ç = ip.getContext('2d'), r = renkler().mürekkep, n1 = ölçü.n1, aralık = 16 * n1;
  ç.fillStyle = `rgb(${r.r} ${r.g} ${r.b})`;
  const üst = kutu.top - levha.top, sol = kutu.left - levha.left, sağ = sol + kutu.width;
  const kenar = kâğıtta({ x: -2, y: 0 }).x * kutu.width;
  for (const solda of [true, false]) {
    const adlar = film.dosyalar.map((f) => adDüğmesi(f, () => [])).filter(({ no }) => (no % 2 === 0) === solda);
    const istenen = adlar.map(({ y }) => üst + kâğıtta({ x: 0, y }).y * kutu.height), konan = [...istenen];
    // Aşağı it, sonra taşanı yukarı çek
    for (let i = 1; i < konan.length; i++) konan[i] = Math.max(konan[i], konan[i - 1] + aralık);
    for (let i = konan.length - 1, son = levha.height - aralık / 2; i >= 0; i--) { konan[i] = Math.min(konan[i], son); son = konan[i] - aralık; }
    adlar.forEach(({ d: düğme }, i) => {
      kap.append(düğme);
      düğme.style.top = `${konan[i] - aralık / 2}px`;
      düğme.style[solda ? 'right' : 'left'] = `${(solda ? levha.width - sol : sağ) + 22}px`;
      // İp: addan kâğıdın içindeki yerine, noktalardan
      const x1 = solda ? sol - 18 : sağ + 18, x2 = solda ? sol + kenar : sağ - kenar, adım = 2 * Math.max(1, Math.round(n1 * d));
      const uzun = Math.abs(x2 - x1) * d, yön = Math.sign(x2 - x1), k = adım / 2;
      for (let t = 0; t <= uzun; t += adım) {
        const u = Math.min(1, t / (18 * d)), y = konan[i] + (istenen[i] - konan[i]) * u;
        ç.fillRect(Math.round(x1 * d + yön * t), Math.round(y * d), k, k);
      }
    });
  }
}

// ---------------------------------------------------------------- büyüteci gezdirmek

function dinle() {
  let tutan = null;
  const taşı = (e) => {
    const k = a4.getBoundingClientRect(), kaldır = e.pointerType === 'touch' ? BÜYÜTEÇ * 0.62 : 0;     // parmak, baktığı yeri örtmesin
    git(haritada((e.clientX - k.left) / k.width, (e.clientY - k.top - kaldır) / k.height), false);
  };
  a4.addEventListener('pointerdown', (e) => { tutan = e.pointerId; a4.setPointerCapture(tutan); taşı(e); });
  a4.addEventListener('pointermove', (e) => { if (tutan === e.pointerId) taşı(e); });
  const bırak = (e) => { if (tutan === e.pointerId) { tutan = null; git(yer); } };
  a4.addEventListener('pointerup', bırak);
  a4.addEventListener('pointercancel', bırak);
  a4.addEventListener('keydown', (e) => {
    const y = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = e.shiftKey ? 8 : 1;
    if (!y) return;
    e.preventDefault();
    git({ x: yer.x + y[0] * n, y: yer.y + y[1] * n });
  });
  bul('[data-iş="rastgele"]').addEventListener('click', rastgele);
  bul('[data-iş="dil"]').addEventListener('click', () => { dilDeğiştir(); adlandır(); başlığıYaz(); adlarıDiz(); anlat(); });
  // Telefonda sayfa kaydırılınca pencerenin yalnız boyu oynar; kâğıt o zaman yeniden basılmaz.
  let saat = 0, son = '';
  const boyutlar = () => `${innerWidth} ${devicePixelRatio} ${a4.clientWidth}`;
  addEventListener('resize', () => { clearTimeout(saat); saat = setTimeout(() => { if (son !== (son = boyutlar())) kur(); }, 120); });
  son = boyutlar();
  addEventListener('hashchange', adrestekineBak);
}

// Kaynak taşıyan bir nokta: taşıdığı harfler okunur bir şey olsun
function rastgele() {
  for (let i = 0; i < 200; i++) {
    const g = { x: Math.floor(Math.random() * HEN), y: Math.floor(Math.random() * HBOY) }, k = yaprakta(g), b = k.no >= 0 && bak(film, k.no, k.x, k.y);
    if (b?.tür === 'kaynak' && /[a-zçğıöşü]{3}/i.test(film.metin.slice(b.harf, b.son))) { git(g); return; }
  }
}

function adrestekineBak() {
  const [no, x, y] = location.hash.slice(1).split('.').map(Number);
  if (!(no >= 1 && no <= 4 && x >= 0 && x < S && y >= 0 && y < T)) return false;
  const [x0, y0] = yaprakYeri(biçim, no - 1);
  git({ x: x0 + x, y: y0 + y });
  return true;
}

// ---------------------------------------------------------------- başlangıç

const adlandır = () => { document.title = sözcük('röntgen.sayfa'); };

function başlığıYaz() {
  const d = devicePixelRatio || 1, tuval = bul('h1 canvas'), en = Math.floor(tuval.parentElement.clientWidth * d);
  const düzen = düzenle([[sözcük('röntgen.başlık')]], en, Math.round((innerWidth >= 700 ? 40 : 30) * d));
  new Yazı(tuval, düzen, renkler().mürekkep.abgr).ilerle(1);
  tuval.style.width = `${düzen.en / d}px`;
}

async function bas() {
  const d = devicePixelRatio || 1, en = Math.round(a4.clientWidth * d), boy = Math.round(en * KÂĞIT_BOYU / KÂĞIT_ENİ), r = renkler();
  const { resim } = await işçi.sor({ iş: 'çiz', görünüş: { en, boy, ölçek: en / KÂĞIT_ENİ, kâğıt: r.kâğıt.abgr, mürekkep: r.mürekkep.abgr } });
  if (!resim) return;
  baskı.width = en; baskı.height = boy;
  baskı.getContext('2d').putImageData(resim, 0, 0);
}

async function kur() {
  ölç();
  başlığıYaz();
  await bas();
  adlarıDiz();
  çiz();
}

(async () => {
  sayfayıÇevir();
  adlandır();
  kalemiAç(gömülü.hat);
  await Promise.all(['16px Defter', 'bold 16px Defter', 'italic 16px Defter', '16px Daktilo'].map((f) => document.fonts.load(f)));
  ölç();
  başlığıYaz();
  const veri = baytlar(gömülü.görüntü), üstlük = await üstlüğüAç(gömülü.üstlük);
  const { çap } = await işçi.sor({ iş: 'diz', veri, biçim, üstlük });
  kâğıt = { çap, üstlük };
  await bas();
  const s = await işçi.sor({ iş: 'film' });
  if (!s.film) { bul('.ne').textContent = sözcük('röntgen.olmadı'); return; }
  ({ film } = s);
  dinle();
  adlarıDiz();
  if (!adrestekineBak()) git(gömülü.ilk);
  document.documentElement.classList.add('hazır');
})();

// Matbaanın kâğıda yazdığı üst yazının damlaları (okuyucu/araclar/bas.mjs)
async function üstlüğüAç(metin) {
  const d = [];
  let v = 0, kay = 0;
  for (const x of await açılmış(baytlar(metin))) {
    v |= (x & 127) << kay;
    kay += 7;
    if (x < 128) { d.push((v & 1 ? -(v + 1) / 2 : v / 2) + (d.length > 2 ? d[d.length - 3] : 0)); v = kay = 0; }
  }
  return Int32Array.from(d);
}
