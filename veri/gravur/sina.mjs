// Gravürü makinenin içinde çizdirir, gravur.mjs dosyasının çizdiğiyle bayt bayt karşılaştırır.
//
//   node veri/gravur/sina.mjs
import { readFileSync } from 'node:fs';
import { Makine, DURDU } from '../../js/makine.js';
import { Derleyici } from '../../js/derleyici.js';
import { gravür, EN, BOY } from './gravur.mjs';
import { kâğıtBiçimi } from '../../okuyucu/araclar/bas.mjs';

const KAYNAK = new URL('../../kaynak/', import.meta.url), TUVAL = 0x200000, ÇİZİM = 0x3f0000;
const oku = (ad, kök = KAYNAK) => `#: ${ad}\n${readFileSync(new URL(ad, kök), 'utf8')}`;
const çizim = readFileSync(new URL('./gravur.txt', import.meta.url), 'latin1');

function makinede(en, boy, ölçek) {
  const d = new Derleyici();
  const giriş = d.derle(oku('cekirdek.kalem') + oku('sayilar.kalem') + oku('./gravur.kalem', import.meta.url)
    + `#: sınama\ngravür(${ÇİZİM}, ${TUVAL}, ${en}, ${boy}, ${ölçek})\naygıt(0)\n`);
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
  const m = new Makine();
  m.aç(d.bellek);
  m.bayt.set(Buffer.from(çizim, 'latin1'), ÇİZİM);
  m.pc = giriş;
  const t = performance.now();
  while (m.yürüt(1e8) !== DURDU);
  return { resim: m.bayt.slice(TUVAL, TUVAL + en * boy), komut: m.sayaç, ms: performance.now() - t, d, m };
}

const { m, n, ara } = kâğıtBiçimi(), kâğıtEni = 56 * m + 10 + ara;
const BOYLAR = [[EN, BOY, 256], [kâğıtEni, 56 * n + 10 + ara, kâğıtEni * 256 / EN | 0], [360, 474, 131]];   // aslı, kâğıtta, ekranda
let kötü = 0;
for (const [en, boy, ölçek] of BOYLAR) {
  const { resim, komut, ms } = makinede(en, boy, ölçek), beklenen = new Uint8Array(en * boy);
  gravür(beklenen, en, boy, ölçek);
  const farklı = resim.reduce((n, v, i) => n + (v !== beklenen[i]), 0);
  console.log(`${en} × ${boy}: ${farklı ? farklı + ' bayt farklı!' : 'aynı'}; ${(komut / 1e6).toFixed(1)} milyon komut, ${Math.round(ms)} ms`);
  kötü += farklı;
}
process.exit(kötü ? 1 : 0);
