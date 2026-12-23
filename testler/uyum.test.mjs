// Tek sayfalık tarif (belgeler/makine.md) yeter mi? makine/ dizinindeki her uygulama, uyum
// sınamalarının hepsini bit bit doğru yürütmeli ve sistemin kendisini aynı ekranla açmalıdır.
// Derleyicisi ya da yorumlayıcısı kurulu olmayan diller atlanır. Bash gibi ağır kalanlar için
// sınamalardan bir seçki koşar; HEPSI=1 ile onlar da baştan sona sınanır (birkaç dakika sürer).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MAKİNELER, hazırla } from '../makine/makineler.mjs';
import { sistemiDerle } from '../araclar/ortak.mjs';
import { hamGörüntü } from '../araclar/yap.mjs';
import { görüntüleriYaz } from './uyum/uret.mjs';
import { sına } from './uyum/kostur.mjs';

const dizin = mkdtempSync(join(tmpdir(), 'murekkep-uyum-')), ham = join(dizin, 'ham.img');
const sınamalar = görüntüleriYaz();
const seçki = sınamalar.filter((s, i) => s.öbek || i % 10 === 0);
const hafif = (m) => !m.ağır || process.env.HEPSI;
let içindekiler;                    // JavaScript'teki makinenin açtığı ilk sayfa

function sayfa([program, ...değerler], ad) {
  const yol = join(dizin, `${ad}.pbm`);
  execFileSync(program, [...değerler, ham, '--kare', '2', '--cikti', yol], { stdio: ['ignore', 'ignore', 'ignore'] });
  return readFileSync(yol);
}

for (const m of MAKİNELER) {
  test(`${m.ad}: uyum`, (t) => {
    const { yok, komut } = hazırla(m);
    if (yok) return t.skip(yok);
    const { yanlış, anlatım } = sına(komut, hafif(m) ? sınamalar : seçki);
    assert.equal(yanlış, 0, `${yanlış} sınama tutmadı\n   ${anlatım}`);
  });
  test(`${m.ad}: sistemi açar`, (t) => {
    const { yok, komut } = hazırla(m);
    if (yok) return t.skip(yok);
    if (!hafif(m)) return t.skip('bu dilde birkaç dakika sürüyor; HEPSI=1 ile sınanır');
    if (!içindekiler) {
      writeFileSync(ham, hamGörüntü(sistemiDerle({ sessiz: true })));
      içindekiler = sayfa(hazırla(MAKİNELER.find((m) => m.dizin === 'js')).komut, 'js');
    }
    assert.ok(sayfa(komut, m.dizin).equals(içindekiler), 'ekran, JavaScript makinesininkinden farklı');
  });
}

process.on('exit', () => rmSync(dizin, { recursive: true, force: true }));
