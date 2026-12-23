#!/usr/bin/env node
// Kâğıda basılacak veriyi üretir.
//
//   node araclar/yap.mjs --ham     yapim/ham.img: sıkıştırılmamış açılış belleği (geliştirme için)
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, tohumuDerle, arşiv, TOHUM_YERİ, DOLAP } from './ortak.mjs';

mkdirSync(join(KÖK, 'yapim'), { recursive: true });

// Belleğin açılıştaki hâli, olduğu gibi: tohumdaki derleyici ve kaynak metin yerlerinde durur,
// ilk komut derleyiciyi çağırır.
export function hamGörüntü({ metin }) {
  const { derleyici: d } = tohumuDerle(), a = arşiv(metin);
  const b = Buffer.alloc(DOLAP + a.length);
  b.writeInt32LE(27 | TOHUM_YERİ.kod >> 2 << 16, 0);   // ÇAĞIR
  b.writeInt32LE(DOLAP, 8);
  b.set(d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), TOHUM_YERİ.kod);
  b.set(d.bellek.subarray(TOHUM_YERİ.veri, d.Veri), TOHUM_YERİ.veri);
  b.set(a, DOLAP);
  return b;
}

if (process.argv.includes('--ham')) {
  const g = hamGörüntü(sistemiDerle());
  writeFileSync(join(KÖK, 'yapim/ham.img'), g);
  console.log(`yapim/ham.img: ${g.length} bayt`);
}
