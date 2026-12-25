import { sistemiDerle, tohumuDerle, TOHUM_YERİ, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const b = new Başsız(sistemiDerle({ uygulama: 'sına', ek: ['/home/user/murekkep/kaynak/matbaa.kalem'], ekMetin: `
iş sına()
    t = yer(0x10000)
    ilk = Boş
    ayrı_derle(["çekirdek", "derleyici", "açılış"], 3, 0x38000, 0x78000, 0xe00, t)
    (0x7e0000)[0] = t; (0x7e0000)[1] = Boş - ilk
    yaz "hâlâ çalışıyor"
    döngü kare(): geç
` }), { sesliGünlük: true });
const n = b.kareYürüt(); b.kareYürüt();
const w = b.makine.sözcük, t = w[0x7e0000 >> 2], { derleyici: d } = tohumuDerle();
const kod = d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), veri = d.bellek.subarray(TOHUM_YERİ.veri, d.Veri);
console.log(w[t >> 2], kod.length, w[(t >> 2) + 1], veri.length, 'yer farkı', w[(0x7e0000 >> 2) + 1], (n / 1e6).toFixed(1) + ' M');
console.log(Buffer.compare(Buffer.from(kod), Buffer.from(b.makine.bayt.slice(t + 8, t + 8 + kod.length))), Buffer.compare(Buffer.from(veri), Buffer.from(b.makine.bayt.slice(t + 8 + kod.length, t + 8 + kod.length + veri.length))));
b.çek('/tmp/claude-0/s/919849602988/scratchpad/a.png', 1);
