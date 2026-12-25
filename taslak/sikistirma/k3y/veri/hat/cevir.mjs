#!/usr/bin/env node
// hat.txt'i okunaklı ondalık biçime açar, geri kapatır.
//
//   node veri/hat/cevir.mjs ac > taslak.txt      düzenlemek için aç
//   node veri/hat/cevir.mjs kapat taslak.txt     taslağı sına, yanlışı yoksa hat.txt'e yaz
//
// Açık biçimde bir harf şöyledir; çizgiler / ile, noktalar boşlukla ayrılır:
//
//   z 18 : -2,20 0,25 5,23 13,25 13,25 -2,0 -2,0 4,2 10,-2 15,2
//   i 12 : &ı 0,0 / &· 0,0                 ı ile · harflerinin kaymamış iskeletlerinden kurulur
//
// Kalem ilk noktadan sonuncuya, aradakilere doğru bükülerek gider. Yan yana iki aynı nokta sivri
// köşe yapar; iki noktalık çizgi düzdür. Taslağı görmek için: node veri/hat/numune.mjs iskelet

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { IZGARA, kodla } from './hat.mjs';

const { SOLX, ALTY, NOKTA } = IZGARA;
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

// Taslağı hat.txt biçimine çevirir. Bulduğu ilk yanlışı satır numarasıyla bildirir.
export function kapat(metin) {
  const harfler = new Map();              // her harfin satırı ve parça olarak kullandığı harfler
  let no = 0;
  const hata = (ileti, satir = no) => { throw new Error(`${satir}. satır: ${ileti}`); };
  const kod = (n, ek) => (Number.isInteger(n) && n + ek >= 0 && n + ek <= 85 ? sayidan(n + ek)
    : hata(`${n} yerine ${-ek} ile ${85 - ek} arası bir tam sayı gerek`));
  const nokta = (p = '') => { const [x, y] = p.split(',').map(Number); return kod(x, SOLX) + kod(y, ALTY); };

  const satirlar = metin.split(/\r?\n/).map((satir) => {
    no++;
    if (!satir || satir[0] === '#') return satir;
    const [, ad, en, govde] = /^(\^\d|.) +(\d+) *:(.*)$/u.exec(satir) ?? hata(`anlaşılmadı: ${satir}`);
    if (ad !== '?' && kodla(ad)[0] === 63) hata(`${ad} harfi Windows-1254'te yok`);
    if (harfler.has(ad)) hata(`${ad} ikinci kez yazılmış`);
    const parcalar = [];
    harfler.set(ad, { no, parcalar });
    const cizgiler = govde.split('/').map((c) => c.trim()).filter(Boolean).map((c) => {
      const n = c.split(/\s+/);
      if (c[0] === '&') {
        if (n.length !== 2 || n[0].length !== 2) hata(`parça "&a 0,0" gibi yazılır: ${c}`);
        parcalar.push(n[0][1]);
        return n[0] + nokta(n[1]);
      }
      if (n.length < 2 || n.length > NOKTA) hata(`bir çizgide 2 ile ${NOKTA} arası nokta olur, burada ${n.length} var`);
      return n.map(nokta).join('');
    });
    return [ad + kod(+en, 0), ...cizgiler].join(' ');
  });

  const gez = (ad, yol) => {              // parçalar var olmalı, dönüp dolaşıp başa gelmemeli
    const h = harfler.get(ad) ?? hata(`parça olarak kullanılan ${ad} yok`, harfler.get(yol.at(-1)).no);
    if (yol.includes(ad)) hata(`${ad} kendi kendinin parçası olmuş`, h.no);
    for (const p of h.parcalar) gez(p, [...yol, ad]);
  };
  for (const ad of harfler.keys()) gez(ad, []);
  return satirlar.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , is, dosya, hedef = HAT_TXT] = process.argv;
  try {
    if (is === 'ac') process.stdout.write(ac(readFileSync(dosya ?? HAT_TXT, 'utf8')));
    else if (is === 'kapat' && dosya) {
      const metin = kapat(readFileSync(dosya, 'utf8'));
      writeFileSync(hedef, metin);
      console.log(`${hedef} yazıldı: ${kodla(metin).length} bayt`);
    } else throw new Error('kullanım: cevir.mjs ac [hat.txt]  ya da  cevir.mjs kapat taslak.txt [hat.txt]');
  } catch (h) {
    console.error(h.message);
    process.exitCode = 1;
  }
}
