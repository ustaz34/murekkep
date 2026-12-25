// Bir saz.kalem sürümünü makinede çalıştırır, sesini döndürür.
import { readFileSync } from 'node:fs';
import { Makine, BÜTÇE, DURDU } from '/home/user/murekkep/js/makine.js';
import { Derleyici } from '/home/user/murekkep/js/derleyici.js';
const K = '/home/user/murekkep/kaynak/';
const oku = (y) => readFileSync(y, 'utf8');
export function motor(yol, { ek = '', N = 720, çekirdek = ['cekirdek', 'sayilar', 'ses'] } = {}) {
  const kaynak = çekirdek.map((a) => `#: ${a}\n${oku(K + a + '.kalem')}\n`).join('') + `#: saz\n${oku(yol)}\n`;
  const deneme = `#: deneme
Soru = yer(64)
Deneme_tamponu = yer(${N * 4})
${oku(yol).includes('iş saz_aç') ? 'saz_aç()' : ''}
${ek}
aygıt(1, Soru)
döngü
    saz_kur(Soru[0], Soru[1], Soru[2])
    döngü değil Soru[3]
        aygıt(1, Deneme_tamponu)
        saz_doldur(Deneme_tamponu, ${N})
        aygıt(10, Taksim)
    Soru[3] = 0
`;
  const d = new Derleyici(), giriş = d.derle(kaynak + deneme);
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
  const o = { sürüyor: 1, adres: 0 };
  const m = new Makine({ günlük: (x) => { o.sürüyor = x; }, ekran: (a) => { o.adres = a; } });
  m.bayt.set(d.bellek.subarray(0, m.bayt.length));
  m.pc = giriş;
  const bekle = () => { let s; do s = m.yürüt(1e7); while (s === BÜTÇE); if (s === DURDU) throw new Error('makine durdu'); };
  bekle();
  const soru = o.adres >> 2;
  let ilk = true;
  // Genel değişkenin adresi (sözcük)
  o.m = m; o.d = d;
  o.genel = (ad) => { const s = d.adlı ? null : null; return s; };
  o.çal = function* (makam, tohum, çalgı) {
    m.sözcük[soru] = makam; m.sözcük[soru + 1] = tohum; m.sözcük[soru + 2] = çalgı;
    if (!ilk) m.sözcük[soru + 3] = 1; ilk = false;
    const baş = m.sayaç;
    m.yanıtla(0); bekle();
    o.kurulum = m.sayaç - baş;
    o.sürüyor = 1;
    while (true) {
      const b = m.sayaç;
      m.yanıtla(0); bekle();
      o.komut = m.sayaç - b;
      yield m.sözcük.subarray(o.adres >> 2, (o.adres >> 2) + N);
      if (!o.sürüyor) return;
    }
  };
  o.ses = (makam, tohum, çalgı, saniye = 1e9) => {
    const p = []; let n = 0, k = 0;
    for (const x of o.çal(makam, tohum, çalgı)) { p.push(x.slice()); n += x.length; k += o.komut; if (n >= saniye * 22050) break; }
    const s = new Int32Array(n); let i = 0; for (const x of p) { s.set(x, i); i += x.length; }
    o.örnekBaşına = k / n;
    return s;
  };
  return o;
}
export function karşılaştır(a, b) {
  const n = Math.min(a.length, b.length); let fark = 0, en = 0, ilk = -1, güç = 0, g2 = 0;
  for (let i = 0; i < n; i++) { const d = a[i] - b[i]; if (d) { fark++; if (ilk < 0) ilk = i; } en = Math.max(en, Math.abs(d)); güç += d * d; g2 += a[i] * a[i]; }
  return { boylar: [a.length, b.length], fark, ilk, en, dB: +(10 * Math.log10((güç + 1e-9) / (g2 + 1e-9))).toFixed(1) };
}
