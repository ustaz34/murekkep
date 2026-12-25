import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { readFileSync } from 'node:fs';
const src = readFileSync('kare2.mjs', 'utf8');
const KARELER = eval('(' + src.match(/KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 4096 / 360);
const [x, y, z, yön, eğim, odak, orta, kanat, yatış] = KARELER[process.argv[2] ?? 'meydan'];
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `yeni/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    Kuş_x = ${kesir(x)}; Kuş_y = ${kesir(y)}; Kuş_z = ${kesir(z)}; Kuş_yönü = ${açı(yön)}; Kuş_eğimi = ${kesir(eğim)}; Kuş_yatışı = ${açı(yatış)}
    Odak = ${odak}; Orta = ${orta}; An = 700
    sahne()
    aygıt(1, EKRAN)
    döngü kare(): geç
` });
const b = new Başsız(d), m = b.makine; { let t = 0, dr; while (!b.adres && t < 200) { dr = m.yürüt(1e6); t++; if (dr === 1) { if (b.adres) break; m.yanıtla(100); } } if (!b.adres) { const say = {}; for (let i = 0; i < 600; i++) { m.yürüt(997); const iş = d.derleyici.işler.find(([, a, c]) => m.pc >= a && m.pc <= c)?.[0]; say[iş] = (say[iş] ?? 0) + 1; } console.log("kuruluşta takıldı", t, dr, say); const g = (a) => m.sözcük[d.derleyici.simgeler.get(a).değer]; console.log({ Boş: g("Boş").toString(16), Düğüm_sonu: g("Düğüm_sonu")?.toString(16), Yapı_sonu: g("Yapı_sonu")?.toString(16), Köşe_sonu: g("Köşe_sonu")?.toString(16), Köşeler: g("Köşeler")?.toString(16) }); process.exit(); } }
m.yanıtla(100);
let n = 0, durum; while ((durum = m.yürüt(1e6)) === 0 && n < 30) n++;
const say = {}; for (let i = 0; i < 400; i++) { m.yürüt(997); const iş = d.derleyici.işler.find(([, a, c]) => m.pc >= a && m.pc <= c)?.[0]; say[iş] = (say[iş] ?? 0) + 1; }
console.log('milyon', n, 'durum', durum, say);
