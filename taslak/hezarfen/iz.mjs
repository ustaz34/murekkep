import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { readFileSync } from 'node:fs';
const src = readFileSync('kare2.mjs', 'utf8');
const KARELER = eval('(' + src.match(/KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 4096 / 360);
const seç = ['kule', 'a', 'b', 'd', 'agir', 'donus', 'kemer', 'meydan', 'sultan'];
const say = seç.map((ad) => { const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun, esneme] = KARELER[ad]; return [kesir(x), kesir(y), kesir(z), açı(yön), kesir(eğim), açı(yatış), odak, orta, an, açı(kanadın), kanat, kesir(burun), esneme]; });
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `yeni/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü p = Kam .. Kam + ${seç.length * 52} adım 52
        Kuş_x = p[0]; Kuş_y = p[1]; Kuş_z = p[2]; Kuş_yönü = p[3]; Kuş_eğimi = p[4]; Kuş_yatışı = p[5]
        Odak = p[6]; Orta = p[7]; An = p[8]
        Kanat_yatışı = p[9]; Dışarıdan = p[10]; Kanat_burnu = p[11]; Esneme = p[12]
        sahne()
        eğer Dışarıdan >= 0: uçanı_çiz()
        aygıt(1, EKRAN)
    döngü kare(): geç
Kam = [${say.flat().join(', ')}]
` });
const b = new Başsız(d); while (!b.adres) b.kareYürüt();
const g = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer], s = (ad) => d.derleyici.simgeler.get(ad).değer;
const al = () => b.makine.sözcük.slice(g('Düğümler') >> 2, g('Boş') >> 2);
console.log('Boş', g('Boş').toString(16), 'Düğümler', g('Düğümler').toString(16), 'son', g('Düğüm_sonu').toString(16), 'Yapı_sonu', g('Yapı_sonu').toString(16), 'yanda', s('YANDA'));
let ön = al(); const Y = s('YANDA') / 4, N = 6, D = (g('Düğüm_sonu') - g('Düğümler')) / 4;
for (const ad of seç) { b.kareYürüt(); const şu = al(); let say = {}, ilk = [];
  for (let i = 0; i < şu.length; i++) if (şu[i] !== ön[i]) { const k = i < D ? (i % Y < 20 ? 'düğüm' + i % Y : 'nesne' + (i % Y - 20) % N) : 'sonra' + (i - D) % 9; say[k] = (say[k] ?? 0) + 1; if (!['düğüm', 'nesne0'].some((x) => k.startsWith(x)) && ilk.length < 6) ilk.push([k, i, ön[i], şu[i]]); }
  console.log(ad, JSON.stringify(say), JSON.stringify(ilk)); ön = şu; }
