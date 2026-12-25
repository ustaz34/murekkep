// sok.mjs <dizin> <kamera> <iş>: işin komutlarını, her birinin kaç kez yürüdüğünü yazar
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { readFileSync } from 'node:fs';
const [dizin, ad, iş] = process.argv.slice(2);
const src = readFileSync(new URL('./kare2.mjs', import.meta.url), 'utf8');
const KARELER = eval('(' + src.match(/KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 4096 / 360);
const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun] = KARELER[ad];
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `${dizin}/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    Kuş_x = ${kesir(x)}; Kuş_y = ${kesir(y)}; Kuş_z = ${kesir(z)}; Kuş_yönü = ${açı(yön)}; Kuş_eğimi = ${kesir(eğim)}; Kuş_yatışı = ${açı(yatış)}
    Odak = ${odak}; Orta = ${orta}; An = ${an}; Kanat_yatışı = ${açı(kanadın)}; Dışarıdan = ${kanat}; Kanat_burnu = ${kesir(burun)}
    sahne()
    uçanı_çiz()
    aygıt(1, EKRAN)
    döngü kare(): geç
` });
const b = new Başsız(d); while (!b.adres) b.kareYürüt();
const m = b.makine; m.yanıtla(100);
const [, a0, a1] = d.derleyici.işler.find(([n]) => n === iş);
const say = new Map(); let durum, top = 0;
// tek tek yürütmek pahalı: 97 komutluk adımlarla örnekle
while ((durum = m.yürüt(97)) === 2 || true) { if (m.pc >= a0 && m.pc <= a1) say.set(m.pc, (say.get(m.pc) ?? 0) + 1); top++; if (m.adres !== undefined && durum !== m.BÜTÇE && top > 60000) break; if (top > 200000) break; }
const AD = 'AYGIT AL UZUN TOPLA ÇIKAR ÇARP BÖL KALAN KESİR VE VEYA AYRI SOLA SAĞA İNDİR EŞİT KÜÇÜK ENÇOK OKU YAZ OKU4 YAZ4 GENELDEN GENELE GİT SIFIRSA DOLUYSA ÇAĞIR ÇAĞIRT DÖN KOPYALA DOLDUR'.split(' ');
let tt = 0; for (let pc = a0; pc <= a1; pc++) tt += say.get(pc) ?? 0;
for (let pc = a0; pc <= a1; pc++) { const w = m.bayt.subarray(pc * 4, pc * 4 + 4); const n = say.get(pc) ?? 0; console.log(String(pc).padStart(6), (100 * n / tt).toFixed(1).padStart(5), '#'.repeat(Math.round(100 * n / tt * 3)).padEnd(14), AD[w[0] & 31], w[1], w[2], w[0] & 128 ? '#' + (w[3] << 24 >> 24) : w[3]); }
