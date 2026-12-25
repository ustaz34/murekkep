#!/usr/bin/env node
// Uyum sınamalarını koşturur.
//
//   node testler/uyum/kostur.mjs                      kurulu bütün dillerin makineleri
//   node testler/uyum/kostur.mjs python go            yalnız bunlar
//   node testler/uyum/kostur.mjs --secki bash         her dokuma ve çorbadan onda biri
//   node testler/uyum/kostur.mjs -- ./makinem         kendi makineniz ("--uyum …" sona eklenir)
//
// Yanlış bir yanıt bulunca, makineyi giderek kısalan komut sayılarıyla yeniden çalıştırıp
// başvuru makinesinden ayrıldığı ilk komutu bulur ve gösterir.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MAKİNELER, hazırla } from '../../makine/makineler.mjs';
import { görüntüleriYaz } from './uret.mjs';
import { uyumMakinesi, künye } from './basvuru.mjs';
import { sök } from './cevirici.mjs';

function çalıştır([program, ...değerler], ek) {
  return execFileSync(program, [...değerler, '--uyum', ...ek], {
    encoding: 'utf8', maxBuffer: 1 << 26, timeout: 1200000, stdio: ['ignore', 'pipe', 'pipe'],
  }).trimEnd().split('\n').map((s) => s.trim().replace(/\s+/g, ' '));
}

// Bütün sınamaları tek seferde verir; yanıt sayısı tutmazsa tek tek dener.
function yanıtlar(komut, sınamalar) {
  const ek = sınamalar.flatMap((s) => [s.yol, String(s.sınır)]);
  try {
    const y = çalıştır(komut, ek);
    if (y.length === sınamalar.length) return y;
  } catch (e) { if (sınamalar.length === 1) return [`çöktü: ${(e.stderr || e.message).trim().split('\n').at(-1)}`]; }
  return sınamalar.length === 1 ? ['yanıt yok'] : sınamalar.flatMap((s) => yanıtlar(komut, [s]));
}

// Makinenin başvurudan ayrıldığı ilk komutu ikili aramayla bulup anlatır.
function ayrılık(komut, { yol, veri, sınır }) {
  const beklenen = (n) => künye(uyumMakinesi(veri).ilerle(n));
  const bulunan = (n) => yanıtlar(komut, [{ yol, sınır: n }])[0];
  let aynı = 0, farklı = Math.min(sınır, uyumMakinesi(veri).ilerle(sınır).sayaç);
  if (bulunan(0) !== beklenen(0)) return `daha hiçbir komut yürütülmeden\n      beklenen ${beklenen(0)}\n      bulunan  ${bulunan(0)}`;
  if (bulunan(farklı) === beklenen(farklı)) farklı = sınır;
  while (farklı - aynı > 1) {
    const orta = aynı + farklı >> 1;
    if (bulunan(orta) === beklenen(orta)) aynı = orta; else farklı = orta;
  }
  const m = uyumMakinesi(veri).ilerle(aynı), w = m.sözcük[m.pc], r = (i) => m.yazmaç[m.f + (w >>> i & 255)];
  const y = w & 128 ? w >> 24 : r(24), önce = { pc: m.pc * 4, yazmaç: m.yazmaç.slice(), sözcük: m.sözcük.slice() };
  const satırlar = [`${farklı}. komut, ${önce.pc} adresinde: ${sök(w)}     (r[a] = ${r(8)}, x = ${r(16)}, y = ${y}, f = ${m.f})`];
  m.ilerle(farklı);
  const değişen = (yeni, eski, ad) => { for (let i = 0, n = 0; i < yeni.length && n < 4; i++) if (yeni[i] !== eski[i]) { satırlar.push(`${ad(i)}: ${eski[i]} → ${yeni[i]}`); n++; } };
  değişen(m.yazmaç, önce.yazmaç, (i) => `doğrusu  r[f + ${i - m.f}]`);
  değişen(m.sözcük, önce.sözcük, (i) => `doğrusu  bellek ${i * 4}`);
  return [...satırlar, `beklenen ${beklenen(farklı)}`, `bulunan  ${bulunan(farklı)}`].join('\n      ');
}

// Bir makineyi bütün sınamalardan geçirir; yanlışların sayısını ve ilk birkaçının açıklamasını döndürür.
export function sına(komut, sınamalar = görüntüleriYaz()) {
  const y = yanıtlar(komut, sınamalar), yanlış = sınamalar.filter((s, i) => y[i] !== s.beklenen);
  const anlatım = yanlış.slice(0, 3).map((s) => `${s.ad}: ${ayrılık(komut, s)}`);
  if (yanlış.length > 3) anlatım.push(`şunlar da yanlış: ${yanlış.slice(3).map((s) => s.ad).join(' ')}`);
  return { yanlış: yanlış.length, anlatım: anlatım.join('\n   ') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = process.argv.slice(2).filter((a) => a !== '--secki'), kendi = d.indexOf('--');
  const liste = kendi >= 0 ? [{ ad: d[kendi + 1], hazır: d.slice(kendi + 1) }] : MAKİNELER.filter((m) => !d.length || d.includes(m.dizin));
  const sınamalar = görüntüleriYaz().filter((s, i) => !process.argv.includes('--secki') || s.öbek || i % 10 === 0);
  let kötü = 0;
  for (const m of liste) {
    const { yok, komut } = m.hazır ? { komut: m.hazır } : hazırla(m);
    if (yok) { console.log(`-  ${m.ad}: atlandı, ${yok}`); continue; }
    const t = performance.now(), { yanlış, anlatım } = sına(komut, sınamalar);
    console.log(`${yanlış ? '✗' : '✓'}  ${m.ad}: ${sınamalar.length - yanlış}/${sınamalar.length}  (${((performance.now() - t) / 1000).toFixed(1)} sn)`);
    if (yanlış) console.log(`   ${anlatım}`);
    kötü += yanlış;
  }
  process.exit(kötü ? 1 : 0);
}
