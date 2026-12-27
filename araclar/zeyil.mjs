#!/usr/bin/env node
// Baskılar ile zeyilleri.
//
//   node araclar/zeyil.mjs               son baskıdan bu yana ne değişti?
//   node araclar/zeyil.mjs dondur "ad"   şimdiki kâğıdı yeni bir baskı olarak baski/ altına koyar
//
// Basılıp duvara asılan kâğıt değişmez. O yüzden her baskının görüntüsü burada saklanır; sonraki
// değişiklikler o görüntünün kendi matbaasına bastırılan bir zeyil yaprağıyla gelir.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, DOLAP, Başsız, dolapYap, kaynağıOku, meddahınAklı, sıra } from './ortak.mjs';
import { bölümler } from '../okuyucu/araclar/bas.mjs';
import { özet } from '../okuyucu/saklama.js';
import { bayta, metne } from '../js/harfler.js';

const LİSTE = join(KÖK, 'baski/baskilar.json');

// [{ ad, öz, akıl, dosya, görüntü }, …] eskiden yeniye; görüntü yalnız saklananlarda vardır
export function baskılar() {
  return JSON.parse(readFileSync(LİSTE, 'utf8')).map((b) => ({ ...b, görüntü: b.dosya && readFileSync(join(KÖK, 'baski', b.dosya)) }));
}

// Kâğıttan açılmış bir bilgisayarın dolabındaki asıl dosyalar: { ad: metin }
export function kâğıttakiler(görüntü) {
  const b = new Başsız(new Uint8Array(görüntü)).bölümeGit(), { bayt } = b.makine, l = {};
  const sonu = (i) => bayt.indexOf(0, i), oku = (i, j) => metne(bayt.subarray(i, j));
  for (let p = DOLAP, tür = 0; tür < 2; tür++, p++) {
    while (bayt[p + 1] === 58) {
      const adSonu = sonu(p + 3), metinSonu = sonu(adSonu + 1);
      l[oku(p + 3, adSonu)] = oku(adSonu + 1, metinSonu);
      p = metinSonu;
    }
  }
  return l;
}

// Baskıdan sonra değişen dosyalar: { ad: bayt }
export function değişenler({ görüntü, akıl }) {
  const eski = kâğıttakiler(görüntü), s = sıra(), l = {};
  for (const { yol, ad } of [...s.sistem, ...s.dolap]) {
    const yeni = kaynağıOku(yol);
    if (!(ad in eski)) throw new Error(`${ad} baskıda yok: zeyil yeni dosya ekleyemez, yeni bir baskı gerekir`);
    if (yeni.trimEnd() !== eski[ad].trimEnd()) l[ad] = bayta(yeni);
  }
  if (özet(meddahınAklı()) !== akıl) l.akıl = meddahınAklı();
  return l;
}

// Zeyili baskının kendi matbaasına bastırır; değişen yoksa null
export function zeyilBas(baskı) {
  const l = değişenler(baskı);
  if (!Object.keys(l).length) return null;
  const b = new Başsız(new Uint8Array(baskı.görüntü), { saklanan: dolapYap(l) });
  b.bölümeGit(bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1).senaryo('tuş sekme; tuş sekme; tuş giriş');
  for (let i = 0; i < 5000 && !b.kâğıtlar.length; i++) b.kareYürüt();
  if (!b.kâğıtlar.length) throw new Error('zeyil basılamadı');
  return b.kâğıtlar[0];
}

if (process.argv[1]?.endsWith('zeyil.mjs')) {
  const [, , iş, ad] = process.argv;
  if (iş === 'dondur') {
    const görüntü = readFileSync(join(KÖK, 'yapim/murekkep.img')), liste = existsSync(LİSTE) ? JSON.parse(readFileSync(LİSTE, 'utf8')) : [];
    if (!ad) throw new Error('baskının adı gerek');
    const dosya = `${ad.match(/^\d+/)?.[0] ?? liste.length + 1}.img`;
    if (existsSync(join(KÖK, 'baski', dosya))) throw new Error(`baski/${dosya} var; bir baskı değiştirilmez`);
    writeFileSync(join(KÖK, 'baski', dosya), görüntü);
    writeFileSync(LİSTE, `${JSON.stringify([...liste, { ad, öz: özet(görüntü), akıl: özet(meddahınAklı()), dosya }], null, 1)}\n`);
    console.log(`baski/${dosya}: ${ad}, ${görüntü.length} bayt`);
  } else {
    const son = baskılar().findLast((b) => b.görüntü), l = son ? Object.entries(değişenler(son)) : [];
    console.log(son ? `${son.ad}: ${l.map(([a, v]) => `${a} (${v.length} bayt)`).join(', ') || 'değişen yok'}` : 'saklanan baskı yok');
  }
}
