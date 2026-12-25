// Uyanışın aşamaları: kaç komut, kaç ms (wasm)
import { readFileSync } from 'node:fs';
const K = process.argv[2] ?? '/tmp/claude-0/s/919849602988/scratchpad/birlesik';
const { WasmMakine } = await import(K + '/okuyucu/makine-wasm.js'), { Başsız } = await import(K + '/araclar/ortak.mjs');
const g = new Uint8Array(readFileSync(K + '/yapim/murekkep.img')), b = new Başsız(new Uint8Array(4)), m = await WasmMakine.kur(readFileSync(K + '/okuyucu/makine.wasm'), b.makine.aygıtlar);
m.aç(g); b.makine = m; const t0 = performance.now(); let kare = 0, önce = 0;
const yaz = (s) => console.log(s.padEnd(44), String(kare).padStart(4), 'kare', (m.sayaç / 1e6).toFixed(1).padStart(8), 'M komut', (performance.now() - t0).toFixed(0).padStart(6), 'ms');
while (!m.sözcük[2]) { b.kareYürüt(); kare++; } yaz('kaynak açıldı, derleyici işe başladı/bitti');
for (let i = 0; i < 6; i++) { önce = m.sayaç; b.kareYürüt(); kare++; yaz(`  sonraki kare (+${((m.sayaç - önce) / 1e6).toFixed(1)})`); }
