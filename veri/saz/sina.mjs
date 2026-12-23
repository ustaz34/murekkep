// Saz motorunu ölçer ve sınar; hiçbir şey kurmak gerekmez.
//
//   node veri/saz/sina.mjs            hepsi (yarım dakika kadar)
//   node veri/saz/sina.mjs --kısa     makinedeki karşılaştırma taksim başına 10 saniye
//
// 1  saz.kalem makinede derlenip çalıştırılır; verdiği ses saz.mjs'ninkiyle örnek örnek aynı mı?
//    Örnek başına kaç makine komutu gidiyor?
// 2  Teller akortlu mu? (pes yegâhtan tiz hüseynîye her koma)
// 3  Taksimler: süre, tepe, güç, doğru akım, vuruş sıklığı, karar; perdelerde geçen süre

import { readFileSync } from 'node:fs';
import { Makine, BÜTÇE, DURDU } from '../../js/makine.js';
import { Derleyici } from '../../js/derleyici.js';
import { sazKur, sazDoldur, telÇek, makamAdları, sınama } from './saz.mjs';

const ÖRNEKLEME = 22050, kısa = process.argv.includes('--kısa');
const adlar = makamAdları();
let kötü = 0;
const bak = (iyi, ileti) => { if (!iyi) { kötü++; console.log('  HATA: ' + ileti); } };
const yüzdelik = (dizi, p) => [...dizi].sort((a, b) => a - b)[Math.min(dizi.length - 1, Math.floor(p * dizi.length))];

// ---------------------------------------------------------------- 1  makinede

function makinede(makam, tohum, çalgı, saniye) {
  const N = 720, kök = new URL('../../', import.meta.url);
  const dosya = (y) => `#: ${y}\n${readFileSync(new URL(y, kök), 'utf8')}\n`;
  const metin = dosya('kaynak/cekirdek.kalem') + dosya('kaynak/sayilar.kalem') + dosya('veri/saz/saz.kalem') + `#: sınama
Tampon = yer(4096)
saz_aç()
saz_kur(${makam}, ${tohum}, ${çalgı})
döngü
    aygıt(1, Tampon)
    aygıt(10, saz_doldur(Tampon, ${N}))
`;
  const d = new Derleyici(), giriş = d.derle(metin);
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
  let sürüyor = 1, tampon = 0, fark = 0, n = 0;
  const m = new Makine({ günlük: (x) => { sürüyor = x; }, ekran: (a) => { tampon = a; } });
  m.bayt.set(d.bellek.subarray(0, m.bayt.length));
  m.pc = giriş;
  const bekle = () => { let s; while ((s = m.yürüt(1e7)) === BÜTÇE); if (s === DURDU) throw new Error('makine durdu'); };
  bekle();
  const kurulum = m.sayaç, komut = [], h = new Int32Array(N);
  sazKur(makam, tohum, çalgı);
  while (sürüyor && n < saniye * ÖRNEKLEME) {
    const baş = m.sayaç;
    m.yanıtla(0);
    bekle();
    komut.push((m.sayaç - baş) / N);
    sazDoldur(h, N);
    const k = m.sözcük.subarray(tampon >> 2, (tampon >> 2) + N);
    for (let i = 0; i < N; i++) if (k[i] !== h[i]) fark++;
    n += N;
  }
  return { fark, n, kurulum, komut };
}

console.log('makinede (saz.kalem) ile burada (saz.mjs) çalınan sesler aynı mı?');
const komutlar = [];
for (let i = 0; i < adlar.length; i++) {
  const ç = i & 1, r = makinede(i, i + 1, ç, kısa ? 10 : 999);
  komutlar.push(...r.komut);
  console.log(`  ${adlar[i].padEnd(9)} ${ç ? 'ud    ' : 'tanbur'}  ${(r.n / ÖRNEKLEME).toFixed(1).padStart(5)} saniye, ${r.fark} farklı örnek`);
  bak(!r.fark, `${adlar[i]}: iki motor ayrıldı`);
}
const ort = komutlar.reduce((a, b) => a + b) / komutlar.length;
console.log(`  örnek başına komut: ortalama ${ort.toFixed(0)}, yirmide on dokuzu ${yüzdelik(komutlar, 0.95).toFixed(0)} altında, `
  + `en çok ${yüzdelik(komutlar, 1).toFixed(0)}; saniyede ${(ort * ÖRNEKLEME / 1e6).toFixed(1)} milyon`);
bak(ort < 150, 'bütçe aşıldı');

// ---------------------------------------------------------------- 2  akort

