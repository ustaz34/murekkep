// Kâğıdı makineye bastırır: Matbaa açılır, düğmesine basılır, çıkan iki yüzün damlaları toplanır.
// Kapaktaki kâğıdın üst yazısı ve basılacak PDF buradan gelir.
import { readdirSync, readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { KÖK, sıra, sistemiDerle, dolapYap, Başsız } from '../../araclar/ortak.mjs';
import { yapraklarıDiz } from '../kagit.js';

// Matbaanın kâğıdı nasıl dizdiği, kendi kaynağından okunur. boylar: bastığı ya da ekranda
// gösterdiği bütün yaprakların pul sayıları [[en, boy], …]; ilki kâğıttakilerdir.
export function kâğıtBiçimi() {
  const metin = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8');
  const s = (ad) => { const m = metin.match(new RegExp(`(?:sabit|,)\\s+${ad} = (\\d+)`)); if (!m) throw new Error(`matbaa.kalem: ${ad} yok`); return +m[1]; };
  const b = { m: s('PUL_ENİ'), n: s('PUL_BOYU'), p: s('ONARIM'), göze: s('GÖZE'), ara: s('YAPRAK_ARASI') };
  b.boylar = [[b.m, b.n]];
  for (const [, ...boy] of metin.matchAll(/yaprak_kur\((\w+), (\w+), \w+\)/g)) {
    const [m, n] = boy.map((x) => +x || s(x));
    if (!b.boylar.some(([a, c]) => a === m && c === n)) b.boylar.push([m, n]);
  }
  const en = 2 * (28 * b.m + 5) + b.ara, boy = 2 * (28 * b.n + 5) + b.ara;
  return { ...b, sol: Math.trunc((s('KÂĞIT_ENİ') - (en - 1) * b.göze) / 2), üst: s('KÂĞIT_BOYU') - s('ALT_KENAR') - boy * b.göze };
}

// Matbaayı, yalnızca gereksediği dosyalarla derler: bilinmeyen bir ad çıkarsa onu tanımlayan
// dosya bulunup başa eklenir.
function matbaayıKur() {
  const dosyalar = [join(KÖK, 'kaynak/matbaa.kalem')], çekirdek = new Set(sıra().çekirdek.map((d) => d.yol));
  const adaylar = ['kaynak', 'veri/gravur'].flatMap((d) => readdirSync(join(KÖK, d)).filter((a) => a.endsWith('.kalem')).map((a) => join(KÖK, d, a)));
  for (;;) {
    try {
      return new Başsız(sistemiDerle({ ek: dosyalar, uygulama: 'matbaa', sessiz: true }));
    } catch (e) {
      const ad = e.kalemHatası?.ileti.match(/^"(.+)" (burada bilinmiyor|hiç değer almamış)/)?.[1];
      const yol = ad && adaylar.find((y) => !çekirdek.has(y) && !dosyalar.includes(y)
        && new RegExp(`^(iş ${ad}\\(|${ad} = |sabit (.*, )?${ad} = )`, 'm').test(readFileSync(y, 'utf8')));
      if (!yol) throw e;
      dosyalar.unshift(yol);
    }
  }
}

// Defterin bölümleri, içindekiler sayfasındaki sırayla: [{ ad, ne, iş }, …]
export function bölümler() {
  const liste = [...readFileSync(join(KÖK, 'kaynak/icindekiler.kalem'), 'utf8').matchAll(/^ {4}"(.+?)", "(.+?)", (\S+?)[,\]]/gm)];
  if (!liste.length) throw new Error('kaynak/icindekiler.kalem: bölümler bulunamadı');
  return liste.map(([, ad, ne, iş]) => ({ ad, ne, iş }));
}

// Görüntünün kendi matbaası. Dolabında şair de durur; kâğıdın arkasına onu da basar.
function matbaasınıAç(görüntü) {
  const kaçıncı = bölümler().findIndex(({ ad, iş }) => ad === 'Matbaa' && iş !== 'boş_sayfa');
  if (kaçıncı < 0) throw new Error('içindekilerde Matbaa yok');
  const şair = readFileSync(join(KÖK, 'veri/sair/sair.bin'));
  return new Başsız(new Uint8Array(görüntü), { saklanan: dolapYap({ şair }) }).bölümeGit(kaçıncı + 1);
}

// Kâğıdı o görüntünün kendisine bastırır; Matbaa'sı olmayan bir görüntüde depodaki kaynaklardan
// derlenen matbaaya. → [{ en, boy, damlalar: [[x, y, çap], …] }, …]
export function bastır(görüntü) {
  let b;
  try {
    b = matbaasınıAç(görüntü);
  } catch (e) {
    console.error(`uyarı: görüntü kendini basamadı (${e.message}); matbaa kaynaktan derleniyor`);
    b = matbaayıKur();
    b.senaryo('bekle 4');
  }
  // Düğmenin yeri aranır: basınca damlalar gelmeye başlar.
  for (let y = 100; y < 480 && !b.damlalar.length && !b.kâğıtlar.length; y += 10) b.senaryo(`dokun 180 ${y}`);
  for (let i = 0; i < 5000 && b.kâğıtlar.length < 2; i++) b.kareYürüt();
  if (b.kâğıtlar.length < 2) throw new Error('matbaa iki yüz basmadı');
  return b.kâğıtlar;
}

// Ön yüzün üst yazısı ile yaprakları. Yapraklar o görüntünün noktalarıdır; matbaa başka bir
// bilgisayar bastıysa söylenir, kâğıda yine görüntünün kendisi konur.
export function önYüz({ damlalar }, görüntü, biçim) {
  const sınır = biçim.üst - biçim.göze, üstlük = damlalar.filter(([, y]) => y < sınır);
  const yapraklar = yapraklarıDiz(görüntü, biçim).flatMap((d) => Array.from({ length: d.length / 3 }, (_, i) => [...d.subarray(3 * i, 3 * i + 3)]));
  const özet = (l) => Float64Array.from(l, ([x, y, çap]) => ((y * 32768 + x) * 32768) + çap).sort().join();
  if (özet(damlalar.filter(([, y]) => y >= sınır)) !== özet(yapraklar)) console.error('uyarı: matbaanın bastığı yapraklar bu görüntüyü taşımıyor; yerlerine görüntünün yaprakları kondu');
  return { üstlük, damlalar: [...üstlük, ...yapraklar] };
}

// Damla listesini küçük bir dizgiye çevirir: önceki damladan farkların değişken boylu yazılışı.
export function damlalarıSıkıştır(damlalar) {
  const b = [], koy = (v) => { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { b.push(v & 127 | 128); v >>>= 7; } b.push(v); };
  let ö = [0, 0, 0];
  for (const d of damlalar) { d.forEach((v, i) => koy(v - ö[i])); ö = d; }
  return deflateRawSync(Buffer.from(b), { level: 9 }).toString('base64');
}
