// matbaa uygulamasını uçtan uca koşturur, çıkan kâğıtları PNG yapar
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
import { readFileSync } from 'node:fs';
import { kâğıtPng } from './kagitpng.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/', K = '/home/user/murekkep/kaynak/';
const b = new Başsız(sistemiDerle({ uygulama: 'sına', ek: [K + 'katip.kalem', K + 'okuma.kalem', '/home/user/murekkep/veri/gravur/gravur.kalem', K + 'matbaa.kalem'], ekMetin: `
iş sına()
    dosya_ekle("tarif", 0x600000, uzunluk(0x600000), KÂĞITTAN)
    Dizgi = yer(8192)
    Bölüm_adı = yer(64)
    bilgisayarı_bas()
` }), { sesliGünlük: true });
b.makine.bayt.set(bayta(readFileSync(K + 'tarif.txt', 'utf8')), 0x600000);
let n = 0; while (b.kâğıtlar.length < 2 && n++ < 3000) b.kareYürüt();
b.kareYürüt(); b.kareYürüt(); b.çek(S + 'a.png', 1);
console.log('kare', n, 'komut', (b.makine.sayaç / 1e6).toFixed(0) + 'M', b.kâğıtlar.map((k) => k.damlalar.length));
kâğıtPng(S + 'on.png', b.kâğıtlar[0], 100); kâğıtPng(S + 'arka.png', b.kâğıtlar[1], +(process.argv[2] ?? 130));
import { pdf } from '/home/user/murekkep/js/pdf.js';
import { writeFileSync } from 'node:fs';
{ const t = performance.now(); const p = await pdf(b.kâğıtlar.map((k) => ({ ...k, damlalar: k.damlalar.flat() }))); writeFileSync(S + 'kagit.pdf', p); console.log('pdf', p.length, performance.now() - t | 0, 'ms'); }
