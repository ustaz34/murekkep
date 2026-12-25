// node sessiz.mjs motor.kalem tohum_sayısı : bin taksimi sessizce kurar; sınırlar, süreler, kararlar
import { readFileSync } from 'node:fs';
import { Makine, BÜTÇE, DURDU } from '/home/user/murekkep/js/makine.js';
import { Derleyici } from '/home/user/murekkep/js/derleyici.js';
const K = '/home/user/murekkep/kaynak/', oku = (y) => readFileSync(y, 'utf8');
const [yol, adet = '100', yazdır] = process.argv.slice(2);
const kaynak = ['cekirdek', 'sayilar', 'ses'].map((a) => `#: ${a}\n${oku(K + a + '.kalem')}\n`).join('') + `#: saz\n${oku(yol).replace('tekne_kur(Gövdeler[çalgı])', '')}\n`;
const deneme = `#: deneme
Soru = yer(64)
aygıt(1, Soru)
döngü
    saz_kur(Soru[0], Soru[1], Soru[2])
    döngü Taksim
        cümle_kur()
        aygıt(1, 0)
    aygıt(1, 1)
`;
const d = new Derleyici(), giriş = d.derle(kaynak + deneme);
if (d.Hata) throw new Error(JSON.stringify(d.Hata));
const bul = (ad) => d.simgeler.get(ad).değer;
let son = 0; const m = new Makine({ ekran: (x) => { son = x; } });
m.bayt.set(d.bellek.subarray(0, m.bayt.length)); m.pc = giriş;
const bekle = () => { let s; do s = m.yürüt(1e7); while (s === BÜTÇE); if (s === DURDU) throw new Error('durdu'); };
bekle(); const soru = son >> 2, W = m.sözcük;
const G = (ad) => W[bul(ad)];
const ist = [];
for (let mk = 0; mk < 10; mk++) {
  const o = { süre: [], ezgi: 0, olay: 0, taşan: 0, nota: 0, enaz: 99, ençok: -99, karar: 0, taksim: 0, bölüm: {} , uzunNota: 0};
  for (let t = 0; t < +adet; t++) {
    W[soru] = mk; W[soru + 1] = t; W[soru + 2] = t & 1;
    let süre = 0, sonİnce = 0, dizi = '';
    m.yanıtla(0); bekle();
    while (son !== 1) {
      const e0 = bul('Ezgi'), ez = W[e0] >> 2, ezu = G('Ezgi_ucu') >> 2, ol = G('Olaylar') >> 2, olu = G('Olay_ucu') >> 2;
      o.ezgi = Math.max(o.ezgi, (ezu - ez) * 4); o.olay = Math.max(o.olay, (olu - ol) * 4);
      if (olu > ol) dizi += G('Bölüm') + ' ';
      for (let n = ez; n < ezu; n += 4) { o.nota++; const x = W[n]; o.enaz = Math.min(o.enaz, x); o.ençok = Math.max(o.ençok, x); if (x < -4 || x > 11) o.taşan++; if (W[n+1] <= 0 || W[n+1] > 400) o.uzunNota++; }
      for (let e = ol; e < olu; e += 4) { süre += W[e + 3]; if (W[e] === bul('ezgi_çek') || W[e+2] > 59) { if (W[e] !== W[ol] || 1) sonİnce = W[e]; } }
      let k = null; for (let e = ol; e < olu; e += 4) if (W[e] === m_çek()) k = W[e + 1]; if (k !== null) o.sonk = k;
      m.yanıtla(0); bekle();
    }
    if (yazdır) console.log(mk, t, dizi, (süre * 36 / 22050 * 512/256/2).toFixed(1));
    o.süre.push(süre * 36 / 22050); o.taksim++;
    const durak = W[(G('Çıkan') >> 2)]; if (o.sonk === durak) o.karar++; o.sonk = null;
  }
  o.süre.sort((a, b) => a - b);
  console.log(mk, 'taksim', o.taksim, 'durakta biten', o.karar, 'süre', o.süre[0].toFixed(0), o.süre[o.süre.length >> 1].toFixed(0), o.süre.at(-1).toFixed(0), 'ezgi', o.ezgi, 'olay', o.olay, 'derece', o.enaz, o.ençok, 'taşan', o.taşan, '/', o.nota, 'tuhaf uzunluk', o.uzunNota);
}
function m_çek() { return bul('ezgi_çek'); }
