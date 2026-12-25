// İçerdikleriyle birlikte hangi iş ne kadar? node kapsa.mjs <dizin> ad,ad…  (yeni sürüm açılarıyla)
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { readFileSync } from 'node:fs';
const [dizin, adlar] = process.argv.slice(2);
const src = readFileSync(new URL('./kare2.mjs', import.meta.url), 'utf8');
const KARELER = eval('(' + src.match(/KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 4096 / 360);
const seç = adlar ? adlar.split(',') : Object.keys(KARELER);
const sayılar = seç.map((ad) => { const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun, esneme] = KARELER[ad];
  return [kesir(x), kesir(y), kesir(z), açı(yön), kesir(eğim), açı(yatış), odak, orta, an, açı(kanadın), kanat, kesir(burun), esneme]; });
const deneme = `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü p = Deneme_kameraları .. Deneme_kameraları + ${seç.length * 52} adım 52
        Kuş_x = p[0]; Kuş_y = p[1]; Kuş_z = p[2]; Kuş_yönü = p[3]; Kuş_eğimi = p[4]; Kuş_yatışı = p[5]
        Odak = p[6]; Orta = p[7]; An = p[8]
        Kanat_yatışı = p[9]; Dışarıdan = p[10]; Kanat_burnu = p[11]; Esneme = p[12]
        sahne()
        eğer Dışarıdan >= 0: uçanı_çiz()
        aygıt(1, EKRAN)
    döngü kare(): geç
Deneme_kameraları = [${sayılar.flat().join(', ')}]
`;
const d = sistemiDerle({ ek: ['istanbul', 'hezarfen'].map((a) => `${dizin}/${a}.kalem`), ekMetin: deneme, uygulama: 'sına' });
const b = new Başsız(d, { profil: true });
let k = b.kareYürüt(); while (b.adres === 0) k = b.kareYürüt();
const m = b.makine, işler = b.profil.işler;
const bul = (pc) => işler.find(([, a, c]) => pc >= a && pc <= c)?.[0] ?? '?';
const çokluk = new Map();
const Y = m.yığın;
const iç = new Map(), dış = new Map(); let top = 0;
// kareYürüt'ün örnek alanını kendimiz dolduruyoruz: her 499 komutta yığını gez
b.örnekler = { set() { const s = new Set([bul(m.pc)]); dış.set(bul(m.pc), (dış.get(bul(m.pc)) ?? 0) + 1); for (let i = 0; i < m.derinlik; i++) s.add(bul(Y[2 * i])); for (const x of s) iç.set(x, (iç.get(x) ?? 0) + 1); top++; }, get() { return 0; } };
let t = 0; for (const ad of seç) t += b.kareYürüt();
console.log('ortalama', (t / seç.length / 1e6).toFixed(2), 'M');
for (const [ad, n] of [...iç].sort((a, b) => b[1] - a[1]).slice(0, 48)) console.log(`${(n / top * t / seç.length / 1e3).toFixed(0).padStart(6)} bin ${(100 * n / top).toFixed(1).padStart(5)}%  kendisi ${(100 * (dış.get(ad) ?? 0) / top).toFixed(1).padStart(5)}%  ${ad}`);
