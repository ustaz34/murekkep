import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `yeni/${a}.kalem`), uygulama: 'hezarfen' });
const g = (b, ad) => { const s = d.derleyici.simgeler.get(ad); return s ? b.makine.sözcük[s.değer] : undefined; };
for (const ms of [16.7, 33.4]) {
  const b = new Başsız(d, { kareMs: ms });
  let n = 0;
  try { for (const s of ['bekle 5', 'dokun 180 300', 'bekle 30', 'dokun 180 300', 'bekle 20', 'bekle 100']) { b.senaryo(s); n = s; } console.log(ms, 'tamam', g(b, 'Hâl')); }
  catch (e) { console.log(ms, 'son iyi adım:', n, 'kare', b.kare, e.message, { pc: b.makine.pc, f: b.makine.f, sayaç: b.makine.sayaç, Hâl: g(b, 'Hâl'), Tuş: g(b, 'Tuş'), Kalktı: g(b, 'Kalktı'), Bitti: g(b, 'Bitti'), Boş: g(b, 'Boş')?.toString(16) }); }
}
