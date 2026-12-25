// Röntgen: kâğıttaki bir noktanın altında ne yatıyor?
//
//   filmÇek(görüntü, biçim)      kâğıttaki bilgisayarı açar; açarken her harfin, sayının hangi
//                                basamaklarından çıktığını bir kenara yazar. Bir iki saniye sürer.
//   bak(film, no, x, y)          no. yaprağın (x, y) gözesi neyin parçasıdır, ne taşır?
//   çevre(film, bulgu, kaç)      bulunan harflerin ya da komutun çevresindeki satırlar
//   dosyanınYeri(film, dosya)    dosyanın yapraklarda kapladığı yerler: [{ no, baş, son }], bayt
//
// Yol şöyledir: göze → gövdenin biti → bayt (örtüsü kaldırılmış) → öbek; veri baytıysa → görüntüdeki
// adresi → sıkışmış sayının basamakları → o basamaklarla söylenen harfler. Yaprağın düzeni
// belgeler/yaprak.md'de, görüntünün başındaki sözcükler kaynak/tohum.kalem'dedir.
import { izgara, kapasite, maske, yaprakla, GOZ } from './yaprak-yaz.js';
import { KOMUTLAR } from './makine.js';
import { metne } from './harfler.js';
import { aç, KOD, FİLİZ } from './sikistir.js';

const BAŞ = 44, MODEL_YERİ = 0x30000, KOD_YERİ = 0x38000, YAZI_YERİ = 0x200000;

