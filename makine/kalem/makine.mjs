#!/usr/bin/env node
// Kalem ile yazılmış makineyi çalıştırır: makine.kalem'i derler, içteki makinenin açılış verisini
// ardına koyar, ortaya çıkan görüntüyü dıştaki bir makineye açtırır. İç içe iki Mürekkep.
//
//     node makine.mjs ham.img                                uçbirimde çalıştırır
//     node makine.mjs ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//     node makine.mjs --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//     node makine.mjs ham.img --goruntu ic.img               iç içe görüntüyü yazar; onu her makine açar
//
// Dıştaki makine JavaScript ile olandır. Başkası da olur: node makine.mjs --dis ../c/makine ham.img
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Derleyici } from '../../js/derleyici.js';

const BURASI = dirname(fileURLToPath(import.meta.url));
const YERLEŞİM = { kod: 0x1000, veri: 0x3000 }, İÇTEKİ = 0x4000;

function içİçe(yol, sınır = -1) {
  const d = new Derleyici(YERLEŞİM), giriş = d.derle(readFileSync(join(BURASI, 'makine.kalem'), 'utf8'));
  if (d.Hata) throw new Error(`makine.kalem:${d.Hata.satır}: ${d.Hata.ileti}`);
  if (d.Kod * 4 > YERLEŞİM.veri || d.Veri > İÇTEKİ) throw new Error('makine.kalem kendine ayrılan yere sığmadı');
  const veri = readFileSync(yol), g = Buffer.alloc(İÇTEKİ + veri.length);
  g.set(d.bellek.subarray(0, İÇTEKİ));
  g.set(veri, İÇTEKİ);
  g.writeInt32LE(27 | giriş << 16, 0);      // ÇAĞIR
  g.writeInt32LE(İÇTEKİ, 8);
  g.writeInt32LE(veri.length, 12);
  g.writeInt32LE(sınır, 16);
  return g;
}

let d = process.argv.slice(2), dıştaki = [process.execPath, join(BURASI, '../js/makine.mjs')];
if (d[0] === '--dis') { dıştaki = d[1].split(' '); d = d.slice(2); }
const çalıştır = (değerler, seçenek) => spawnSync(dıştaki[0], [...dıştaki.slice(1), ...değerler], { stdio: 'inherit', ...seçenek });

if (d[0] === '--uyum' && d.length > 2) {
  // Dıştaki makinenin künyesi bizi ilgilendirmez; içtekininki, GÜNLÜK aygıtıyla yan çıktıya yazılır.
  const dizin = mkdtempSync(join(tmpdir(), 'murekkep-')), değerler = [];
  for (let i = 1; i + 1 < d.length; i += 2) {
    writeFileSync(join(dizin, `${i}.img`), içİçe(d[i], +d[i + 1]));
    değerler.push(join(dizin, `${i}.img`), '2000000000');
  }
  const { stderr } = çalıştır(['--uyum', ...değerler], { stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 28 });
  rmSync(dizin, { recursive: true });
  process.stderr.write(stderr.toString('latin1').replace(/(durdu|doldu) \d+ [\da-f]{8} [\da-f]{8} \d+ \d+\n/g,
    (künye) => { process.stdout.write(künye); return ''; }), 'latin1');
} else if (d.length === 3 && d[1] === '--goruntu') {
  writeFileSync(d[2], içİçe(d[0]));
} else if (d.length === 1 || (d.length === 5 && d[1] === '--kare')) {
  const yol = `${d[0]}.ic`;
  writeFileSync(yol, içİçe(d[0]));
  process.exit(çalıştır([yol, ...d.slice(1)]).status);
} else console.error('kullanım: node makine.mjs [--dis makine] görüntü.img [--kare N --cikti ekran.pbm | --goruntu ic.img]');
