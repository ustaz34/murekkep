// Saz motorunu sınar ve ölçer; hiçbir şey kurmak gerekmez.
//
//   node veri/saz/sina.mjs            hepsi (bir iki dakika)
//   node veri/saz/sina.mjs --kısa     her makamın yalnızca ilk on saniyesi
//
// 1  saz.kalem'deki tablolar makamlar.mjs'dekilerle aynı mı? saz.kalem makinede çalışınca
//    saz.mjs ile örnek örnek aynı sesi veriyor mu? Örnek başına kaç makine komutu gidiyor?
// 2  Teller akortlu mu? (kaba çargâhtan tiz hüseynîye, her koma)
// 3  Taksimler: süre, tepe, güç, doğru akım, vuruş sıklığı, seyrin en tiz anı, karar;
//    hangi perdede ne kadar duruluyor?
// 4  Taksim, nota bilinmeden yalnızca sesinden okununca makamın perdeleri çıkıyor mu?

import { readFileSync } from 'node:fs';
import { Makine, BÜTÇE, DURDU } from '../../js/makine.js';
import { Derleyici } from '../../js/derleyici.js';
import * as tablo from './makamlar.mjs';
import {
  sazKur, sazDoldur, telÇek, makamAdları, makamPerdesi, perdeAdı, sınama,
} from './saz.mjs';

const ÖRNEKLEME = 22050, KOMA = 256, kısa = process.argv.includes('--kısa');
const ÇALGI = ['tanbur', 'ud'], adlar = makamAdları();
const oku = (yol) => readFileSync(new URL('../../' + yol, import.meta.url), 'utf8');
const ortalama = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sırada = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, p * a.length | 0)];

let hata = 0;
function bak(iyi, ileti) {
  if (iyi) return;
  hata++;
  console.log('  HATA: ' + ileti);
}

// ---------------------------------------------------------------- 1  makinede

// saz.kalem'in başındaki bütün metin ve sayılar, sırasıyla
function kalemTabloları(metin) {
  const baş = metin.slice(0, metin.indexOf('\nsabit ')).replace(/^#.*$/gm, '');
  return baş.match(/"[^"]*"|-?\d+/g).map((x) => (x[0] === '"' ? x.slice(1, -1) : +x));
}

const DENEME = (makam, tohum, çalgı, n) => `#: deneme
Tampon = yer(4096)
saz_aç()
saz_kur(${makam}, ${tohum}, ${çalgı})
döngü
    aygıt(1, Tampon)
    aygıt(10, saz_doldur(Tampon, ${n}))
`;

function makinede(makam, tohum, çalgı, saniye) {
  const N = 720;
  const kaynak = ['kaynak/cekirdek.kalem', 'kaynak/sayilar.kalem', 'veri/saz/saz.kalem']
    .map((yol) => `#: ${yol}\n${oku(yol)}\n`).join('');
  const d = new Derleyici(), giriş = d.derle(kaynak + DENEME(makam, tohum, çalgı, N));
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);

  let sürüyor = 1, tampon = 0, fark = 0, n = 0;
  const m = new Makine({ günlük: (x) => { sürüyor = x; }, ekran: (a) => { tampon = a; } });
  m.bayt.set(d.bellek.subarray(0, m.bayt.length));
  m.pc = giriş;
  const bekle = () => {
    let son;
    do son = m.yürüt(1e7); while (son === BÜTÇE);
    if (son === DURDU) throw new Error('makine durdu');
  };
  bekle();

  const kurulum = m.sayaç, komut = [], burada = new Int32Array(N);
  sazKur(makam, tohum, çalgı);
  while (sürüyor && n < saniye * ÖRNEKLEME) {
    const baş = m.sayaç;
    m.yanıtla(0);
    bekle();
    komut.push((m.sayaç - baş) / N);
    sazDoldur(burada, N);
    const orada = m.sözcük.subarray(tampon >> 2, (tampon >> 2) + N);
    for (let i = 0; i < N; i++) if (orada[i] !== burada[i]) fark++;
    n += N;
  }
  return { fark, n, kurulum, komut };
}

console.log('saz.kalem ile saz.mjs aynı mı?');
const orada = kalemTabloları(oku('veri/saz/saz.kalem')), burada = [
  ...tablo.MAKAMLAR, ...tablo.NAĞMELER, ...tablo.PLANLAR, tablo.HÜCRELER, tablo.SÜSLER,
  ...tablo.GÖVDELER, ...tablo.PERDELER,
];
const ayrı = burada.findIndex((x, i) => x !== orada[i]);
bak(ayrı < 0 && orada.length === burada.length, `tablolar ayrı: ${burada[ayrı]} / ${orada[ayrı]}`);
console.log(`  tablolar: ${burada.length} kayıt`);

