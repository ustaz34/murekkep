// node ac.mjs <ağaç> [--kirli] [--çek ön kareler…]: ağaçtaki görüntüyü WASM makinesinde açar, belleği denetler, ölçer
import { readFileSync, writeFileSync } from 'node:fs';
const [, , ağaç, ...ek] = process.argv, A = (y) => import(`${ağaç}/${y}`);
const { WasmMakine } = await A('okuyucu/makine-wasm.js'), { EKRAN, BÜTÇE, DURDU } = await A('js/makine.js');
const { sistemiDerle, tohumuDerle, arşiv, TOHUM_YERİ, DOLAP, ÖZ, ekranGri, png } = await A('araclar/ortak.mjs');
const g = readFileSync(`${ağaç}/yapim/murekkep.img`), { metin } = sistemiDerle({ sessiz: true }), { derleyici: d } = tohumuDerle();
let adres = 0; const m = await WasmMakine.kur(readFileSync(`${ağaç}/okuyucu/makine.wasm`), { ekran: (a) => { adres = a; } });
m.aç(g);
if (ek.includes('--kirli')) for (let i = g.length + 3 >> 2; i < m.sözcük.length; i++) m.sözcük[i] = Math.imul(i, 0x9E3779B9);
const çek = ek.includes('--çek') ? ek.slice(ek.indexOf('--çek') + 1) : [], ön = çek.shift(), iste = new Set(çek.map(Number));
let kare = 0; const t0 = performance.now(), genel0 = m.sözcük[0xe00];
while (m.sözcük[0xe00] === genel0) {
  const s = m.yürüt(20000);
  if (s === EKRAN) { if (iste.has(kare)) { const { gri, en, boy } = ekranGri(m.bayt, adres, 2); writeFileSync(`${ön}${String(kare).padStart(3, '0')}.png`, png(gri, en, boy)); } m.yanıtla(kare++ * 16); }
  else if (s !== BÜTÇE) { console.log('DURDU', s); process.exit(1); }
}
const a = arşiv(metin), kod = d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), veri = d.bellek.subarray(TOHUM_YERİ.veri, d.Veri), N = a.length + kod.length + veri.length;
const eş = (yer, x, ad) => { for (let i = 0; i < x.length; i++) if (m.bayt[yer + i] !== x[i]) return `${ad} FARKLI (${i}: ${m.bayt[yer + i]}, ${x[i]})`; return `${ad} tamam`; };
console.log(`görüntü ${g.length}, tohum ${g.readInt32LE(40)}; açma ${(m.sayaç / 1e6).toFixed(0)} milyon komut, bayt başına ${(m.sayaç / N).toFixed(0)}; ${kare} kare; ${((performance.now() - t0) / 1000).toFixed(1)} sn`);
console.log([eş(DOLAP, a, 'arşiv'), eş(TOHUM_YERİ.kod, kod, 'kod'), eş(TOHUM_YERİ.veri, veri, 'veri'), eş(ÖZ, g, 'öz'), `2. sözcük ${m.sözcük[2].toString(16)}`].join(', '));
const son = m.sayaç; let sayfa = 0;
while (sayfa < 3 && m.sayaç - son < 3e9) { const s = m.yürüt(1e6); if (s === EKRAN) { m.yanıtla(kare++ * 16); sayfa++; } else if (s !== BÜTÇE) { console.log('DURDU', s); break; } }
console.log(`sistem ${sayfa} kare gösterdi, ${((m.sayaç - son) / 1e6).toFixed(0)} milyon komut sonra; ekran ${adres.toString(16)}`);
