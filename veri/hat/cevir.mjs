#!/usr/bin/env node
// hat.txt'i okunaklı ondalık biçime açar, geri kapatır.
//
//   node veri/hat/cevir.mjs ac [hat.txt] > taslak.txt      düzenlemek için aç
//   node veri/hat/cevir.mjs kapat taslak.txt > hat.txt     düzenleyince kapat
//
// Açık biçimde bir harf şöyledir; çizgiler / ile, noktalar boşlukla ayrılır:
//
//   z 18 : -2,20 0,25 5,23 13,25 13,25 -2,0 -2,0 4,2 10,-2 15,2
//   i 12 : &ı 0,0 / &· 0,0                 ı ile · harflerinin kaymamış iskeletlerinden kurulur
//
// Kalem ilk noktadan sonuncuya, aradakilere doğru bükülerek gider. Yan yana iki aynı nokta sivri
// köşe yapar; iki noktalık çizgi düzdür. Taslağı görmek için: node veri/hat/numune.mjs iskelet

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { IZGARA } from './hat.mjs';

const { SOLX, ALTY } = IZGARA;
export const HAT_TXT = fileURLToPath(new URL('hat.txt', import.meta.url));

// Bir sayı bir karakterdir: 0 '(' ... 85 '~'. Ters bölü (92) atlanır; Kalem'de kaçış işaretidir.
const sayidan = (n) => String.fromCharCode(n + (n < 52 ? 40 : 41));
const sayiya = (h) => h.charCodeAt(0) - (h.charCodeAt(0) < 92 ? 40 : 41);

// Dosyanın bir satırı -> { ad, en, cizgiler }; açıklama ve boş satır -> null. Bir çizgi
// [[x, y], ...] ya da { parca, x, y } olur. Süslerin adı ^1 ... ^8'dir.
export function harfiOku(satir) {
  const [ad] = /^(\^\d|[^#])/u.exec(satir) ?? [];
  if (!ad) return null;
  const [en, ...cizgiler] = satir.slice(ad.length).split(' ');
  const noktalar = (c) => c.match(/../g).map(([x, y]) => [sayiya(x) - SOLX, sayiya(y) - ALTY]);
  return { ad, en: sayiya(en), cizgiler: cizgiler.map((c) => {
    if (c[0] !== '&') return noktalar(c);
    const [[x, y]] = noktalar(c.slice(2));
    return { parca: c[1], x, y };
  }) };
}

export const ac = (metin) => metin.split('\n').map((satir) => {
  const h = harfiOku(satir);
  if (!h) return satir;
  const cizgiler = h.cizgiler.map((c) => (c.parca ? `&${c.parca} ${c.x},${c.y}` : c.map((n) => n.join(',')).join(' ')));
  return `${h.ad} ${h.en} : ${cizgiler.join(' / ')}`.trimEnd();
}).join('\n');

export const kapat = (metin) => metin.split('\n').map((satir, no) => {
  const hata = (ileti) => { throw new Error(`${no + 1}. satır: ${ileti}`); };
  const kod = (n, ek) => (Number.isInteger(n) && n + ek >= 0 && n + ek <= 85 ? sayidan(n + ek)
    : hata(`${n} yerine ${-ek} ile ${85 - ek} arası bir tam sayı gerek`));
  const nokta = (p) => { const [x, y] = p.split(',').map(Number); return kod(x, SOLX) + kod(y, ALTY); };
  if (!satir || satir[0] === '#') return satir;
  const [, ad, en, govde] = /^(\^\d|.) +(\d+) *:(.*)$/u.exec(satir) ?? hata(`anlaşılmadı: ${satir}`);
  const cizgiler = govde.split('/').map((c) => c.trim()).filter(Boolean).map((c) => {
    const n = c.split(/\s+/);
    if (n.length < 2) hata('bir çizgide en az iki nokta olur');
    return c[0] === '&' ? n[0] + nokta(n[1]) : n.map(nokta).join('');
  });
  return [ad + kod(+en, 0), ...cizgiler].join(' ');
}).join('\n');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , is, dosya = HAT_TXT] = process.argv;
  if (is !== 'ac' && is !== 'kapat') { console.error('kullanım: cevir.mjs ac|kapat [dosya]'); process.exit(1); }
  process.stdout.write((is === 'ac' ? ac : kapat)(readFileSync(dosya, 'utf8')));
}
