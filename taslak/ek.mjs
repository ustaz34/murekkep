import { sistemiDerle, Başsız, ekranGri } from '/home/user/murekkep/araclar/ortak.mjs';
import { bayta } from '/home/user/murekkep/js/harfler.js';
import { yapraklariBul, Toplayici } from '/home/user/murekkep/js/yaprak-oku.js';
import { readFileSync } from 'node:fs';
import { kâğıtPng } from './kagitpng.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/', K = '/home/user/murekkep/kaynak/';
const b = new Başsız(sistemiDerle({ uygulama: 'sına', ek: [K + 'katip.kalem', K + 'okuma.kalem', '/home/user/murekkep/veri/gravur/gravur.kalem', K + 'matbaa.kalem'], ekMetin: `
iş sına()
    Dizgi = yer(8192)
    Bölüm_adı = yer(64)
    Taban = Boş
    dosya_yaz("selam", "Merhaba, ben bir dosyayım. Ekrandan ekrana atlarım.", 51)
    dosya_yaz("uzun hikâye", dosya("çekirdek")[D_METİN], 2000)
    matbaa()
` }), { sesliGünlük: true });
for (let i = 0; i < 4; i++) b.kareYürüt();
b.çek(S + 'a.png', 1);
b.dokun(3, 305, 279); b.kareYürüt(); b.kareYürüt(); b.dokun(5, 305, 279); for (let i = 0; i < 5; i++) b.kareYürüt();
b.çek(S + 'b.png', 1);
{ const { gri, en, boy } = ekranGri(b.makine.bayt, b.adres, 2); const t = performance.now(); const y = yapraklariBul(gri, en, boy, { boylar: [[6, 8]] }); console.log(JSON.stringify(y, (k, v) => v?.buffer || Array.isArray(v) && v.length > 20 ? '…' : v).slice(0, 600), performance.now() - t | 0, 'ms'); }
import { metne } from '/home/user/murekkep/js/harfler.js';
for (const [ad, ölçek, süs] of [['2×', 2], ['3×', 3], ['1×', 1]]) {
  const { gri, en, boy } = ekranGri(b.makine.bayt, b.adres, ölçek), t = new Toplayici();
  t.ekle(yapraklariBul(gri, en, boy, { boylar: [[6, 8]] }));
  const r = t.bitti();
  if (!r) { console.log(ad, 'okunamadı', JSON.stringify(t.ilerleme()).slice(0, 200)); continue; }
  const v = r.veri ?? r; console.log(ad, Object.keys(r), v.length, metne(v.slice(0, 24)).replace(/\0/g, ''), new DataView(v.buffer, v.byteOffset).getInt32(24, true), metne(v.slice(28, 90)));
}