const komutlar = [];
let kurulum = 0;
adlar.forEach((ad, i) => {
  const ç = i & 1, r = makinede(i, i + 1, ç, kısa ? 10 : 600);
  komutlar.push(...r.komut);
  kurulum = Math.max(kurulum, r.kurulum);
  const süre = (r.n / ÖRNEKLEME).toFixed(1);
  console.log(`  ${ad.padEnd(9)} ${ÇALGI[ç].padEnd(6)}  ${süre} saniye, ${r.fark} farklı örnek`);
  bak(!r.fark, `${ad}: iki motor ayrıldı`);
});
const ort = ortalama(komutlar);
console.log(`  kurulum: en çok ${(kurulum / 1e6).toFixed(2)} milyon komut`);
console.log(`  örnek başına: ortalama ${ort.toFixed(0)}, yirmide on dokuzunda en çok `
  + `${sırada(komutlar, 0.95).toFixed(0)}, hepsinde en çok ${sırada(komutlar, 1).toFixed(0)}; `
  + `saniyede ${(ort * ÖRNEKLEME / 1e6).toFixed(1)} milyon`);
bak(ort < 150, 'örnek başına 150 komut aşıldı');

// ---------------------------------------------------------------- 2  akort

// Bir titreşimin beklenen frekanstan sapması (sent): iki pencere arasında evresi ne kadar
// kaydı? İlk altı titreşimin güce göre ağırlıklı ortalaması.
function sapma(x, f0) {
  const W = 8192, D = 4096;
  let top = 0, ağırlık = 0;
  for (let k = 1; k <= 6; k++) {
    const w = 2 * Math.PI * f0 * k / ÖRNEKLEME, evre = [0, 0];
    let güç = 0;
    for (const p of [0, 1]) {
      let re = 0, im = 0;
      for (let i = 0; i < W; i++) {
        const y = x[3000 + i + p * D] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / W));
        re += y * Math.cos(w * (i + p * D));
        im -= y * Math.sin(w * (i + p * D));
      }
      evre[p] = Math.atan2(im, re);
      güç = re * re + im * im;
    }
    let d = evre[1] - evre[0];
    d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    top += 1200 * Math.log2(1 + d / (D * w)) * güç;
    ağırlık += güç;
  }
  return top / ağırlık;
}

console.log('teller akortlu mu?');
for (const ç of [0, 1]) {
  let enBüyük = 0;
  for (let k = -31; k <= 93; k += kısa ? 7 : 1) {
    sazKur(0, 1, ç);
    sınama.yalın();
    telÇek(5, (sınama.RAST + k) * KOMA, 180, 0, 0);
    const x = new Int32Array(16384);
    sazDoldur(x, x.length);
    enBüyük = Math.max(enBüyük, Math.abs(sapma(x, 146.8324 * 2 ** (k / 53))));
  }
  console.log(`  ${ÇALGI[ç].padEnd(6)}  en büyük sapma ${enBüyük.toFixed(2)} sent`);
  bak(enBüyük < 3, 'akort bozuk');
}

// ---------------------------------------------------------------- 3  taksimler

const TOHUM = kısa ? 2 : 6, aralar = [], dökümler = [];
console.log(`taksimler (her makamdan ${TOHUM}, sırayla ud ve tanbur)`);
console.log('  makam     süre (sn)   tepe    güç (dB)  kayma  vuruş/sn  en tiz anı  yedenli karar');
adlar.forEach((ad, m) => {
  const süreler = [], sıklık = [], enTiz = [], perde = new Float64Array(16);
  let tepe = 0, güç = 0, kayma = 0, toplam = 0, yedenli = 0;
  for (let tohum = 1; tohum <= TOHUM; tohum++) {
    sazKur(m, tohum, tohum & 1);
    const ses = new Int32Array(sınama.ÖBEK), ezgi = [], vuruş = [], durak = makamPerdesi(0);
    let n = 0, yeden = 0;
    sınama.izle((ne, ince, ş, süre) => {
      if (ne === 1 || ne === 3 && süre > 9) vuruş.push(n / ÖRNEKLEME);
      if (ne > 2) return;
      ezgi.push([n, ince]);
      if (sınama.bölüm() === 114 && durak - ince > 2 * KOMA && durak - ince < 11 * KOMA) yeden = 1;
    });
    for (let sürüyor = 1; sürüyor; n += ses.length) {
      sürüyor = sazDoldur(ses, ses.length);
      for (const x of ses) { tepe = Math.max(tepe, Math.abs(x)); güç += x * x; kayma += x; }
    }
    sınama.izle(null);

    toplam += n;
    yedenli += yeden;
    süreler.push(n / ÖRNEKLEME);
    sıklık.push(vuruş.length / vuruş.at(-1));
    enTiz.push(100 * ezgi.reduce((a, b) => (b[1] > a[1] ? b : a))[0] / n);
    for (let k = 1; k < vuruş.length; k++) aralar.push(1000 * (vuruş[k] - vuruş[k - 1]));
    const diziler = sınama.diziler();
    ezgi.forEach(([baş, ince], k) => {                // hangi derecede ne kadar durdu?
      for (let d = 0; d < 16; d++) {
        if (!diziler.some((a) => Math.abs(sınama.B[a + d] - ince) < KOMA / 2)) continue;
        perde[d] += (ezgi[k + 1]?.[0] ?? n) - baş;
        return;
      }
    });
    bak(Math.abs(ezgi.at(-1)[1] - durak) < 2, `${ad} ${tohum}: durakta bitmedi`);
  }
  const satır = [
    [ad.padEnd(8), 0], [`${Math.min(...süreler).toFixed(0)}–${Math.max(...süreler).toFixed(0)}`, 11],
    [tepe, 7], [(20 * Math.log10(Math.sqrt(güç / toplam) / 32768)).toFixed(1), 12],
    [(kayma / toplam).toFixed(1), 7], [ortalama(sıklık).toFixed(2), 10],
    [`%${ortalama(enTiz).toFixed(0)}`, 12], [`${yedenli}/${TOHUM}`, 15],
  ];
  console.log('  ' + satır.map(([x, en]) => `${x}`.padStart(en)).join(''));
  bak(tepe <= 32767 && Math.abs(kayma / toplam) < 5, `${ad}: ses tavana değdi ya da kaydı`);
  const hepsi = perde.reduce((a, b) => a + b);
  dökümler.push(`  ${ad.padEnd(9)}  ` + [...perde]
    .map((x, d) => [100 * x / hepsi, perdeAdı(makamPerdesi(d - 4))])
    .filter(([x]) => x >= 1).map(([x, a]) => `${a} ${x.toFixed(0)}`).join(', '));
});
const dilim = [5, 25, 50, 75, 95].map((p) => `%${p} ${sırada(aralar, p / 100).toFixed(0)}`);
console.log(`  vuruşlar arası (ms): ${dilim.join(', ')}`);
console.log('perdelerde geçen süre (yüzde)');
console.log(dökümler.join('\n'));

