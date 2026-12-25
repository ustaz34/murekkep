#!/usr/bin/env node
// Sıkıştırma modelinin sabitlerini kâğıda girecek kaynağa göre yeniden arar; bulduğunu
// js/sikistir.js ile kaynak/model.kalem'e birlikte yazar. Ne zaman, nasıl: OKU.md
//
//   node araclar/ayar/ayarla.mjs [dakika]            varsayılan 20
//   node araclar/ayar/ayarla.mjs [dakika] --dene     arar, ama dosyalara dokunmaz
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cpus } from 'node:os';
import { KÖK, sistemiDerle, tohumuDerle, arşiv, TOHUM_YERİ } from '../ortak.mjs';
import { bayta, metne } from '../../js/harfler.js';
import * as eldeki from '../../js/sikistir.js';

const dakika = +(process.argv.slice(2).find((x) => x > 0) ?? 20), yaz = !process.argv.includes('--dene');
const yer = join(KÖK, 'yapim/ayar'), ayar = join(yer, 'ayar');
mkdirSync(yer, { recursive: true });

// Derlem: açılışta sıkışacak yazı ile derleyicinin kodu
const { derleyici: d } = tohumuDerle(), { metin } = sistemiDerle({ sessiz: true });
const YAZI = join(yer, 'yazi.bin'), KOD = join(yer, 'kod.bin');
writeFileSync(YAZI, Buffer.concat([d.bellek.subarray(TOHUM_YERİ.veri, d.Veri), arşiv(metin)]));
writeFileSync(KOD, d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4));

const UZMAN = eldeki.YAZIDA.split(' ').length;
if (eldeki.KODDA.split(' ').length !== UZMAN) throw new Error('YAZIDA ile KODDA aynı sayıda uzman saymalı');
execFileSync(process.env.CC ?? 'cc', ['-O3', '-funroll-loops', '-march=native', '-w', `-DUZMAN=${UZMAN}`, '-o', ayar, join(KÖK, 'araclar/ayar/ayar.c'), '-lm'], { stdio: 'inherit' });

const onaltılık = (s) => Buffer.from(bayta(s)).toString('hex'), harfler = (h) => metne(Buffer.from(h, 'hex'));
const oku = (satır) => {
  const [süre, bayt, hız, ağırlık, karma, türler, uzmanlar] = satır.split(' ');
  return { süre: +süre, bayt: +bayt, HIZ: +hız, AĞIRLIK: +ağırlık, KARMA: +karma, TÜRLER: harfler(türler), uzmanlar: harfler(uzmanlar) };
};

// Aynı aramayı ayrı zarlarla yan yana koşturur; en iyisini döndürür.
async function ara(ad, dosya, ham, saniye, hoşgörü, s) {
  const koşu = saniye ? Math.min(2, cpus().length) : 1;
  const sonuçlar = await Promise.all(Array.from({ length: koşu }, (_, zar) => new Promise((tamam, olmadı) => {
    const c = spawn(ayar, [dosya, ham, saniye, hoşgörü, zar + 1, s.HIZ, s.AĞIRLIK, s.KARMA, onaltılık(s.TÜRLER), onaltılık(s.uzmanlar)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let kalan = '', son;
    c.stdout.on('data', (b) => {
      const satırlar = (kalan + b).split('\n');
      kalan = satırlar.pop();
      for (const x of satırlar) { son = oku(x); if (saniye) console.log(`${ad} ${zar + 1}. arama ${String(son.süre).padStart(5)} sn ${son.bayt.toFixed(1)} bayt  ${son.uzmanlar}`); }
    });
    c.on('close', (k) => (k ? olmadı(new Error(`ayar ${k} ile bitti`)) : tamam(son)));
  })));
  return sonuçlar.reduce((a, b) => (b.bayt < a.bayt ? b : a));
}

const ilk = { HIZ: eldeki.HIZ, AĞIRLIK: eldeki.AĞIRLIK, KARMA: eldeki.KARMA, TÜRLER: eldeki.TÜRLER };
const yazı = await ara('yazı', YAZI, 0, dakika * 60, 14, { ...ilk, uzmanlar: eldeki.YAZIDA });
// Kodun uzmanları, yazıda bulunan öteki sabitlerle aranır: ikisi aynı tabloları kullanır.
const kod = await ara('kod', KOD, 7, dakika * 10, 4, { ...yazı, uzmanlar: eldeki.KODDA });

const [y0, k0] = [await ara('', YAZI, 0, 0, 0, { ...ilk, uzmanlar: eldeki.YAZIDA }), await ara('', KOD, 7, 0, 0, { ...ilk, uzmanlar: eldeki.KODDA })];
console.log(`yazı ${y0.bayt} → ${yazı.bayt}, kod ${k0.bayt} → ${kod.bayt} bayt`);

// Sabitler iki dosyada da aynı adla durur; yalnız kaçışlar başkadır.
const kaçır = (s, tırnak) => s.replaceAll('\\', '\\\\').replaceAll('\n', '\\n').replaceAll(tırnak, '\\' + tırnak);
function değiştir(dosya, tırnak, ekle = (s) => s) {
  const yol = join(KÖK, dosya);
  let s = readFileSync(yol, 'utf8');
  const koy = (kalıp, değer) => {
    if (s.match(new RegExp(kalıp, 'g'))?.length !== 1) throw new Error(`${dosya}: ${kalıp} bir kez geçmeliydi`);
    s = s.replace(new RegExp(kalıp), (_, a, b) => a + değer + b);
  };
  for (const [ad, x] of [['YAZIDA', yazı.uzmanlar], ['KODDA', kod.uzmanlar], ['TÜRLER', yazı.TÜRLER]]) koy(`(${ad} = ${tırnak}).*(${tırnak})`, ekle(kaçır(x, tırnak)));
  koy('(\\bHIZ = )\\d+()', yazı.HIZ);
  koy('(AĞIRLIK = )\\d+()', yazı.AĞIRLIK);
  koy('(KARMA(?:_ÇARPANI)? = )0x[0-9A-F]+()', '0x' + (yazı.KARMA >>> 0).toString(16).toUpperCase().padStart(8, '0'));
  writeFileSync(yol, s);
}
if (!yaz) console.log('dosyalara dokunulmadı');
else {
  değiştir('js/sikistir.js', "'");
  değiştir('kaynak/model.kalem', '"', (s) => s.replaceAll('{', '\\{'));
  console.log(execFileSync(process.execPath, [join(KÖK, 'araclar/yap.mjs')], { encoding: 'utf8' }));
  console.log('sabitler js/sikistir.js ile kaynak/model.kalem\'e yazıldı; sınayın: node --test testler/sikistirma.test.mjs');
}
const geçmeyen = [...'BFLETÜNUMV61'].filter((h) => !yazı.uzmanlar.includes(h));
if (geçmeyen.length) console.log(`artık hiçbir uzman şunlara bakmıyor, hesaplandıkları satırlar silinebilir: ${geçmeyen.join(' ')}`);
