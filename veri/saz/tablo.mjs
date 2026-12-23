// makamlar.mjs'deki tabloları saz.kalem'e işler. Bir makamı, nağmeyi ya da planı değiştirince:
//
//   node veri/saz/tablo.mjs && node veri/saz/sina.mjs --kısa

import { readFileSync, writeFileSync } from 'node:fs';
import * as tablo from './makamlar.mjs';

const YOL = new URL('./saz.kalem', import.meta.url), EN = 98;
const yaz = (x) => (typeof x === 'number' ? `${x}` : `"${x}"`);

// Diziyi, bir satıra kaç öğe sığıyorsa o kadarını koyarak yazar; "adım" öğe birbirinden ayrılmaz.
function dizi(öğeler, adım) {
  const satırlar = [];
  let satır = '   ';
  for (let i = 0; i < öğeler.length; i += adım) {
    const parça = öğeler.slice(i, i + adım).map((x) => ` ${yaz(x)},`).join('');
    if (satır.length + parça.length > EN && satır !== '   ') {
      satırlar.push(satır);
      satır = '   ';
    }
    satır += parça;
  }
  return `[\n${[...satırlar, satır].join('\n').replace(/,$/, '')}\n]`;
}

// Makamın yapısı bir satırda, nağmeleri birer satırda durur.
function makamlar(m) {
  const satırlar = [];
  for (let i = 0; i < m.length; i += tablo.ALAN) {
    satırlar.push(m.slice(i, i + 6).map(yaz).join(', '), ...m.slice(i + 6, i + 10).map(yaz));
  }
  return `[\n    ${satırlar.join(',\n    ')}\n]`;
}

const birer = (m) => `[\n    ${m.map(yaz).join(',\n    ')}\n]`;
const LİSTELER = {
  Makamlar: makamlar(tablo.MAKAMLAR),
  Nağmeler: birer(tablo.NAĞMELER),
  Planlar: birer(tablo.PLANLAR),
  Hücreler: yaz(tablo.HÜCRELER),
  Süsler: yaz(tablo.SÜSLER),
  Gövdeler: birer(tablo.GÖVDELER),
  Perdeler: dizi(tablo.PERDELER, 2),
};

let metin = readFileSync(YOL, 'utf8');
for (const [ad, yeni] of Object.entries(LİSTELER)) {
  const eski = new RegExp(`^(${ad} = )(\\[\\n[^\\]]*\\n\\]|"[^"\\n]*")`, 'm');
  if (!eski.test(metin)) throw new Error(`saz.kalem'de ${ad} tablosu yok`);
  metin = metin.replace(eski, (_, baş) => baş + yeni);
}
writeFileSync(YOL, metin);
console.log(`saz.kalem: ${metin.length} harf`);
