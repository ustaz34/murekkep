// özel kopyadaki bütün sistemi açar, matbaaya bastırır, fotoğrafından geri okur
const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/';
const { sistemiDerle, Başsız, png } = await import(K + 'araclar/ortak.mjs');
const { yapraklariBul, Toplayici } = await import(K + 'js/yaprak-oku.js');
const { kâğıdaDök, fotoğrafla } = await import('/home/user/murekkep/testler/cekim.mjs');
import { writeFileSync, readFileSync } from 'node:fs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/';
const sn = (t) => ((performance.now() - t) / 1000).toFixed(1) + ' sn';
let t = performance.now();
const b = new Başsız(sistemiDerle());
b.senaryo('bekle 130; tuş giriş; bekle 4');
for (let i = 0; i < 6; i++) b.senaryo('tuş aşağı');
b.senaryo('tuş giriş; bekle 3; tuş sekme; tuş giriş'); console.log('matbaaya kadar', sn(t));
t = performance.now(); let n = 0;
while (b.kâğıtlar.length < 1 && n++ < 3000) b.kareYürüt();
console.log('ön yüz', b.kâğıtlar[0]?.damlalar.length, 'damla', sn(t));
const k = b.kâğıtlar[0];
const pul = (ad) => +readFileSync(K + 'kaynak/matbaa.kalem', 'utf8').match(new RegExp(ad + ' = (\\d+)'))[1];
const boylar = [[pul('PUL_ENİ'), pul('PUL_BOYU')]], göze = pul('GÖZE') / 100;
for (const pxGöze of (process.argv[2] ?? '3.2').split(',').map(Number)) {
  t = performance.now(); const r = kâğıdaDök(k, pxGöze / göze); const f = fotoğrafla(r); console.log(pxGöze, 'px/göze', f.en, '×', f.boy, sn(t));
  t = performance.now(); const y = yapraklariBul(f.gri, f.en, f.boy, { boylar }); const top = new Toplayici(); top.ekle(y);
  console.log('  çözülen', y.map((x) => `${x.kunye?.no}: ${x.cozulen}/${x.B}`).join('  '), sn(t));
  const v = top.bitti(); console.log('  veri', v?.length);
  if (v) { const g = b.makine.bayt; let yer = -1; for (let a = 0; a < 0x400000 && yer < 0; a += 4) { let i = 0; while (i < 64 && g[a + i] === v[i]) i++; if (i === 64) yer = a; } console.log('  bellekteki görüntüyle aynı mı:', yer.toString(16), v.every((x, i) => x === g[yer + i])); }
  if (process.argv[3]) writeFileSync(process.argv[3], png(f.gri, f.en, f.boy));
}
