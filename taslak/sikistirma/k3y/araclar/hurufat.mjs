#!/usr/bin/env node
// veri/hurufat/*.txt dosyalarındaki elle çizilmiş harfleri kaynak/hurufat.kalem'e çevirir.
//
//   node araclar/hurufat.mjs [hurufat dizini]
//
// Metindeki biçim, harf harf: en (tek harf, '0' + en), sonra harf boş değilse ilk satır ve
// satır sayısı (16'lık tek hane; satır sayısı bir eksiğiyle), sonra her satır için en/4 hane.
// Hanenin en düşük biti en soldaki noktadır. En 0 ise o kodda harf yoktur.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK } from './ortak.mjs';

const dizin = process.argv[2] ?? join(KÖK, 'veri/hurufat');

function oku(yol) {
  const harfler = new Map(); let h = null;
  for (const ham of readFileSync(yol, 'utf8').split(/\r?\n/)) {
    const s = ham.trimEnd();
    if (!s || s.startsWith(';')) continue;
    if (/^[.#]+$/.test(s)) { h.satırlar.push(s); continue; }
    const [söz, kod, , en, sol = '0'] = s.split(/ +/);
    if (söz !== 'harf') continue;
    h = { en: +en, sol: +sol, satırlar: [] };
    harfler.set(+kod, h);
  }
  return harfler;
}

function harfYaz(h) {
  if (!h) return '0';
  const kaç = Math.ceil(h.en / 4);
  const satır = Array.from({ length: 16 }, (_, y) => {
    let v = 0;
    [...(h.satırlar[y] ?? '')].forEach((c, x) => {
      if (c !== '#') return;
      if (x + h.sol < 0 || x + h.sol >= kaç * 4) throw new Error('harf eninden taşıyor');
      v |= 1 << (x + h.sol);
    });
    return v;
  });
  let üst = satır.findIndex((v) => v), alt = 15 - [...satır].reverse().findIndex((v) => v);
  let s = String.fromCharCode(48 + h.en);
  if (üst < 0) return s + '00' + '0'.repeat(kaç);
  s += üst.toString(16) + (alt - üst).toString(16);
  for (let y = üst; y <= alt; y++) for (let i = 0; i < kaç; i++) s += (satır[y] >> i * 4 & 15).toString(16);
  return s;
}

const BÖLÜMLER = [[1, 31], [32, 126], [133, 151], [160, 255]];
let çıktı = `# Hurufat: elle çizilmiş iki yazı yüzü. Bu dosyayı araclar/hurufat.mjs üretir; harfleri
# değiştirmek için veri/hurufat/ içindeki çizimleri değiştir.
`;
for (const [ad, dosya] of [['Defter', 'defter.txt'], ['Daktilo', 'daktilo.txt']]) {
  const harfler = oku(join(dizin, dosya));
  for (const [ilk, son] of BÖLÜMLER) {
    let bitiş = son;
    while (bitiş >= ilk && !harfler.has(bitiş)) bitiş--;
    let s = '';
    for (let k = ilk; k <= bitiş; k++) s += harfYaz(harfler.get(k));
    çıktı += `hurufat_aç(${ad}, ${ilk}, "${s}")\n`;
  }
}
writeFileSync(join(KÖK, 'kaynak/hurufat.kalem'), çıktı);
console.error(`kaynak/hurufat.kalem: ${çıktı.length} harf`);
