import { readFileSync, writeFileSync } from 'node:fs';
const { bastır } = await import(process.argv[2] + '/okuyucu/araclar/bas.mjs');
const { pdfYap } = await import(process.argv[2] + '/okuyucu/pdf.js');
const t = Date.now(), y = bastır(readFileSync(process.argv[2] + '/yapim/murekkep.img'));
console.log(y.map((k) => [k.en, k.boy, k.damlalar.length]), ((Date.now() - t) / 1000).toFixed(1) + ' sn');
writeFileSync(process.argv[3], await pdfYap(y.map((k) => ({ en: k.en, boy: k.boy, damlalar: Int32Array.from(k.damlalar.flat()) }))));
