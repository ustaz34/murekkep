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
import { wav } from '../../araclar/ortak.mjs';
import { Saz, ÖRNEKLEME, ÇALGILAR, yalın, istenenMakam } from './makinede.mjs';

const [ad, tohum = '1', çalgı = 'tanbur', hedef] = process.argv.slice(2);
const saz = new Saz(), hepsi = ad === 'hepsi', ç = ÇALGILAR.indexOf(çalgı);
const hangileri = hepsi ? saz.makamlar.map((_, i) => i) : [istenenMakam(saz, ad)];
if (hangileri[0] < 0 || ç < 0) {
  console.log('kullanım: node dinlet.mjs <makam|hepsi> [tohum] [tanbur|ud] [dosya ya da klasör]');
  console.log('makamlar: ' + saz.makamlar.map(yalın).join(', '));
  process.exit(ad ? 1 : 0);
}
if (hepsi && hedef) mkdirSync(hedef, { recursive: true });
for (const i of hangileri) {
  const dosya = `taksim-${yalın(saz.makamlar[i])}-${tohum}.wav`;
  const yol = hepsi ? join(hedef ?? '.', dosya) : hedef ?? dosya;
  const t0 = performance.now(), ses = saz.taksim(i, +tohum, ç), geçen = performance.now() - t0;
  writeFileSync(yol, wav([ses]));
  console.log(`${yol}  ${saz.makamlar[i]}, ${çalgı}, ${(ses.length / ÖRNEKLEME).toFixed(1)} saniye `
    + `(${(geçen / 1000).toFixed(1)} saniyede)`);
}
