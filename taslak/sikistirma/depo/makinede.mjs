import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
import { sıkıştır, aç } from './js/sikistir.js';
const yol = (a) => fileURLToPath(new URL(`kaynak/${a}.kalem`, import.meta.url));
export function kur() {
  const d = sistemiDerle({ sessiz: true, uygulama: 'sınama', ek: [yol('model'), yol('sikistirma')], ekMetin: `
Girdi = yer(0x80000)
Çıktı = yer(0x40000)
Yazı_boyu = 0; Kod_boyu = 0; Sonuç = 0; İstek = 0
iş ayrı_derle(a, b, c, d, e, f): aygıt(0)
iş sınama()
    döngü kare()
        s = Girdi + Yazı_boyu
        eğer İstek == 1: Sonuç = sıkıştır(Çıktı, Girdi, s, s, s + Kod_boyu); İstek = 0
        eğer İstek == 2: Sonuç = yazıyı_aç(Çıktı, Girdi, s); İstek = 0
` });
  const b = new Başsız(d), M = b.makine, yer = (ad) => d.derleyici.simgeler.get(ad).değer;
  b.kareYürüt(); b.kareYürüt();
  const değer = (ad, x) => { if (x !== undefined) M.sözcük[yer(ad)] = x; return M.sözcük[yer(ad)]; };
  const iste = (n) => { const ilk = M.sayaç; değer('İstek', n); while (değer('İstek')) b.kareYürüt(); return M.sayaç - ilk; };
  return {
    b, değer,
    sıkıştır(yazı, kod) { M.bayt.set(yazı, değer('Girdi')); M.bayt.set(kod, değer('Girdi') + yazı.length); değer('Yazı_boyu', yazı.length); değer('Kod_boyu', kod.length); const komut = iste(1); const a = değer('Çıktı'); return { çıktı: M.bayt.slice(a, a + değer('Sonuç')), komut }; },
    aç(sıkı, boy) { M.bayt.set(sıkı, değer('Çıktı')); değer('Yazı_boyu', boy); M.bayt.fill(0, değer('Girdi'), değer('Girdi') + boy); const komut = iste(2); const a = değer('Girdi'); return { yazı: M.bayt.slice(a, a + boy), komut }; },
  };
}
if (process.argv[1].endsWith('makinede.mjs')) {
  const m = kur(), D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/';
  const yazı = readFileSync(D + 'yazi.bin'), kod = readFileSync(D + 'kod.bin'), son = m.değer('Kayıtlar') + m.b.makine.sözcük[(m.değer('Kayıtlar') >> 2) + 1], dolap = m.b.makine.bayt.slice(0x400000, son);
  const rast = Uint8Array.from({ length: 3000 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 24);
  for (const [ad, y, k] of [['boş', [], []], ['tek', [65], []], ['yazı 20000', yazı.subarray(0, 20000), kod.subarray(0, 2000)], ['rastgele', rast, rast.subarray(0, 100)], ['sıfırlar', new Uint8Array(5000), new Uint8Array(3)], ['255ler', new Uint8Array(5000).fill(255), new Uint8Array(3)]]) {
    const { çıktı, komut } = m.sıkıştır(y, k), js = sıkıştır([{ bayt: y }, { bayt: k, kod: true }]);
    const js2 = sıkıştır([{ bayt: y }]), geri = m.aç(js2, y.length);
    console.log(ad, y.length + k.length, '→', çıktı.length, Buffer.compare(Buffer.from(çıktı), Buffer.from(js)) === 0 ? 'JS ile aynı' : 'FARKLI ' + js.length, komut, 'geri', Buffer.compare(Buffer.from(geri.yazı), Buffer.from(y)) === 0);
  }
  console.log('dolap yerinde', Buffer.compare(Buffer.from(dolap), Buffer.from(m.b.makine.bayt.slice(0x400000, son))) === 0, son - 0x400000);
}
