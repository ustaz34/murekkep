// node boy.mjs <ağaç>: model ile tohumun boyu (sıkışık), kaynaklarının arşive kattığı bayt (aşağı yukarı)
const A = process.argv[2]; const { açıcıyıDerle } = await import(`${A}/araclar/yap.mjs`); const { sıkıştır, FİLİZ } = await import(`${A}/js/sikistir.js`); const { bayta } = await import(`${A}/js/harfler.js`);
const { readFileSync } = await import('node:fs');
const { tohum, model } = açıcıyıDerle(), K = (f) => bayta(readFileSync(`${A}/kaynak/${f}.kalem`, 'utf8')), L = (...p) => sıkıştır(p).length;
const taban = K('derleyici'), kay = (f) => L({ bayt: Buffer.concat([taban, K(f)]) }) - L({ bayt: taban });
console.log('tohum', 44 + tohum.bayt.length, 'model', L({ bayt: model.bayt, tür: FİLİZ }), `(${model.bayt.length})`, 'kaynak: model', kay('model'), 'tohum', kay('tohum'), 'filiz', kay('filiz'));
