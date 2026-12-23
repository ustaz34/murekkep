// Kâğıdı makineye bastırır: depodaki kaynaklar derlenir, Matbaa açılır, düğmesine basılır,
// çıkan iki yüzün damlaları toplanır. Kapaktaki kâğıdın üst yazısı ve basılacak PDF buradan gelir.
import { existsSync, readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import { KÖK, sıra, sistemiDerle, Başsız } from '../../araclar/ortak.mjs';

// Matbaanın kâğıdı nasıl dizdiği, kendi kaynağından okunur.
export function kâğıtBiçimi() {
  const metin = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8');
  const s = (ad) => { const m = metin.match(new RegExp(`(?:sabit|,)\\s+${ad} = (\\d+)`)); if (!m) throw new Error(`matbaa.kalem: ${ad} yok`); return +m[1]; };
  const b = { m: s('PUL_ENİ'), n: s('PUL_BOYU'), göze: s('GÖZE'), ara: s('YAPRAK_ARASI') };
  const en = 2 * (28 * b.m + 5) + b.ara, boy = 2 * (28 * b.n + 5) + b.ara;
  return { ...b, sol: Math.trunc((s('KÂĞIT_ENİ') - (en - 1) * b.göze) / 2), üst: s('KÂĞIT_BOYU') - s('ALT_KENAR') - boy * b.göze };
}

// → [{ en, boy, damlalar: [[x, y, çap], …] }, …]
export function bastır() {
  const ek = ['katip', 'okuma', 'matbaa'].map((a) => join(KÖK, 'kaynak', `${a}.kalem`));
  const öteki = sıra().uygulamalar.map((d) => d.yol).filter((y) => !y.endsWith('icindekiler.kalem'));
  const hepsi = [...new Set([...öteki, ...ek])].filter(existsSync);
  const sıralı = [...hepsi.filter((y) => !y.endsWith('matbaa.kalem')), join(KÖK, 'kaynak/matbaa.kalem')];
  const derle = (yollar) => new Başsız(sistemiDerle({ ek: yollar, uygulama: 'matbaa', sessiz: true }));
  let b;
  try { b = derle(sıralı); } catch (e) {
    if (!/"gravür"/.test(e.message)) throw e;
    b = derle([join(KÖK, 'veri/gravur/gravur.kalem'), ...sıralı]);
  }
  for (let i = 0; i < 4; i++) b.kareYürüt();
  // Düğmenin yeri aranır: basınca uzun bir iş başlar.
  for (let y = 100; y < 480 && !b.damlalar.length && !b.kâğıtlar.length; y += 10) b.senaryo(`dokun 180 ${y}`);
  for (let i = 0; i < 5000 && b.kâğıtlar.length < 2; i++) b.kareYürüt();
  if (b.kâğıtlar.length < 2) throw new Error('matbaa iki yüz basmadı');
  return b.kâğıtlar;
}

// Damla listesini küçük bir dizgiye çevirir: önceki damladan farkların değişken boylu yazılışı.
export function damlalarıSıkıştır(damlalar) {
  const b = [], koy = (v) => { v = v < 0 ? -2 * v - 1 : 2 * v; while (v > 127) { b.push(v & 127 | 128); v >>>= 7; } b.push(v); };
  let ö = [0, 0, 0];
  for (const d of damlalar) { d.forEach((v, i) => koy(v - ö[i])); ö = d; }
  return deflateRawSync(Buffer.from(b), { level: 9 }).toString('base64');
}
