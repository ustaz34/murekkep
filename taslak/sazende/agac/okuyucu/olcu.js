// Ölçü: sayfadaki yazıların ve desenlerin aygıt noktalarına oturması.
//
// Harfler makinenin 1 bitlik harfleridir; ancak bir noktaları tam sayıda aygıt noktası tutunca
// keskin görünür. İstenen her boya en yakın tam kat seçilir ve CSS'e bildirilir:
//   --n1 dipnot, --n2 metin, --n3 klavye harfi: bir harf noktasının CSS pikseli olarak boyu
//   --nokta: bir aygıt noktası;  --ton12, --ton25, --ton50: makinenin nokta desenleri

const BOYLAR = { n1: [1.12, 1.12], n2: [1.35, 1.6], n3: [1.7, 1.9] };       // [telefon, geniş ekran]

export const nokta = () => 1 / (devicePixelRatio || 1);
export const hareketAz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Sayfanın o anki kâğıdı ve mürekkebi: { r, g, b, abgr }
export function renkler() {
  const s = getComputedStyle(document.documentElement);
  const al = (ad) => {
    const [r, g, b] = s.getPropertyValue(ad).trim().match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
    return { r, g, b, abgr: (255 << 24 | b << 16 | g << 8 | r) >>> 0 };
  };
  return { kâğıt: al('--kâğıt'), masa: al('--masa'), mürekkep: al('--mürekkep') };
}

export function enYakınKat(istenen) {
  const d = devicePixelRatio || 1, alt = Math.max(1, Math.floor(istenen * d)), uzak = (k) => Math.abs(Math.log(k / d / istenen));
  return (uzak(alt) <= uzak(alt + 1) ? alt : alt + 1) / d;
}

// 8 × 8 Bayer dizisi, makinenin ton() işiyle aynı sırada
const BAYER = Array.from({ length: 64 }, (_, i) => {
  let e = 0;
  for (let b = 0, x = i & 7, y = i >> 3; b < 3; b++) e = e << 2 | ((x ^ y) >> b & 1) << 1 | y >> b & 1;
  return e;
});

// t/64 tonunda, bir noktası "kat" aygıt noktası olan desenin adresi
function desen(t, kat, renk) {
  const c = document.createElement('canvas'), ç = c.getContext('2d');
  c.width = c.height = 8 * kat;
  ç.fillStyle = renk;
  BAYER.forEach((e, i) => { if (e < t) ç.fillRect((i & 7) * kat, (i >> 3) * kat, kat, kat); });
  return `url(${c.toDataURL()})`;
}

let son = '';
export function ölçüleriKur() {
  const kök = document.documentElement, d = devicePixelRatio || 1;
  const geniş = innerWidth >= 760 ? 1 : 0;
  const renk = getComputedStyle(kök).getPropertyValue('--mürekkep').trim();
  const im = `${d} ${geniş} ${renk}`;
  if (im === son) return;
  son = im;
  for (const [ad, istenen] of Object.entries(BOYLAR)) kök.style.setProperty(`--${ad}`, `${enYakınKat(istenen[geniş])}px`);
  kök.style.setProperty('--nokta', `${1 / d}px`);
  const kat = Math.max(1, Math.round(enYakınKat(1) * d));
  kök.style.setProperty('--desen', `${8 * kat / d}px`);
  for (const [ad, t] of [['ton12', 8], ['ton25', 16], ['ton50', 32]]) kök.style.setProperty(`--${ad}`, desen(t, kat, renk));
}

addEventListener('resize', ölçüleriKur);
