import { readFileSync } from 'node:fs';
const src = readFileSync('sikistir.js', 'utf8').replace("let a = eğri[UÇ + (x >> 16)], h = -0x8000;", "globalThis.say = (globalThis.say ?? 0) + 1; if (say < 6) { console.log(say, 'd', d, 'x', x, 'w', w, w2, w3, 'girdi', sözü[11], sözü[10], 'ağırlık', uzman[11*KAYIT + w], uzman[11*KAYIT + w2], uzman[11*KAYIT + w3], 'kova', yer[11].toString(16), [...kovalar.subarray(yer[11], yer[11]+8)].join(' '), özet[11] >>> 0); }\n        let a = eğri[UÇ + (x >> 16)], h = -0x8000;");
const { writeFileSync } = await import('node:fs'); writeFileSync('_iz.js', src);
const { sıkıştır } = await import('./_iz.js');
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
sıkıştır([{ bayt: Buffer.concat([readFileSync(D + 'veri2.bin')]) }]);
