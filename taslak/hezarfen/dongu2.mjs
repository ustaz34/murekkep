import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `${process.argv[2] ?? 'yeni'}/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü kare(): geç
` });
const b = new Başsız(d), m = b.makine; let t = 0;
while (t < 200) { const s = m.yürüt(1e6); t++; if (s === 1) { if (b.adres) break; m.yanıtla(100); } }
const g = (a) => m.sözcük[d.derleyici.simgeler.get(a)?.değer];
console.log('t', t, 'adres', b.adres, d.derleyici.işler.find(([, a, c]) => m.pc >= a && m.pc <= c)?.[0], Object.keys(m).join(' '));
const r = m.yazmaç ?? m.r; const f = m.f;
console.log('f', f, [...r.subarray(0, f + 10)].map((v, i) => `${i}:${v}`).join(' '));
console.log({ Düğümler: g('Düğümler'), Düğüm_sonu: g('Düğüm_sonu'), YANDA: g('YANDA'), Tohum: g('Tohum') });
const D = g('Düğümler') >> 2, Y = d.derleyici.simgeler.get('YANDA').değer / 4;
console.log('x’ler', [...Array(34)].map((_, i) => m.sözcük[D + i * Y + 6] / 65536 | 0).join(' ')); console.log('y’ler', [...Array(29)].map((_, i) => m.sözcük[D + i * 34 * Y + 7] / 65536 | 0).join(' '));
