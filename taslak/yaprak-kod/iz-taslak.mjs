// Taslakların akıbeti: node iz-taslak.mjs dizin ad
import { readFileSync } from 'node:fs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const [diz, ad, boyut] = process.argv.slice(2); const { en, boy } = JSON.parse(readFileSync(`${diz}/${ad}.json`)); const gri = new Uint8Array(readFileSync(`${diz}/${ad}.y.bin`)); const katlar = _ic.piramitKur(gri, en, boy);
const gozler = _ic.gozleriBul(katlar, en * boy > 20e6 ? 2 : 1); const T = _ic.taslaklariBul(gozler, {}); console.log('taslak', T.length); gozler.forEach((g, i) => console.log(i, g.x.toFixed(0), g.y.toFixed(0), 'u', g.u.toFixed(2)));
const bellek = new Map(); for (const t of T.slice(0, +boyut || 40)) { const b = _ic.koseleriSina(katlar, gozler, t, bellek); const K = _ic.kafesKur(katlar, t, b); console.log(t.koseler.join(','), `${t.m}x${t.n}`, t.puan.toFixed(1), 'pul', b.map((k) => k ? k.puan.toFixed(2) : '-').join(' '), K ? `KAFES ${K.bulunan}/${K.toplam}` : 'yok'); }
