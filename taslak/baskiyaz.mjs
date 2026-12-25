// özel kopyadaki sistemi açıp kâğıdı bastırır, iki yüzü .baski dosyası olarak yazar
const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/', S = '/tmp/claude-0/s/919849602988/scratchpad/';
const { sistemiDerle, Başsız, dolapYap } = await import(K + 'araclar/ortak.mjs');
import { writeFileSync, readFileSync } from 'node:fs';
const b = new Başsız(sistemiDerle({ sessiz: true }), { saklanan: dolapYap({ şair: readFileSync('/home/user/murekkep/veri/sair/sair.bin') }) });
b.senaryo('bekle 130; tuş giriş; bekle 60'); for (let i = 0; i < 6; i++) b.senaryo('tuş aşağı');
b.senaryo('tuş giriş; bekle 50; tuş sekme; tuş giriş');
let n = 0; while (b.kâğıtlar.length < (process.argv[2] ?? 2) && n++ < 4000) b.kareYürüt();
for (const [i, k] of b.kâğıtlar.entries()) {
  const t = Buffer.alloc(16 + k.damlalar.length * 6); t.write('MBSK', 0, 'latin1'); t.writeUInt32LE(k.en, 4); t.writeUInt32LE(k.boy, 8); t.writeUInt32LE(k.damlalar.length, 12);
  k.damlalar.forEach((d, j) => d.forEach((v, q) => t.writeInt16LE(v, 16 + j * 6 + q * 2)));
  writeFileSync(S + ['on', 'arka'][i] + '.baski', t); console.log(['on', 'arka'][i], k.damlalar.length);
}
