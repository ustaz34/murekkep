// Özel kopyadan (bütün uygulamalarla) derlem: yazi.bin = derleyicinin verisi + arşiv, kod.bin = derleyicinin kodu
import { writeFileSync } from 'node:fs';
const [, , ağaç, ek = ''] = process.argv;
const { sistemiDerle, tohumuDerle, arşiv, TOHUM_YERİ } = await import(`${ağaç}/araclar/ortak.mjs`);
const { derleyici: d } = tohumuDerle(), a = arşiv(sistemiDerle({ sessiz: true }).metin);
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/';
const y = Buffer.concat([Buffer.from(d.bellek.subarray(TOHUM_YERİ.veri, d.Veri)), a]);
writeFileSync(`${D}yazi${ek}.bin`, y); writeFileSync(`${D}kod${ek}.bin`, Buffer.from(d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4)));
console.log(`yazi${ek}.bin`, y.length, `kod${ek}.bin`, d.Kod * 4 - TOHUM_YERİ.kod);
