// Bütün gerçek kaynaklar (sira.txt'ye henüz girmemiş uygulamalarla): tam.bin
import { writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sıra, birleştir, KÖK, tohumuDerle } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
const K = '/home/user/murekkep/', B = dirname(fileURLToPath(import.meta.url)) + '/';
const s = sıra(), var_ = [...s.sistem, ...s.dolap].map((d) => d.yol.replace(/^.*\//, ''));
const sis = [...s.sistem], dol = [...s.dolap];
for (const [y, ad] of [['kaynak/okuma.kalem','okuma'],['kaynak/katip.kalem','kâtip'],['kaynak/mangala.kalem','mangala'],['kaynak/meddah.kalem','meddah'],['kaynak/kapak.kalem','kapak'],['kaynak/ornekler.kalem','örnekler'],['veri/saz/saz.kalem','saz'],['veri/saz/sazende.kalem','sazende'],['kaynak/matbaa.kalem','matbaa'],['veri/gravur/gravur.kalem','gravür_çizer'],['veri/istanbul/istanbul.kalem','istanbul'],['veri/istanbul/hezarfen.kalem','hezarfen'],['kaynak/model.kalem','model'],['kaynak/sikistirma.kalem','sıkıştırma']])
  if (existsSync(K + y) && !var_.includes(y.replace(/^.*\//, ''))) sis.push({ yol: K + y, ad });
for (const [y, ad] of [['kaynak/tohum.kalem', 'tohum']]) if (existsSync(K + y) && !var_.includes('tohum.kalem')) dol.unshift({ yol: K + y, ad });
const m = bayta(birleştir(sis)), o = bayta(birleştir(dol));
const g = Buffer.concat([m, [0], o, [0]].map((b) => Buffer.from(b)));
writeFileSync(B + 'tam.bin', g); console.log('tam', g.length, 'dosya', sis.length, dol.length);
const { derleyici: d } = tohumuDerle();
writeFileSync(B + 'kod2.bin', d.bellek.subarray(0x38000, d.Kod * 4)); writeFileSync(B + 'veri2.bin', d.bellek.subarray(0x78000, d.Veri));
console.log('kod', d.Kod * 4 - 0x38000, 'veri', d.Veri - 0x78000);
