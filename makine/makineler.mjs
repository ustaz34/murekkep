// Makinenin bütün uygulamaları: nasıl derlenir, nasıl çalıştırılır. Uyum sınaması (testler/uyum/),
// ölçüm (olc.mjs) ve depodaki sınamalar bu listeyi kullanır. Derlenenler yapim/makine/ altına konur.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));

// Komutlarda $K kaynak dosyanın, $D derlenenlerin konduğu dizinin yeridir. "öz", makinenin kendisi
// ayrı bir dosyadaysa odur; "ağır", her gün sınanamayacak kadar yavaş, "yalnız", tek bir sistem için
// yazılmış demektir.
export const MAKİNELER = [
  { ad: 'C', dosya: 'c/makine.c', öz: 'c/cekirdek.h', derle: 'cc -O2 -o $D/makine $K', çalıştır: '$D/makine' },
  { ad: 'x86-64', dosya: 'x86-64/makine.asm', derle: 'nasm -f elf64 -o $D/makine.o $K && ld -s -z noseparate-code -o $D/makine $D/makine.o', çalıştır: '$D/makine', yalnız: 'linux-x64' },
  { ad: 'Rust', dosya: 'rust/makine.rs', derle: 'rustc -O --edition 2021 -o $D/makine $K', çalıştır: '$D/makine' },
  { ad: 'Zig', dosya: 'zig/makine.zig', derle: 'zig build-exe -O ReleaseFast -femit-bin=$D/makine $K', çalıştır: '$D/makine' },
  { ad: 'Go', dosya: 'go/makine.go', derle: 'go build -o $D/makine $K', çalıştır: '$D/makine' },
  { ad: 'Swift', dosya: 'swift/makine.swift', derle: 'swiftc -O -o $D/makine $K', çalıştır: '$D/makine' },
  { ad: 'C#', dosya: 'csharp/Makine.cs', derle: 'dotnet build -c Release -o $D -p:BaseIntermediateOutputPath=$D/ara/ $Kproj', çalıştır: 'dotnet $D/Makine.dll' },
  { ad: 'Java', dosya: 'java/Makine.java', derle: 'javac -encoding UTF-8 -d $D $K', çalıştır: 'java -cp $D Makine' },
  { ad: 'Dart', dosya: 'dart/makine.dart', derle: 'dart compile exe -o $D/makine $K', çalıştır: '$D/makine' },
  { ad: 'JavaScript', dosya: 'js/makine.mjs', öz: '../js/makine.js', çalıştır: 'node $K' },
  { ad: 'Python', dosya: 'python/makine.py', çalıştır: 'python3 $K' },
  { ad: 'Ruby', dosya: 'ruby/makine.rb', çalıştır: 'ruby $K' },
  { ad: 'PHP', dosya: 'php/makine.php', çalıştır: 'php $K' },
  { ad: 'Perl', dosya: 'perl/makine.pl', çalıştır: 'perl $K' },
  { ad: 'Lua', dosya: 'lua/makine.lua', çalıştır: 'lua $K' },
  { ad: 'AWK', dosya: 'awk/makine.awk', çalıştır: 'awk -f $K --' },
  { ad: 'Bash', dosya: 'bash/makine.sh', çalıştır: 'bash $K', ağır: true },
  { ad: 'Kalem', dosya: 'kalem/makine.mjs', öz: 'kalem/makine.kalem', çalıştır: 'node $K' },
].map((m) => ({ ...m, dizin: dirname(m.dosya) }));

const kurulu = (araç) => (process.env.PATH ?? '').split(delimiter).some((d) => existsSync(join(d, araç)));

// Gerekirse derler; { komut } ya da araçlardan biri eksikse { yok: neden } döndürür.
export function hazırla(m) {
  const K = join(BURASI, m.dosya), D = join(BURASI, '../yapim/makine', m.dizin), damga = join(D, 'derlendi');
  const yerleştir = (s) => s.replaceAll('$K', K).replaceAll('$D', D);
  const eksik = [m.derle, m.çalıştır].flatMap((k) => k?.split(' && ') ?? []).map((k) => k.split(' ')[0]).find((a) => a[0] !== '$' && !kurulu(a));
  if (m.yalnız && m.yalnız !== `${process.platform}-${process.arch}`) return { yok: `yalnız ${m.yalnız} içindir` };
  if (eksik) return { yok: `"${eksik}" kurulu değil` };
  if (m.derle) {
    mkdirSync(D, { recursive: true });
    const kaynaklar = readdirSync(dirname(K)).map((d) => statSync(join(dirname(K), d)).mtimeMs);
    if (!existsSync(damga) || statSync(damga).mtimeMs < Math.max(...kaynaklar)) {
      for (const k of m.derle.split(' && ')) {
        const [araç, ...girdiler] = k.split(' ').map(yerleştir);
        execFileSync(araç, girdiler, { cwd: D, stdio: ['ignore', 'ignore', 'inherit'] });
      }
      writeFileSync(damga, `${basename(K)}\n`);
    }
  }
  return { komut: m.çalıştır.split(' ').map(yerleştir) };
}
