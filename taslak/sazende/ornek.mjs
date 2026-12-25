// node ornek.mjs söyleşi | bütün <makam no> <çalgı> <no> : belge resimleri, kâğıt renginde
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız, renkliPng, ekranBit } from '/home/user/murekkep/araclar/ortak.mjs';
const C = '/tmp/claude-0/s/919849602988/scratchpad/sazende/cek/', [ne, m = 3, ç = 0, no = 208] = process.argv.slice(2);
const d = sistemiDerle({ ek: ['saz', 'sazende'].map((a) => join(KÖK, 'kaynak', a + '.kalem')), uygulama: 'sazende', sessiz: true });
const b = new Başsız(d, { günMs: (+no - 1) * 1000 }), G = (a) => b.makine.sözcük[d.derleyici.simgeler.get(a).değer];
const çek = (ad) => writeFileSync(C + ad, renkliPng(ekranBit(b.makine.bayt, b.adres), 360, 512, 2));
b.makine.sözcük[2]; while (!G('Sazende_makamı')) b.kareYürüt();
const y = (k) => 416 - 24 * (k + 4);
if (ne === 'söyleşi') {
  b.senaryo('bekle 215');
  b.senaryo(`bas 215 ${y(4)}; bekle 12; kaldır; bekle 8; bas 210 ${y(5)}; bekle 14; kaldır; bekle 6; bas 210 ${y(4)}; bekle 10; kaldır; bekle 8; bas 220 ${y(3)}; bekle 26; kaldır`);
  b.senaryo('bekle 150'); for (let i = 0; i < 4; i++) { b.senaryo('bekle 12'); çek(`soy${i}.png`); }
} else {
  const W = b.makine.sözcük, yaz = (a, x) => { W[d.derleyici.simgeler.get(a).değer] = x; };
  yaz('Sazende_makamı', (+m + 1) % 10); yaz('Taksim_no', +no - 1); yaz('Sazende_çalgısı', +ç);
  b.senaryo('tuş sol; bekle 5'); let n = 0; while (G('Taksim') && n < 9000) { b.kareYürüt(); n++; }
  b.senaryo('bekle 280'); çek(`btn-${m}-${ç}-${no}.png`); console.log(G('Taksim_no'), n);
}
