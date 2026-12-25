import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { hatYukle, hatCiz } from '/home/user/murekkep/veri/hat/hat.mjs';
import { readFileSync } from 'node:fs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
const S = '/tmp/claude-0/s/919849602988/scratchpad/';
const metin = readFileSync('/home/user/murekkep/veri/hat/hat.txt', 'utf8');
const d = sistemiDerle({ ek: [S + 'hatdene.kalem'].map(String), uygulama: 'hatdene' });

const b = new Başsız(d, { sesliGünlük: true });
b.makine.bayt.set(bayta(metin), 0x7e0000);
hatYukle(metin);
const tuval = () => ({ en: 360, boy: 512, satir: 48, veri: new Uint8Array(24576) });
const karşılaştır = (ad, t) => { let f = 0; for (let i = 0; i < 24576; i++) { let x = t.veri[i] ^ b.makine.bayt[0xC0000 + i]; while (x) { f++; x &= x - 1; } } console.log(ad, 'farklı nokta', f, 'komut', b.komutlar.at(-1)); };
b.kareYürüt();
let t = tuval(); hatCiz(t, 'Mürekkep', 20, 80, 40); hatCiz(t, 'İçindekiler', 20, 140, 20); hatCiz(t, 'Yağız şoför çabucak güvendi', 10, 190, 14); hatCiz(t, 'Hezarfen', 24, 270, 32);
karşılaştır('bütün', t); b.çek(S + 'hat1.png', 2);
b.kareYürüt(); t = tuval(); hatCiz(t, 'Mürekkep', 20, 80, 40, 0, 0, 500); karşılaştır('500e kadar', t); b.çek(S + 'hat2.png', 1);
b.kareYürüt(); hatCiz(t, 'Mürekkep', 20, 80, 40, 0, 0, 900, 500); karşılaştır('900e kadar', t); b.çek(S + 'hat3.png', 1);
