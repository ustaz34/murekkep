// Gerçek kaynaklardan güncel derlem: gercek.bin (bugünkü bütün Kalem kaynakları), son.bin (+ henüz çevrilmemiş uygulamaların benzetimi)
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { sıra, birleştir, kaynağıOku, KÖK, tohumuDerle } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
const K = '/home/user/murekkep/';
const s = sıra();
const var_ = new Set([...s.sistem, ...s.dolap].map((d) => d.yol));
const ek = (y, ad) => ({ yol: K + y, ad });
let sis = [...s.sistem], dol = [...s.dolap];
for (const [y, ad] of [['kaynak/okuma.kalem','okuma'],['kaynak/katip.kalem','kâtip'],['kaynak/mangala.kalem','mangala'],['kaynak/kapak.kalem','kapak'],['kaynak/ornekler.kalem','örnekler'],['veri/saz/saz.kalem','sazende'],['kaynak/matbaa.kalem','matbaa'],['veri/gravur/gravur.kalem','gravür']])
  if (existsSync(K + y) && ![...var_].some((v) => v.endsWith(y.replace(/^.*\//, '')))) sis.push(ek(y, ad));
for (const y of readdirSync(K + 'kaynak/ornekler').sort()) if (![...var_].some((v) => v.endsWith(y))) dol.push(ek('kaynak/ornekler/' + y, y.replace('.kalem', '')));
const m = bayta(birleştir(sis)), o = bayta(birleştir(dol));
const g = Buffer.concat([m, [0], o, [0]].map((b) => Buffer.from(b)));
writeFileSync('gercek.bin', g);
const D = readFileSync('kalemce_motor.txt'); // latin5 mi?
console.log('gerçek', g.length, 'dosya', sis.length, dol.length);
const kalemce = ['kalemce_motor.txt','kalemce_hat.txt'].filter(existsSync).map((y) => Buffer.from(bayta(readFileSync(y, 'utf8'))));
const son = Buffer.concat([Buffer.from(m), ...kalemce, Buffer.from([0]), Buffer.from(o), Buffer.from([0])]);
writeFileSync('son.bin', son); console.log('son', son.length);
const { derleyici: d } = tohumuDerle();
writeFileSync('kod.bin', d.bellek.subarray(0x38000, d.Kod * 4)); writeFileSync('veri.bin', d.bellek.subarray(0x78000, d.Veri));
console.log('kod', d.Kod * 4 - 0x38000, 'veri', d.Veri - 0x78000);
