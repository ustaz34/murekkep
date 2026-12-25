// Tek sayfalık tarif (belgeler/makine.md) yeter mi? makine/ dizinindeki her uygulama, uyum
// sınamalarının hepsini bit bit doğru yürütmeli ve sistemin kendisini aynı ekranla açmalıdır.
// Derleyicisi ya da yorumlayıcısı kurulu olmayan diller atlanır. Bash gibi ağır kalanlar için
// sınamalardan bir seçki koşar; HEPSI=1 ile onlar da baştan sona sınanır (birkaç dakika sürer).
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { MAKİNELER, hazırla } from '../makine/makineler.mjs';
import { WasmMakine } from '../okuyucu/makine-wasm.js';
import { DURDU } from '../js/makine.js';
import { sistemiDerle } from '../araclar/ortak.mjs';
import { hamGörüntü } from '../araclar/yap.mjs';
import { görüntüleriYaz } from './uyum/uret.mjs';
import { donat, özet } from './uyum/basvuru.mjs';
import { çevir } from './uyum/cevirici.mjs';

const dizin = mkdtempSync(join(tmpdir(), 'murekkep-uyum-')), ham = join(dizin, 'ham.img'), taşan = join(dizin, 'tasan.img');
const sınamalar = görüntüleriYaz();
const çalıştır = promisify(execFile), KOŞTUR = fileURLToPath(new URL('uyum/kostur.mjs', import.meta.url));
const hafif = (m) => !m.ağır || process.env.HEPSI;
let içindekiler;                    // JavaScript'teki makinenin açtığı ilk sayfa

// Görüntüyü "kare" kare yürütüp ekranın PBM dosyasını okur.
async function ekran({ dizin: dil }, [program, ...değerler], görüntü, kare) {
  const yol = join(dizin, `${dil}.pbm`);
  await çalıştır(program, [...değerler, görüntü, '--kare', String(kare), '--cikti', yol], { maxBuffer: 1 << 26 });
  return readFileSync(yol);
}

// Resmin satır düzenini, bit sırasını ve belleğin sonunu aşan satırları yoklayan küçük bir program:
// son yüz satırı desenle doldurur, ilk karede boş bir yeri, sonrakilerde o deseni gösterir.
const DESEN = 0x01c64e6d;
writeFileSync(taşan, çevir(`
    UZUN r1 ${0x800000 - 100 * 48}
    UZUN r2 ${DESEN}
    AL r3 1200
  dön: ÇIKAR r3 r3 1; ÇARP r4 r3 r2; YAZ4 r4 r1 r3; DOLUYSA r3 dön
    UZUN r6 0x100000
    AYGIT r7 r6 1
  göster: AYGIT r7 r1 1; GİT göster`));
const desen = Buffer.from(Int32Array.from({ length: 1200 }, (_, i) => Math.imul(i, DESEN)).buffer);
const ters = (b) => parseInt(b.toString(2).padStart(8, '0').split('').reverse().join(''), 2);
const taşanEkran = Buffer.concat([Buffer.from('P4\n360 512\n'), Buffer.from(desen.filter((_, i) => i % 48 < 45)).map(ters), Buffer.alloc(412 * 45)]);

// Diller birbirini beklemez: her çekirdekte bir tanesi sınanır.
describe('makineler', { concurrency: availableParallelism() }, () => {
  before(async () => {
    writeFileSync(ham, hamGörüntü(sistemiDerle({ sessiz: true })));
    const js = MAKİNELER.find((m) => m.dizin === 'js');
    içindekiler = await ekran({ dizin: 'ilk' }, hazırla(js).komut, ham, 2);
  });
  for (const m of MAKİNELER) test(m.ad, async (t) => {
    const { yok, komut } = hazırla(m);
    if (yok) return t.skip(yok);
    await t.test('uyum', async () => {
      const { stdout } = await çalıştır('node', [KOŞTUR, ...(hafif(m) ? [] : ['--secki']), m.dizin]).catch((e) => e);
      assert.match(stdout ?? '', /^✓/, stdout);
      assert.ok((await ekran(m, komut, taşan, 2)).equals(taşanEkran), 'belleğin sonunu aşan resim yanlış çıktı');
    });
    await t.test('sistemi açar', async (t) => {
      if (!hafif(m)) return t.skip('bu dilde birkaç dakika sürüyor; HEPSI=1 ile sınanır');
      assert.ok((await ekran(m, komut, ham, 2)).equals(içindekiler), 'ekran, JavaScript makinesininkinden farklı');
    });
  });
});

// Telefonlarda çalışan, C çekirdeğinin derlenmiş hâlidir (okuyucu/makine.wasm). Yazmaçları dışarıdan
// görünmez; belleğine ve kaç komut yürüttüğüne bakılır. Çekirdek değişince o da yeniden derlenmelidir.
test('WebAssembly: uyum', async () => {
  const w = await WasmMakine.kur(readFileSync(new URL('../okuyucu/makine.wasm', import.meta.url)), {});
  const m = donat((aygıtlar) => Object.assign(w, { aygıtlar }));
  for (const { ad, sınır, veri, beklenen } of sınamalar) {
    m.baştan(veri).ilerle(sınır);
    const bulunan = [m.durum === DURDU ? 'durdu' : 'doldu', m.sayaç, özet(m.bayt)].join(' ');
    assert.ok(beklenen.startsWith(bulunan), `${ad}: beklenen ${beklenen}, bulunan ${bulunan}; okuyucu/makine.wasm eski olabilir`);
  }
});

after(() => rmSync(dizin, { recursive: true, force: true }));
