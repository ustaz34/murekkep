import { readFileSync, writeFileSync } from 'node:fs';
import { Derleyici } from '/home/user/murekkep/js/derleyici.js';
import { sıkıştır } from './js/sikistir.js';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/derlem/';
export function tohum() {
  const m = ['model', 'tohum'].map((y) => `#: ${y}\n` + readFileSync(new URL(`kaynak/${y}.kalem`, import.meta.url), 'utf8')).join('');
  const derle = (veri) => { const d = new Derleyici({ kod: 40, veri, genel: 7 }); const g = d.derle(m); if (d.Hata) throw new Error(JSON.stringify(d.Hata)); return { d, g }; };
  const { d } = derle(0x40000), veri = d.Kod * 4, s = derle(veri);
  return { baytlar: s.d.bellek.slice(0, s.d.Veri), giriş: s.g, son: s.d.Veri, kodSonu: veri, d: s.d };
}
export function görüntü(metin, kod, veri) {
  const t = tohum(), baş = t.son, akış = sıkıştır([{ bayt: Buffer.concat([veri, metin]) }, { bayt: kod, kod: true }]);
  const b = Buffer.alloc(baş + akış.length + 3 & -4);
  b.set(t.baytlar); b.set(akış, baş);
  [27 | t.giriş << 16, 0, 0x400000, b.length, 0x200000 - veri.length, 0x200000 + metin.length, 0x38000 + kod.length, 1, 0, baş].forEach((x, i) => b.writeInt32LE(x, i * 4));
  return { b, t, akış };
}
if (process.argv[1].endsWith('imge.mjs')) {
  const metin = readFileSync(D + (process.argv[2] ?? 'gercek.bin')), kod = readFileSync(D + 'kod2.bin'), veri = readFileSync(D + 'veri2.bin');
  const { b, t, akış } = görüntü(metin, kod, veri);
  writeFileSync('g.img', b);
  console.log('tohum', t.son, 'kod', t.kodSonu - 40, 'veri', t.son - t.kodSonu, 'akış', akış.length, 'toplam', b.length);
  const { Makine, EKRAN, BÜTÇE } = await import('/home/user/murekkep/js/makine.js');
  const m = new Makine({}); if (process.argv.includes('--kirli')) { m.aç(b); for (let i = b.length + 3 >> 2; i < m.sözcük.length; i++) m.sözcük[i] = Math.imul(i, 0x9E3779B9); } else m.aç(b);
  let kare = 0; const t0 = performance.now(); const N = metin.length + kod.length + veri.length;
  for (;;) {
    const durum = m.yürüt(kare > 10 ? 499 : 100000);
    if (durum === EKRAN) { m.yanıtla(kare++); }
    else if (durum !== BÜTÇE) { console.log('durdu', durum, m.pc); break; }
    if (m.pc >= 0xe000) break;
    if (m.sayaç > 3e9) { console.log('çok uzun', m.pc); break; }
  }
  console.log('komut', m.sayaç, 'bayt başına', (m.sayaç / N).toFixed(0), 'kare', kare, (performance.now() - t0 | 0) + ' ms');
  const eş = (a, x, ad) => { for (let i = 0; i < x.length; i++) if (m.bayt[a + i] !== x[i]) { console.log(ad, 'farklı', i, m.bayt[a + i], x[i]); return; } console.log(ad, 'tamam'); };
  eş(0x400000, metin, 'metin'); eş(0x38000, kod, 'kod'); eş(0x78000, veri, 'veri'); eş(0x7f0000, b.subarray(0, 65536), 'öz');
}
