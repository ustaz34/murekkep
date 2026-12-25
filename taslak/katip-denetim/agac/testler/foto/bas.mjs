#!/usr/bin/env node
// Asıl kâğıdı makinenin kendi matbaasına bastırır; iki yüzü benzeticinin okuyacağı baskı dosyaları
// olarak yazar.
//
//   node testler/foto/bas.mjs dizin [görüntü]
//
// görüntü: olağanı yapim/murekkep.img, yoksa yapim/ham.img (önce: npm run yap)
// çıkanlar: dizin/on.json ve dizin/arka.json, {"en", "boy", "damlalar": [[x, y, çap], …]}
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bastır } from '../../okuyucu/araclar/bas.mjs';

const KÖK = join(dirname(fileURLToPath(import.meta.url)), '../..');
const [dizin, yol = ['murekkep', 'ham'].map((a) => join(KÖK, `yapim/${a}.img`)).find(existsSync)] = process.argv.slice(2);
if (!dizin || !yol) {
  console.error(dizin ? 'Basılacak görüntü yok. Önce: npm run yap' : 'Kullanım: node testler/foto/bas.mjs dizin [görüntü]');
  process.exit(1);
}
mkdirSync(dizin, { recursive: true });
bastır(readFileSync(yol)).forEach((yüz, i) => {
  const ad = join(dizin, i ? 'arka.json' : 'on.json');
  writeFileSync(ad, JSON.stringify(yüz));
  console.log(`${ad}  ${yüz.en / 100} x ${yüz.boy / 100} mm, ${yüz.damlalar.length} damla`);
});
