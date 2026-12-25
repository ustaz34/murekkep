#!/usr/bin/env node
// Uyum görüntülerini üretir.
//
//   node testler/uyum/uret.mjs              görüntüleri yapim/uyum/ dizinine yazar
//   node testler/uyum/uret.mjs --metin ad   bir sınamanın programını okunur biçimde döker
//   node testler/uyum/uret.mjs --yeni       beklenen.txt'yi başvuru makinesiyle yeniden yazar
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { KOMUTLAR } from '../../js/makine.js';
import { ÖBEKLER, öbekProgramı } from './obekler.mjs';
import { rastgeleProgram, seç, SINIR } from './rastgele.mjs';
import { uyum } from './basvuru.mjs';
import { sök } from './cevirici.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const LİSTE = join(BURASI, 'beklenen.txt');
export const DİZİN = join(BURASI, '../../yapim/uyum');

// Dosya adlarında yalnız İngiliz harfleri: her dilin, her sistemin açabilmesi için
const sade = (ad) => ad.replace(/[çğıöşü]/g, (h) => 'cgiosu'['çğıöşü'.indexOf(h)]);

const program = (ad) => (ad in ÖBEKLER ? öbekProgramı(ad) : { ...rastgeleProgram(ad), sınır: SINIR });

// beklenen.txt'deki sınamalar: { ad, sınır, beklenen }
export function sınamalar() {
  return readFileSync(LİSTE, 'utf8').split('\n').filter((s) => s && s[0] !== '#').map((s) => {
    const [ad, sınır, ...b] = s.trim().split(/\s+/);
    return { ad, sınır: +sınır, beklenen: b.join(' ') };
  });
}

// Görüntüleri yazar; her sınamaya dosyasının yolunu, baytlarını ve elle yazılmış bir komut öbeği
// olup olmadığını ekler.
export function görüntüleriYaz() {
  mkdirSync(DİZİN, { recursive: true });
  return sınamalar().map((s) => {
    const { veri } = program(s.ad), yol = join(DİZİN, `${sade(s.ad)}.img`);
    // Aynı anda koşan sınamalar birbirinin dosyasını ezmesin.
    if (!existsSync(yol) || !readFileSync(yol).equals(Buffer.from(veri))) writeFileSync(yol, veri);
    return { ...s, veri, yol, öbek: s.ad in ÖBEKLER };
  });
}

function yeniListe() {
  const sayım = new Float64Array(32);
  const adlar = [...Object.keys(ÖBEKLER), ...seç('dokuma', 224, sayım), ...seç('çorba', 32, sayım)];
  const eksik = KOMUTLAR.filter((_, i) => sayım[i] < 1000);
  if (eksik.length) throw new Error(`rastgele programlarda az geçen komutlar: ${eksik}`);
  const satır = (h) => [h[0].padEnd(18), String(h[1]).padStart(8), h[2].padEnd(5), String(h[3]).padStart(7), ...h.slice(4, 6), String(h[6]).padStart(8), h[7]].join('  ');
  const s = adlar.map((ad) => { const { veri, sınır } = program(ad); return satır([ad, sınır, ...uyum(veri, sınır).split(' ')]); });
  writeFileSync(LİSTE, '# Uyum sınamaları ve beklenen yanıtlar. Üreten: uret.mjs --yeni; anlamı: OKU.md\n'
    + satır(['# ad', 'sınır', 'neden', 'komut', 'bellek  ', 'yazmaç  ', 'pc', 'f']) + '\n' + s.join('\n') + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [ne, ad] = process.argv.slice(2);
  if (ne === '--metin') {
    const { metin, veri } = program(ad);
    console.log(metin ?? [...new Int32Array(veri.buffer)].map((w, i) => `${String(i * 4).padStart(6)}  ${sök(w)}`).join('\n'));
  } else {
    if (ne === '--yeni') yeniListe();
    console.log(`${görüntüleriYaz().length} görüntü: ${DİZİN}`);
  }
}
