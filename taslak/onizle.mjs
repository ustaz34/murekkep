// .baski → PNG (kendi basit dökümümle): node onizle.mjs on 110
import { readFileSync, writeFileSync } from 'node:fs';
import { kâğıdaDök } from '/home/user/murekkep/testler/cekim.mjs';
import { png } from '/home/user/murekkep/araclar/ortak.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/', [ad, dpi] = process.argv.slice(2);
const b = readFileSync(S + ad + '.baski'), n = b.readUInt32LE(12), d = Array.from({ length: n }, (_, i) => [0, 2, 4].map((q) => b.readInt16LE(16 + i * 6 + q)));
const r = kâğıdaDök({ en: b.readUInt32LE(4), boy: b.readUInt32LE(8), damlalar: d }, dpi / 25.4);
writeFileSync(S + ad + '-onizle.png', png(r.gri, r.en, r.boy)); console.log(r.en, r.boy);