// ---------------------------------------------------------------- 4  kulak

// x'in i. örneğinden sonraki sesin perdesi (rasttan koma), duyulmuyorsa null. Ses kendini kaç
// örnekte bir yineliyor? de Cheveigné ile Kawahara'nın YIN yöntemi.
function perdeyiDuy(x, i) {
  const W = 1024, EŞİK = 0.12;
  let top = 0, önceki = 1, şimdi = 1, buldu = 0;
  for (let t = 1; t < 232; t++) {
    let fark = 0;
    for (let j = i; j < i + W; j++) { const f = x[j] - x[j + t]; fark += f * f; }
    top += fark;
    const sonraki = fark * t / (top || 1);
    if (buldu && sonraki >= şimdi) {                  // dibi geçtik: t − 1, parabolle inceltilir
      const boy = t - 1 + (önceki - sonraki) / 2 / (önceki - 2 * şimdi + sonraki);
      return 53 * Math.log2(ÖRNEKLEME / boy / 146.8324);
    }
    if (t > 23 && sonraki < EŞİK) buldu = 1;
    önceki = şimdi; şimdi = sonraki;
  }
  return null;
}

console.log('kulak: yalnızca sesten okunan perdeler (rasttan koma)');
adlar.slice(0, kısa ? 3 : 99).forEach((ad, m) => {
  sazKur(m, 3, m & 1);
  const ses = new Int32Array(ÖRNEKLEME * 70), sayım = new Float64Array(1500);   // 1/10 koma
  sazDoldur(ses, ses.length);
  let duyulan = 0;
  for (let i = 0; i < ses.length - 1300; i += 512) {
    const k = perdeyiDuy(ses, i);
    if (k === null || k < -40 || k > 100) continue;
    duyulan++;
    for (let j = -4; j <= 4; j++) sayım[Math.round((k + 40) * 10) + j] += 5 - Math.abs(j);
  }
  const perdeler = sınama.diziler().flatMap((a) => (
    Array.from({ length: 16 }, (_, d) => sınama.B[a + d] / KOMA - sınama.RAST)));
  const tepeler = [];
  for (let j = 15; j < 1485; j++) {                   // yöresinin en yükseği ve yüzde 4'ten çok
    const yöre = sayım.subarray(j - 15, j + 16);
    if (sayım[j] < Math.max(...yöre) || sayım[j - 1] === sayım[j]) continue;
    if (yöre.reduce((a, b) => a + b) < duyulan * 25 * 0.04) continue;
    const k = j / 10 - 40;
    tepeler.push(k.toFixed(1));
    const uzaklık = Math.min(...perdeler.map((p) => Math.abs((k - p + 26.5 + 530) % 53 - 26.5)));
    bak(uzaklık < 1, `${ad}: ${k.toFixed(1)} komada makamın olmayan bir perde duyuldu`);
  }
  console.log(`  ${ad.padEnd(9)} ${ÇALGI[m & 1].padEnd(6)}  ${tepeler.join('  ')}`);
});

console.log(hata ? `${hata} hata` : 'hepsi tamam');
process.exit(hata ? 1 : 0);