export function filmÇek(görüntü, { m, n, p }) {
  const { S, T, C, B, k, yuk: yük } = kapasite(m, n, p), { harita, kunyeYeri, govdeYeri } = izgara(m, n);
  const sıra = new Int32Array(S * T), künyede = new Uint8Array(S * T);   // göze → gövdenin ya da künyenin kaçıncı biti
  kunyeYeri.forEach((yer, i) => { künyede[yer] = 1; sıra[yer] = i; });
  govdeYeri.forEach((yer, i) => { sıra[yer] = i; });

  const g = new DataView(görüntü.buffer, görüntü.byteOffset, görüntü.length), söz = (i) => g.getInt32(i * 4, true);
  // Sayının içinde sırayla: modelin kodu, yazı (derleyicinin verisi ile kaynak), derleyicinin kodu
  const akış = söz(10), yazıBoyu = söz(5) - söz(4), kodBoyu = söz(6) - KOD_YERİ, modelBoyu = söz(7) - MODEL_YERİ;
  const modelinBitleri = new Float32Array(modelBoyu), bitler = new Float32Array(yazıBoyu + kodBoyu + 1).fill((görüntü.length - akış) * 8);
  const [model, yazı, kod] = aç(görüntü.subarray(akış), [{ boy: modelBoyu, tür: FİLİZ }, { boy: yazıBoyu }, { boy: kodBoyu, tür: KOD }],
    (i, harf, bit) => { if (i) bitler[i === 2 ? yazıBoyu + harf : harf] = bit; else modelinBitleri[harf] = bit; });

  const metin = metne(yazı), dosyalar = [];
  for (const e of metin.matchAll(/(?<=^|\n|\0)#: ([^\n]+)\n/g)) {
    if (e.index < YAZI_YERİ - söz(4)) continue;                 // derleyicinin verisi içinde
    if (dosyalar.length) dosyalar.at(-1).son = e.index;
    dosyalar.push({ ad: e[1], baş: e.index, metin: e.index + e[0].length, son: yazıBoyu });
  }
  return {
    m, n, p, S, T, C, B, k, yük, harita, sıra, künyede, kunyeYeri, govdeYeri, görüntü, akış, metin, kod, bitler, model, modelinBitleri, dosyalar,
    arşiv: YAZI_YERİ - söz(4), örtü: maske(Math.ceil(govdeYeri.length / 8)),
    yapraklar: yaprakla(görüntü, { m, n, p }).map(({ gozeler }) => gozeler),
  };
}

// no. yaprağın gövdesindeki j. bayt, örtüsü kaldırılmış
export function bayt(film, no, j) {
  let v = 0;
  for (let i = 0; i < 8; i++) v |= (film.yapraklar[no][film.govdeYeri[j * 8 + i]] & 1) << i;
  return v ^ film.örtü[j];
}

export function bak(film, no, x, y) {
  const { S, T, B, k, yük, görüntü, akış, bitler } = film, g = y * S + x;
  if (x < 0 || y < 0 || x >= S || y >= T) return null;
  if (film.harita[g]) return { tür: film.harita[g] === GOZ ? 'göz' : 'pul' };
  const i = film.sıra[g], j = i >> 3;
  if (film.künyede[g]) return { tür: 'künye', bayt: j, bit: i & 7 };
  if (j >= B * 255) return { tür: 'dolgu' };
  const b = {
    tür: 'veri', bayt: j, bit: i & 7, öbek: j % B, yeri: Math.floor(j / B),
    örtü: film.örtü[j], değerler: film.yapraklar.map((_, a) => bayt(film, a, j)),
  };
  if (b.yeri >= k) return { ...b, tür: 'onarım' };
  if (no === 3) return { ...b, tür: 'eşlik' };
  const adres = b.adres = no * yük + j;
  if (adres >= görüntü.length) return { ...b, tür: 'boş' };
  if (adres < BAŞ) return { ...b, tür: 'sözcük', kaçıncı: adres >> 2, sayı: new DataView(görüntü.buffer, görüntü.byteOffset).getInt32(adres & ~3, true) };
  if (adres < akış) return { ...b, tür: 'tohum', komut: komut(görüntü, adres) };
  // Bu baytın sekiz basamağıyla söylenen harfler: aralığı baytınkiyle kesişenler
  const bit = (adres - akış) * 8;
  if (bit < bitler[0]) {
    const harf = ilk(film.modelinBitleri, bit) - 1;
    return { ...b, tür: 'model', harf, komut: komut(film.model, harf) };
  }
  const harf = ilk(bitler, bit) - 1;
  let son = harf + 1;
  while (son < bitler.length - 1 && bitler[son] < bit + 8) son++;
  return harfinTürü(film, { ...b, harf, son });
}

function harfinTürü(film, b) {
  const kodBaşı = film.metin.length;
  if (b.harf >= kodBaşı) return { ...b, tür: 'kod', komut: komut(film.kod, b.harf - kodBaşı) };
  if (b.harf < film.arşiv) return { ...b, tür: 'derleyici verisi' };
  return { ...b, tür: 'kaynak' };
}

// bitler dizisinde "bit"ten büyük olan ilk yer
function ilk(bitler, bit) {
  let a = 0, z = bitler.length;
  while (a < z) { const o = a + z >> 1; if (bitler[o] <= bit) a = o + 1; else z = o; }
  return a;
}

// Dört baytlık komutun yazılışı
const komut = (baytlar, yer) => { yer &= ~3; const [k, a, b, c] = baytlar.subarray(yer, yer + 4); return KOMUTLAR[k] ? `${KOMUTLAR[k].padEnd(9)}${[a, b, c].map((x) => String(x).padStart(4)).join('')}` : `${[k, a, b, c].map((x) => String(x).padStart(4)).join('')}`; };

// Harflerin kâğıtta tuttuğu yer, bit olarak
export const bedel = (film, a, b = a + 1) => film.bitler[b] - film.bitler[a];

export function dosyaBul(film, harf) {
  let d = null;
  for (const f of film.dosyalar) { if (f.baş > harf) break; d = f; }
  return d;
}

// Bulgunun çevresi: { ad, no: ilk satırın numarası, satırlar: [{ yer, metin }], baş, son }. Kaynakta
// "yer" satırın ilk harfinin yazıdaki sırasıdır, [baş, son) seçilen harflerdir; makine kodunda
// ikisi de adrestir. Seçilenler ortaya getirilir. 0. satır, dosyanın adını taşıyandır ("#: ad").
export function çevre(film, b, kaç = 7) {
  if (b.tür === 'tohum' || b.tür === 'kod' || b.tür === 'model') {
    const [baytlar, yer, kaydır] = b.tür === 'tohum' ? [film.görüntü.subarray(0, film.akış), b.adres, 0]
      : b.tür === 'model' ? [film.model, b.harf, MODEL_YERİ] : [film.kod, b.harf - film.metin.length, KOD_YERİ];
    const seçili = yer & ~3, ilki = Math.max(0, Math.min(seçili - (kaç >> 1) * 4, baytlar.length - kaç * 4));
    const satırlar = Array.from({ length: kaç }, (_, i) => ({ yer: ilki + i * 4 + kaydır, metin: komut(baytlar, ilki + i * 4) }));
    return { ad: null, satırlar, baş: seçili + kaydır, son: seçili + 4 + kaydır };
  }
  const { metin } = film, dosya = b.tür === 'kaynak' ? dosyaBul(film, b.harf) : null;
  if (b.harf === undefined || (b.tür === 'kaynak' && !dosya)) return null;
  const alt = dosya ? dosya.baş : 0, bitiş = metin.indexOf('\0', alt);
  const üst = !dosya ? film.arşiv : bitiş < 0 ? dosya.son : Math.min(dosya.son, bitiş);
  if (!dosya) {
    // Derleyicinin verisi: satırı olmayan bir yazı; okunmayan baytlar nokta olarak gösterilir
    const boy = 48, ilki = Math.max(0, Math.floor(b.harf / boy) - (kaç >> 1)) * boy;
    const satırlar = Array.from({ length: kaç }, (_, i) => ({ yer: ilki + i * boy, metin: metin.slice(ilki + i * boy, Math.min(üst, ilki + i * boy + boy)).replace(/[\0-\x1f\x7f-\x9f]/g, '·') }));
    return { ad: null, satırlar, baş: b.harf, son: b.son };
  }
  const yer = Math.max(alt, Math.min(b.harf, üst - 1));
  let baş = metin.lastIndexOf('\n', yer - 1) + 1, no = metin.slice(alt, baş).split('\n').length - 1;
  for (let i = kaç >> 1; i > 0 && baş > alt; i--) { baş = metin.lastIndexOf('\n', baş - 2) + 1; no--; }
  const satırlar = [];
  for (let p = Math.max(alt, baş); satırlar.length < kaç && p < üst;) {
    let son = metin.indexOf('\n', p);
    if (son < 0 || son > üst) son = üst;
    satırlar.push({ yer: p, metin: metin.slice(p, son) });
    p = son + 1;
  }
  return { ad: dosya.ad, no, satırlar, baş: b.harf, son: b.son };
}

// Görüntüdeki [a, b) baytlarının yapraklardaki yeri
export function yapraktaki(film, a, b) {
  const çıkan = [];
  for (let no = 0; no < 3; no++) {
    const baş = Math.max(a, no * film.yük) - no * film.yük, son = Math.min(b, (no + 1) * film.yük) - no * film.yük;
    if (son > baş) çıkan.push({ no, baş, son });
  }
  return çıkan;
}

export function dosyanınYeri(film, { baş, son }) {
  const bayt = (h) => film.akış + film.bitler[h] / 8;
  return yapraktaki(film, Math.floor(bayt(baş)), Math.ceil(bayt(son)));
}
