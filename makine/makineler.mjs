// Makinenin bütün uygulamaları: nasıl derlenir, nasıl çalıştırılır. Uyum sınaması (testler/uyum/),
// ölçüm (olc.mjs) ve depodaki sınamalar bu listeyi kullanır. Derlenenler yapim/makine/ dizinine konur.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const BURASI = dirname(fileURLToPath(import.meta.url));
const YAPIM = join(BURASI, '../yapim/makine');

// ad, dizin, kaynak dosya, gereken araç; yap(kaynak, çıktı): derleme komutu; komut: çalıştırma komutu
export const MAKİNELER = [
  { ad: 'Python', dizin: 'python', dosya: 'makine.py', araç: 'python3', komut: (k) => ['python3', k] },
];

function kurulu(araç) {
  return (process.env.PATH ?? '').split(':').some((d) => existsSync(join(d, araç)));
}

// Gerekirse derler; { komut } ya da toolchain yoksa { yok: neden } döndürür.
export function hazırla(m) {
  const kaynak = join(BURASI, m.dizin, m.dosya), çıktı = join(YAPIM, m.dizin, 'makine');
  if (!kurulu(m.araç)) return { yok: `"${m.araç}" kurulu değil` };
  if (m.yap) {
    mkdirSync(dirname(çıktı), { recursive: true });
    const yeni = Math.max(...readdirSync(dirname(kaynak)).map((d) => statSync(join(dirname(kaynak), d)).mtimeMs));
    const damga = join(dirname(çıktı), m.damga ?? 'makine');
    if (!existsSync(damga) || statSync(damga).mtimeMs < yeni) for (const [p, ...d] of [m.yap(kaynak, çıktı)].flat(m.çok ? 1 : 0)) execFileSync(p, d, { stdio: ['ignore', 'ignore', 'inherit'], cwd: dirname(çıktı) });
  }
  return { komut: m.komut(kaynak, çıktı) };
}
