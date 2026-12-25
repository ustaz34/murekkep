#!/usr/bin/env node
// Kâğıtta hangi satır kaç bayt tutuyor?
//
//   node araclar/bedel.mjs                   dosyalar, kâğıttaki sırayla
//   node araclar/bedel.mjs kâtip             o dosyanın işleri, pahalıdan ucuza
//   node araclar/bedel.mjs kâtip --satır     kaynağın kendisi, her satırın başında bedeliyle
//
// Bir satırın bedeli çevresine bağlıdır: sistemin gerisine benzeyen satır neredeyse bedavadır.
// Bu yüzden kısa yazmak değil, benzer şeyi benzer yazmak yer kazandırır.
import { sistemiDerle } from './ortak.mjs';
import { görüntü } from './yap.mjs';
import { kâğıtBiçimi } from '../okuyucu/araclar/bas.mjs';
import { filmÇek, bedel } from '../js/rontgen.js';

const adlar = process.argv.slice(2).filter((a) => !a.startsWith('--')), satırSatır = process.argv.includes('--satır');
const g = new Uint8Array(görüntü(sistemiDerle({ sessiz: true }))), film = filmÇek(g, kâğıtBiçimi());
const bayt = (a, b) => bedel(film, a, Math.min(b, film.metin.length)) / 8, say = (n, boy = 7) => n.toFixed(n < 100 ? 1 : 0).padStart(boy);

if (!adlar.length) {
  for (const f of film.dosyalar) console.log(`${f.ad.padEnd(16)}${String(f.son - f.baş).padStart(7)} harf ${say(bayt(f.baş, f.son))} bayt`);
  const yazı = bayt(film.arşiv, film.metin.length), sığar = 3 * film.yük;
  console.log(`\nkaynak ${say(yazı, 0)}, derleyicinin kodu ile verisi ${say((film.bitler.at(-1) - film.bitler[0]) / 8 - yazı, 0)}, tohum ${film.akış}, model ${say(film.bitler[0] / 8, 0)}: ${g.length} bayt; kâğıda ${sığar} sığar`);
}
for (const ad of adlar) {
  const f = film.dosyalar.find((d) => d.ad === ad);
  if (!f) { console.error(`"${ad}" diye bir dosya yok. Dosyalar: ${film.dosyalar.map((d) => d.ad).join(', ')}`); process.exit(1); }
  console.log(`${ad}: ${f.son - f.baş} harf, ${say(bayt(f.baş, f.son), 0)} bayt`);
  const işler = new Map();
  let iş = '(başı)', yer = f.baş;
  for (const satır of film.metin.slice(f.baş, f.son).split('\n')) {
    const b = bayt(yer, yer + satır.length + 1);
    yer += satır.length + 1;
    iş = satır.match(/^iş ([^(]+)/)?.[1] ?? iş;
    işler.set(iş, (işler.get(iş) ?? 0) + b);
    if (satırSatır) console.log(`${say(b, 6)}  ${satır}`);
  }
  if (!satırSatır) for (const [i, b] of [...işler].sort((x, y) => y[1] - x[1])) console.log(`${say(b)}  ${i}`);
}
