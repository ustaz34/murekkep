import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
import { readFileSync } from 'node:fs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/', K = '/home/user/murekkep/kaynak/';
const b = new Başsız(sistemiDerle({ uygulama: 'sına', ek: [K + 'katip.kalem', K + 'okuma.kalem'], ekMetin: `
iş sına()
    m = 0x600000
    dosya_ekle("tarif", m, uzunluk(m), KÂĞITTAN)
    oku("tarif")
` }), { sesliGünlük: true });
b.makine.bayt.set(bayta(readFileSync(K + 'tarif.txt', 'utf8')), 0x600000);
for (let i = 0; i < 4; i++) b.kareYürüt();
for (let s = 0; s < 9; s++) { b.çek(S + `t${s}.png`, 1); b.tuş('sağ'); for (let i = 0; i < 4; i++) b.kareYürüt(); }
