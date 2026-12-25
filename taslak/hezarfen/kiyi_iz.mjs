// kıyı çizgilerinin ekrandaki yerlerini yazar: node kiyi_iz.mjs kamera
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { readFileSync } from 'node:fs';
const ad = process.argv[2];
const src = readFileSync('kare2.mjs', 'utf8');
const KARELER = eval('(' + src.match(/KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 4096 / 360);
const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun] = KARELER[ad];
let ist = readFileSync('yeni/istanbul.kalem', 'utf8');
const kanca = "            döngü i = n .. -1 adım -1: ton(64 >> i)";
if (!ist.includes(kanca)) throw 'kanca yok';
ist = ist.replace(kanca, "            İz[0] = (a - Düğümler) / YANDA; İz[1] = p[0]; İz[2] = p[1]; İz[3] = p[2]; İz[4] = p[3]; İz[5] = n; İz[6] = h; İz += 28\n" + kanca).replace(/^sabit KIYI/m, 'İz = 0\nsabit KIYI');
import { writeFileSync, mkdirSync } from 'node:fs'; mkdirSync('gecici', { recursive: true });
writeFileSync('gecici/i.kalem', ist);
const d = sistemiDerle({ sessiz: true, ek: ['gecici/i.kalem', 'yeni/hezarfen.kalem'], uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    İz = yer(28000); İz_başı = İz
    aygıt(1, EKRAN)
    Kuş_x = ${kesir(x)}; Kuş_y = ${kesir(y)}; Kuş_z = ${kesir(z)}; Kuş_yönü = ${açı(yön)}; Kuş_eğimi = ${kesir(eğim)}; Kuş_yatışı = ${açı(yatış)}
    Odak = ${odak}; Orta = ${orta}; An = ${an}
    sahne()
    aygıt(1, EKRAN)
    döngü kare(): geç
İz_başı = 0
` });
const b = new Başsız(d); while (!b.adres) b.kareYürüt(); b.kareYürüt();
const M = b.makine.sözcük, g = (a) => M[d.derleyici.simgeler.get(a).değer];
for (let p = g('İz_başı'); p < g('İz'); p += 28) { const q = p >> 2; const n = M[q]; console.log(`hücre sütun ${n % 34} satır ${(n / 34) | 0}: (${M[q + 1]},${M[q + 2]}) → (${M[q + 3]},${M[q + 4]}) n=${M[q + 5]} h=${M[q + 6]}`); }