// Frekansı, iki pencere arasındaki evre farkından ölçer (temel ve ilk harmonikler, güce göre).
function sapma(x, f0) {
  const W = 8192, D = 4096;
  let top = 0, ağırlık = 0;
  for (let k = 1; k <= 6; k++) {
    const f = f0 * k, evre = [0, 0];
    let güç = 0;
    for (const p of [0, 1]) {
      let re = 0, im = 0;
      for (let i = 0; i < W; i++) {
        const a = 2 * Math.PI * f * (i + p * D) / ÖRNEKLEME, w = (0.5 - 0.5 * Math.cos(2 * Math.PI * i / W)) * x[3000 + i + p * D];
        re += w * Math.cos(a); im -= w * Math.sin(a);
      }
      evre[p] = Math.atan2(im, re); güç = re * re + im * im;
    }
    let d = evre[1] - evre[0];
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    top += 1200 * Math.log2(1 + d * ÖRNEKLEME / (2 * Math.PI * D * f)) * güç;
    ağırlık += güç;
  }
  return top / ağırlık;
}

console.log('teller akortlu mu?');
for (const ç of [0, 1]) {
  let enBüyük = 0;
  for (let k = -31; k <= 93; k++) {
    sazKur(0, 1, ç); sınama.yalın();
    telÇek(5, sınama.RAST + k << 8, 180, 0, 0);
    const x = new Int32Array(16384);
    sazDoldur(x, x.length);
    enBüyük = Math.max(enBüyük, Math.abs(sapma(x, 146.8324 * 2 ** (k / 53))));
  }
  console.log(`  ${ç ? 'ud    ' : 'tanbur'}  125 perdede en büyük sapma ${enBüyük.toFixed(3)} sent`);
  bak(enBüyük < 3, 'akort bozuk');
}

// ---------------------------------------------------------------- 3  taksimler

const TOHUM = 6, DERECE = 'wxyz0123456789AB', aralar = [];
console.log(`taksimler (her makamdan ${TOHUM}, tanbur ve ud)`);
console.log('  makam      süre (sn)   tepe    güç      doğru akım  vuruş/sn  perdelerde geçen süre (%)');
for (let i = 0; i < adlar.length; i++) {
  const süreler = [], hızlar = [], perde = new Float64Array(16);
  let tepe = 0, güç = 0, akım = 0, toplam = 0;
  for (let t = 1; t <= TOHUM; t++) {
    sazKur(i, t, t & 1);
    const h = new Int32Array(sınama.ÖBEK), ezgi = [], vuruş = [], [Ç, İ, G] = sınama.diziler();
    let n = 0, sürüyor = 1;
    sınama.izle((ne, ince, ş, süre) => {
      if (ne === 1 || ne === 3 && süre > 9) vuruş.push(n / ÖRNEKLEME);
      if (ne === 1 || ne === 2) ezgi.push([n, ince]);
    });
    while (sürüyor) {
      sürüyor = sazDoldur(h, h.length);
      for (const x of h) { tepe = Math.max(tepe, Math.abs(x)); güç += x * x; akım += x; }
      n += h.length;
    }
    sınama.izle(null);
    toplam += n;
    süreler.push(n / ÖRNEKLEME);
    hızlar.push(vuruş.length / vuruş.at(-1));
    for (let k = 1; k < vuruş.length; k++) aralar.push(1000 * (vuruş[k] - vuruş[k - 1]));
    ezgi.forEach(([b, ince], k) => {
      const d = DERECE.split('').findIndex((_, j) => [Ç, İ, G].some((a) => Math.abs(sınama.B[a + j] - ince) < 130));
      if (d >= 0) perde[d] += (ezgi[k + 1]?.[0] ?? n) - b;
    });
    bak(Math.abs(ezgi.at(-1)[1] - sınama.B[Ç + 4]) < 2, `${adlar[i]} ${t}: durakta bitmedi`);
  }
  const p = perde.map((x) => 100 * x / perde.reduce((a, b) => a + b));
  const çubuk = [...p].map((x, j) => x >= 0.5 ? `${DERECE[j]}:${x.toFixed(0)}` : '').filter(Boolean).join(' ');
  const dBFS = 20 * Math.log10(Math.sqrt(güç / toplam) / 32768);
  console.log(`  ${adlar[i].padEnd(9)}  ${Math.min(...süreler).toFixed(0)}–${Math.max(...süreler).toFixed(0)}       ${tepe}  ${dBFS.toFixed(1)} dB  ${(akım / toplam).toFixed(2).padStart(6)}      ${(hızlar.reduce((a, b) => a + b) / TOHUM).toFixed(2)}      ${çubuk}`);
  bak(tepe <= 32767 && Math.abs(akım / toplam) < 5, `${adlar[i]}: ses tavana değdi ya da kaydı`);
}
console.log(`  vuruşlar arası süre: yüzde 5'i ${yüzdelik(aralar, 0.05).toFixed(0)}, ortancası ${yüzdelik(aralar, 0.5).toFixed(0)}, yüzde 95'i ${yüzdelik(aralar, 0.95).toFixed(0)} ms altında`);
console.log(kötü ? `${kötü} hata` : 'hepsi tamam');
process.exit(kötü ? 1 : 0);
