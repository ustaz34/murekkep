// Bulunan gözler ve elenen adaylar: node dis-goz.mjs dizin ad  -> g_ad.json
import { readFileSync, writeFileSync } from 'node:fs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const [diz, ...adlar] = process.argv.slice(2);
for (const ad of adlar) { const { en, boy } = JSON.parse(readFileSync(`${diz}/${ad}.json`)); const gri = new Uint8Array(readFileSync(`${diz}/${ad}.y.bin`)); const katlar = _ic.piramitKur(gri, en, boy); const kat0 = en * boy > 20e6 ? 2 : 1;
  const aday = _ic.gozAdaylari(katlar, kat0); const gozler = _ic.gozleriBul(katlar, kat0);
  const elenen = aday.map((a) => { const g = _ic.gozUydur(katlar, a); return { x: a.x, y: a.y, u: a.u, puan: a.puan, kenar: g ? g.kenar : 0 }; });
  writeFileSync(`g_${ad}.json`, JSON.stringify({ gozler: gozler.map((g) => ({ x: g.x, y: g.y, u: g.u, kenar: g.kenar, a: g.a, b: g.b, d: g.d })), elenen })); console.log(ad, 'aday', aday.length, 'goz', gozler.length, gozler.map((g) => `${g.x.toFixed(0)},${g.y.toFixed(0)} u${g.u.toFixed(1)} k${g.kenar}`).join(' | ')); }
