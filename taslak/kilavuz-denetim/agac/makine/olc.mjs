#!/usr/bin/env node
// Makineleri ölçer: kaç satırla yazılmışlar, saniyede kaç komut yürütüyorlar, sistemi ne kadarda açıyorlar.
//
//     node makine/olc.mjs                kurulu bütün diller
//     node makine/olc.mjs c rust         yalnız bunlar
//
// Yürütülen, sistemin kendisidir: önce bütün kaynağını derler, sonra içindekiler sayfasını kare kare çizer.
// Bilgisayarda o sırada çalışan başka işler sonucu bozmasın diye saate değil, harcanan işlemci süresine
// bakılır, üç ölçümün en iyisi alınır; hiç komut yürütmeden geçen süre (açılış, CRC) hesaptan düşülür.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sistemiDerle } from '../araclar/ortak.mjs';
import { hamGörüntü } from '../araclar/yap.mjs';
import { MAKİNELER, hazırla } from './makineler.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));

// Çocuk süreçlerin şimdiye dek harcadığı işlemci süresi, saniye (Linux dışında düz saat).
function süre() {
  try {
    const s = readFileSync('/proc/self/stat', 'latin1').replace(/^.*\) /, '').split(' ');
    return (+s[13] + +s[14]) / 100;
  } catch { return performance.now() / 1000; }
}

function çalıştır([program, ...değerler], ek) {
  const t = süre(), { status, stderr } = spawnSync(program, [...değerler, ...ek], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (status) throw new Error(stderr.toString());
  return süre() - t;
}

const enİyi = (ölç) => Math.min(ölç(), ölç(), ölç());

// Boş ve yalnızca açıklama olan satırlar sayılmaz.
const satırSay = (metin) => metin.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((s) => !/^\s*(\/\/.*|#([ !].*)?|--.*|;.*|=.*)?$/.test(s)).length;
// Makinenin kendisi (aygıtlar ve uçbirim dışında kalan bölümü), "---- makine" ile sonraki çizgi arasıdır.
const makineBölümü = (metin) => /-{8,} makine\b[^\n]*\n([\s\S]*?)\n[^\n]*-{8,} /.exec(metin)?.[1] ?? metin;

const dizin = mkdtempSync(join(tmpdir(), 'murekkep-')), ham = join(dizin, 'ham.img'), resim = join(dizin, 'ekran.pbm');
process.on('exit', () => rmSync(dizin, { recursive: true, force: true }));
writeFileSync(ham, hamGörüntü(sistemiDerle({ sessiz: true })));

const istenen = process.argv.slice(2), oku = (dosya) => readFileSync(join(BURASI, dosya), 'utf8');
console.log('| dil | makinenin kendisi | bütünü | milyon komut/sn | sistemin açılışı |\n|:--|--:|--:|--:|--:|');
for (const m of MAKİNELER.filter((m) => !istenen.length || istenen.includes(m.dizin))) {
  const { yok, komut } = hazırla(m);
  const öz = m.öz ? oku(m.öz) : makineBölümü(oku(m.dosya)), bütün = satırSay(oku(m.dosya)) + (m.öz && m.öz !== m.dosya ? satırSay(öz) : 0);
  const baş = `| ${m.ad} | ${satırSay(öz)} satır | ${bütün} satır |`;
  if (yok) { console.log(`${baş} ${yok} | |`); continue; }
  const yürüt = (n) => çalıştır(komut, ['--uyum', ham, String(n)]);
  const boşta = enİyi(() => yürüt(0));
  let n = 1e6, t = yürüt(n) - boşta;
  while (t < 2 && n < 1e9) { n *= t < 0.2 ? 10 : 3; t = yürüt(n) - boşta; }
  const hız = n / Math.min(t, yürüt(n) - boşta, yürüt(n) - boşta) / 1e6;
  const aç = () => çalıştır(komut, [ham, '--kare', '1', '--cikti', resim]), açılış = m.ağır ? aç() : enİyi(aç);
  console.log(`${baş} ${hız.toFixed(hız < 1 ? 2 : hız < 10 ? 1 : 0)} | ${açılış.toFixed(açılış < 10 ? 2 : 0)} sn |`);
}
