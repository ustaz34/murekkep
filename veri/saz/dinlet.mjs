// Taksimleri WAV dosyasına yazar; hiçbir şey kurmadan dinlemek içindir.
//
//   node veri/saz/dinlet.mjs                              makamları ve kullanımı göster
//   node veri/saz/dinlet.mjs rast                         taksim-rast-1.wav
//   node veri/saz/dinlet.mjs saba 1923 ud gece.wav        makam, tohum, çalgı, dosya
//   node veri/saz/dinlet.mjs hepsi 7 tanbur klasör        her makamdan bir taksim
//
// Aynı makam, tohum ve çalgı her zaman aynı taksimi verir.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { sazKur, sazDoldur, makamAdları } from './saz.mjs';

const ÖRNEKLEME = 22050;
const ÇALGI = ['tanbur', 'ud'];

// "Uşşak" → "ussak": dosya adları ve komut satırı için
const ŞAPKALI = 'çğıöşüâîû', SADE = 'cgiosuaiu';
export const yalın = (s) => (
  s.toLocaleLowerCase('tr').replace(/[^a-z]/g, (h) => SADE[ŞAPKALI.indexOf(h)] ?? h));

export function taksim(makam, tohum, çalgı) {
  sazKur(makam, tohum, çalgı);
  const parçalar = [], tampon = new Int32Array(735);
  let sürüyor = 1;
  while (sürüyor && parçalar.length < 30 * 300) {
    sürüyor = sazDoldur(tampon, tampon.length);
    parçalar.push(Int16Array.from(tampon));
  }
  const ses = new Int16Array(parçalar.length * tampon.length);
  parçalar.forEach((p, i) => ses.set(p, i * tampon.length));
  return ses;
}

export function wav(ses) {
  const b = Buffer.alloc(44 + ses.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + ses.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(ÖRNEKLEME, 24); b.writeUInt32LE(ÖRNEKLEME * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(ses.length * 2, 40);
  ses.forEach((x, i) => b.writeInt16LE(x, 44 + i * 2));
  return b;
}

if (import.meta.filename === process.argv[1]) {
  const [ad, tohum = '1', çalgı = 'tanbur', hedef] = process.argv.slice(2);
  const adlar = makamAdları(), ç = ÇALGI.indexOf(çalgı);
  const hangileri = ad === 'hepsi' ? adlar.map((_, i) => i)
    : adlar.map((a, i) => i).filter((i) => ad && yalın(adlar[i]) === yalın(ad));
  if (!hangileri.length || ç < 0) {
    console.log('kullanım: node dinlet.mjs <makam|hepsi> [tohum] [tanbur|ud] [dosya ya da klasör]');
    console.log('makamlar: ' + adlar.map(yalın).join(', '));
    process.exit(ad ? 1 : 0);
  }
  if (ad === 'hepsi' && hedef) mkdirSync(hedef, { recursive: true });
  for (const i of hangileri) {
    const dosya = `taksim-${yalın(adlar[i])}-${tohum}.wav`;
    const yol = ad === 'hepsi' ? join(hedef ?? '.', dosya) : hedef ?? dosya;
    const t0 = performance.now(), ses = taksim(i, +tohum, ç), ms = performance.now() - t0;
    writeFileSync(yol, wav(ses));
    const sn = ses.length / ÖRNEKLEME;
    console.log(`${yol}  ${adlar[i]}, ${çalgı}, ${sn.toFixed(1)} saniye (${ms.toFixed(0)} ms'de)`);
  }
}
