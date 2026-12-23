#!/usr/bin/env node
// hat.txt'i okunaklı ondalık biçime açar, geri kapatır.
//
//   node veri/hat/cevir.mjs ac [hat.txt] > taslak.txt      düzenlemek için aç
//   node veri/hat/cevir.mjs kapat taslak.txt > hat.txt     düzenleyince kapat
//   node veri/hat/cevir.mjs kalem [hat.txt]                Kalem kaynağına konacak metin
//
// Açık biçimde bir harf şöyledir (çizgiler / ile, noktalar boşlukla ayrılır):
//
//   i 12 : &ı 0,0 / &· 0,0                 en 12; ı ile · harflerinin kaymamış iskeletleri
//   z 18 : -2,20 0,25 5,23 13,25 13,25 -2,0 -2,0 4,2 10,-2 15,2
//
// Yan yana iki aynı nokta sivri köşe yapar; tek başına iki nokta düz çizgi ya da benektir.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { IZGARA } from './hat.mjs';

const { SOLX, ALTY } = IZGARA;
export const HAT_TXT = fileURLToPath(new URL('hat.txt', import.meta.url));

// Bir sayı bir karakterdir: 0 '(' ... 85 '~'; ters bölü (92) atlanır, Kalem metinlerinde kaçıştır.
const sayidan = (n) => String.fromCharCode(n + (n < 52 ? 40 : 41));
const sayiya = (h) => h.charCodeAt(0) - (h.charCodeAt(0) < 92 ? 40 : 41);
const ciftler = (dizge) => dizge.match(/../g).map(([x, y]) => `${sayiya(x) - SOLX},${sayiya(y) - ALTY}`);

// Harf adı bir karakterdir; süsler ^1 ... ^8 diye yazılır.
const AD = /^(\^\d|[^#])/u;

export function ac(metin) {
  return metin.split('\n').map((satir) => {
    const [ad] = AD.exec(satir) ?? [];
    if (!ad) return satir;
    const [en, ...cizgiler] = satir.slice(ad.length).split(' ');
    return `${ad} ${sayiya(en)} : ` + cizgiler.map((c) => (c[0] === '&'
      ? `&${c[1]} ${ciftler(c.slice(2))}` : ciftler(c).join(' '))).join(' / ');
  }).map((s) => s.trimEnd()).join('\n');
}

export function kapat(metin) {
  return metin.split('\n').map((satir, no) => {
    const kod = (n, ek) => {
      if (!(Number.isInteger(n) && n + ek >= 0 && n + ek <= 85)) throw new Error(`${no + 1}. satır: ${n} olmaz, ${-ek} ile ${85 - ek} arası bir tam sayı gerek`);
      return sayidan(n + ek);
    };
    const nokta = (p) => { const [x, y] = p.split(',').map(Number); return kod(x, SOLX) + kod(y, ALTY); };
    if (!satir || satir[0] === '#') return satir;
    const [, ad, en, govde] = /^(\^\d|.) +(\d+) *:(.*)$/u.exec(satir) ?? [];
    if (!ad) throw new Error(`${no + 1}. satır anlaşılmadı: ${satir}`);
    const cizgiler = govde.split('/').map((c) => c.trim()).filter(Boolean).map((c) => {
      const n = c.split(/\s+/);
      if (c[0] === '&') return n[0] + nokta(n[1]);
      if (n.length < 2) throw new Error(`${no + 1}. satır: bir çizgide en az iki nokta olur`);
      return n.map(nokta).join('');
    });
    return [ad + kod(+en, 0), ...cizgiler].join(' ');
  }).join('\n');
}

// Açıklamalar atılır; satır sonları \n, çift tırnak \" olur.
export const veri = (metin) => metin.split('\n').filter((s) => s && s[0] !== '#').join('\n');
export const kalem = (metin) => `"${veri(metin).replaceAll('"', '\\"').replaceAll('\n', '\\n')}"`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , is, dosya = HAT_TXT] = process.argv, isler = { ac, kapat, kalem };
  if (!isler[is]) { console.error('kullanım: cevir.mjs ac|kapat|kalem [dosya]'); process.exit(1); }
  process.stdout.write(isler[is](readFileSync(dosya, 'utf8')).trimEnd() + '\n');
}
