// mühür tabakasını resme döker: node muhur.mjs çıktı.png ilk_satır satır_sayısı [zemin 0|1] [ölçek]
import { writeFileSync } from 'node:fs';
import { sistemiDerle, Başsız, renkliPng } from '/home/user/murekkep/araclar/ortak.mjs';
const [out, y0, h, g = 0, k = 2] = process.argv.slice(2).map((a, i) => i ? +a : a);
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `yeni/${a}.kalem`), uygulama: 'sına', ekMetin: `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü kare(): geç
` });
const b = new Başsız(d); while (!b.adres) b.kareYürüt();
const M = b.makine.sözcük, a = M[d.derleyici.simgeler.get('Mühürler').değer] + g * 200000;
const bit = new Uint8Array(352 * h);
for (let y = 0; y < h; y++) for (let x = 0; x < 352; x++) bit[y * 352 + x] = b.makine.bayt[a + (y0 + y) * 48 + (x >> 3)] >> (x & 7) & 1;
writeFileSync(out, renkliPng(bit, 352, h, k));
