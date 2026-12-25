// Sazı ölçer. Hiçbir şey kurmak gerekmez; kaynak/saz.kalem makinenin içinde çalar, burada dinlenir.
//
//   node veri/saz/sina.mjs                    hepsi (birkaç dakika)
//   node veri/saz/sina.mjs --kısa             aynı ölçümler, daha az örnekle
//   node veri/saz/sina.mjs akort gecikme      yalnızca adı yazılan bölümler
//   node veri/saz/sina.mjs taksim rast saba   yalnızca adı yazılan makamlar
//
// akort     Teller akortlu mu (kaba çargâhtan tiz hüseynîye, her koma)? Ne kadar çınlıyorlar?
// taksim    Süre, tepe, güç, doğru akım, vuruş sıklığı, seyrin en tiz anı; hangi perdede ne kadar
//           duruluyor, karar durakta mı? Örnek başına kaç makine komutu gidiyor?
// kulak     Taksim, nota bilinmeden yalnızca sesinden okununca makamın perdeleri çıkıyor mu?
// sayfa     Sazende sayfasında dokunulan çizgi kendi perdesini veriyor mu, okur duralayınca
//           karşılık geliyor mu?
// gecikme   Dokunuştan, sesi değişen ilk örneğin çalınışına kaç milisaniye geçiyor?
//
// Yanlış yapılınca ses çıkaran küçük sınama testler/sazende.test.mjs'dedir.

import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız } from '../../araclar/ortak.mjs';
import { Saz, ÖRNEKLEME, ÇALGILAR, yalın } from './makinede.mjs';

const kısa = process.argv.includes('--kısa'), istenen = process.argv.slice(2).filter((a) => a[0] !== '-');
const saz = new Saz();
const seçilen = saz.makamlar.map((ad, m) => [ad, m]).filter(([ad]) => istenen.includes(yalın(ad)));
const makamlar = (kaç) => (seçilen.length ? seçilen : saz.makamlar.map((ad, m) => [ad, m]).slice(0, kaç));
const top = (a) => a.reduce((x, y) => x + y, 0), ortalama = (a) => top(a) / a.length;
const sırada = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, p * a.length | 0)];
const tepe = (x) => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
const koma = (ince) => ince / 256;

let hata = 0;
function bak(iyi, ileti) {
  if (iyi) return;
  hata++;
  console.log('  HATA: ' + ileti);
}

// ---------------------------------------------------------------- akort

// Ezgi telinin yalnız kendi sesi: öteki teller, yankı ve düzey ayarı karışmadan
function telinSesi(çalgı, k, n) {
  saz.çağır('saz_kur', 0, 1, çalgı);
  saz.yaz('Taksim', 0);
  saz.çağır('ezgi_çek', k * 256 - 6, 180);           // iki telden ezgininki 6/256 koma tizdir
  const x = new Int32Array(n);
  for (let i = 0; i < n; i += 18) {
    saz.çağır('öbeği_çal');
    x.set(saz.dizi('Teller', 18, saz.sabit('TEL_BOYU') / 4 - 18), i);
  }
  return x;
}

// Bir titreşimin i. örnekten başlayan penceredeki evresi ve gücü
function titreşim(x, i, w) {
  const W = 8192;
  let re = 0, im = 0;
  for (let j = 0; j < W; j++) {
    const y = x[i + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / W));
    re += y * Math.cos(w * (i + j));
    im -= y * Math.sin(w * (i + j));
  }
  return [Math.atan2(im, re), re * re + im * im];
}

// Beklenen perdeden sapma (sent): iki pencere arasında evre ne kadar kaydı? İlk altı titreşimin
// güce göre ağırlıklı ortalaması.
function sapma(x, f0) {
  const D = 4096;
  let toplam = 0, ağırlık = 0;
  for (let k = 1; k <= 6; k++) {
    const w = 2 * Math.PI * f0 * k / ÖRNEKLEME, [e0] = titreşim(x, 3000, w), [e1, güç] = titreşim(x, 3000 + D, w);
    const d = e1 - e0 - 2 * Math.PI * Math.round((e1 - e0) / (2 * Math.PI));
    toplam += 1200 * Math.log2(1 + d / (D * w)) * güç;
    ağırlık += güç;
  }
  return toplam / ağırlık;
}

function akort() {
  const f = (k) => 146.8324 * 2 ** (k / 53);
  for (const ç of [0, 1]) {
    let enBüyük = 0;
    for (let k = -31; k <= 93; k += kısa ? 7 : 1) enBüyük = Math.max(enBüyük, Math.abs(sapma(telinSesi(ç, k, 16398), f(k))));
    const x = telinSesi(ç, -22, 60012), w = 2 * Math.PI * f(-22) / ÖRNEKLEME;
    const sönme = (t) => 60 * 44100 / ÖRNEKLEME / 10 / Math.log10(titreşim(x, 3000, w * t)[1] / titreşim(x, 47100, w * t)[1]);
    console.log(`  ${ÇALGILAR[ç].padEnd(6)}  en büyük sapma ${enBüyük.toFixed(2)} sent; 110 Hz'lik telin 60 dB sönmesi: `
      + `temel ses ${sönme(1).toFixed(1)}, sekizinci titreşim ${sönme(8).toFixed(1)} saniye`);
    bak(enBüyük < 1, 'akort bozuk');
  }
}

// ---------------------------------------------------------------- taksim

function taksim() {
  const TOHUM = kısa ? 2 : 6, aralar = [], komutlar = [], dökümler = [];
  let kurulum = 0;
  console.log(`  her makamdan ${TOHUM}, sırayla ud ve tanbur`);
  console.log('  makam     süre (sn)   tepe    güç (dB)  kayma  vuruş/sn  en tiz anı');
  makamlar(10).forEach(([ad, m]) => {
    const süreler = [], sıklık = [], enTiz = [], perde = new Float64Array(16);
    let enGür = 0, güç = 0, kayma = 0, örnek = 0;
    for (let tohum = 1; tohum <= TOHUM; tohum++) {
      const ezgi = [], vuruş = [];
      let son = 0, bitiş = 0;
      for (const { an, ses, vurulan } of saz.adımla(m, tohum, tohum & 1)) {
        if (vurulan.length) vuruş.push(an);
        if (vurulan.includes(0)) ezgi.push([an, saz.oku('Varılan')]);
        for (const x of ses) { güç += x * x; kayma += x; }
        enGür = Math.max(enGür, tepe(ses));
        komutlar.push(saz.komut / ses.length);
        son = saz.oku('Varılan'); bitiş = an;
        örnek += ses.length;
      }
      saz.çağır('saz_kur', m, tohum, tohum & 1);
      kurulum = Math.max(kurulum, saz.komut);
      süreler.push(bitiş);
      sıklık.push(vuruş.length / vuruş.at(-1));
      enTiz.push(100 * ezgi.reduce((a, b) => (b[1] > a[1] ? b : a))[0] / bitiş);
      for (let k = 1; k < vuruş.length; k++) if (vuruş[k] > vuruş[k - 1]) aralar.push(1000 * (vuruş[k] - vuruş[k - 1]));
      const diziler = ['Çıkan', 'İnen', 'Geçki'].map((d) => [...saz.dizi(d, 16, -4)]);
      ezgi.forEach(([an, ince], k) => {              // hangi derecede ne kadar durdu?
        const d = diziler[1].findIndex((_, i) => diziler.some((a) => Math.abs(a[i] - ince) < 64));
        if (d >= 0) perde[d] += (ezgi[k + 1]?.[0] ?? bitiş) - an;
      });
      bak(son === diziler[1][4], `${ad} ${tohum}: durakta bitmedi`);
    }
    const sütunlar = [
      [ad.padEnd(8), 0], [`${Math.min(...süreler).toFixed(0)}–${Math.max(...süreler).toFixed(0)}`, 11],
      [enGür, 7], [(10 * Math.log10(güç / örnek / 32768 ** 2)).toFixed(1), 12], [(kayma / örnek).toFixed(1), 7],
      [ortalama(sıklık).toFixed(2), 10], [`%${ortalama(enTiz).toFixed(0)}`, 12],
    ];
    console.log('  ' + sütunlar.map(([x, en]) => `${x}`.padStart(en)).join(''));
    bak(enGür < 32767 && Math.abs(kayma / örnek) < 10, `${ad}: ses tavana değdi ya da kaydı`);
    const inen = saz.dizi('İnen', 16, -4);
    dökümler.push(`  ${ad.padEnd(9)}  ` + [...perde]
      .map((x, d) => [100 * x / top(perde), saz.metin(saz.çağır('perde_adı', inen[d]))])
      .filter(([x]) => x >= 5).sort((a, b) => b[0] - a[0]).map(([x, a]) => `${a} ${x.toFixed(0)}`).join(', '));
  });
  console.log('  vuruşlar arası (ms): ' + [5, 25, 50, 75, 95].map((p) => `%${p} ${sırada(aralar, p / 100).toFixed(0)}`).join(', '));
  console.log(`  örnek başına ortalama ${ortalama(komutlar).toFixed(0)}, en çok ${sırada(komutlar, 1).toFixed(0)} komut; `
    + `saniyede ${(ortalama(komutlar) * ÖRNEKLEME / 1e6).toFixed(1)} milyon; saz_kur en çok ${(kurulum / 1e6).toFixed(2)} milyon`);
  console.log('  perdelerde geçen süre (yüzde)\n' + dökümler.join('\n'));
}

// ---------------------------------------------------------------- kulak

// x'in i. örneğinden sonraki sesin perdesi (rasttan koma), duyulmuyorsa null. Ses kendini kaç
// örnekte bir yineliyor? de Cheveigné ile Kawahara'nın YIN yöntemi.
function perdeyiDuy(x, i) {
  const W = 1024, EŞİK = 0.12;
  let toplam = 0, önceki = 1, şimdi = 1, buldu = 0;
  for (let t = 1; t < 232; t++) {
    let fark = 0;
    for (let j = i; j < i + W; j++) { const f = x[j] - x[j + t]; fark += f * f; }
    toplam += fark;
    const sonraki = fark * t / (toplam || 1);
    if (buldu && sonraki >= şimdi) {                  // dibi geçtik: t − 1, parabolle inceltilir
      const boy = t - 1 + (önceki - sonraki) / 2 / (önceki - 2 * şimdi + sonraki);
      return 53 * Math.log2(ÖRNEKLEME / boy / 146.8324);
    }
    if (t > 23 && sonraki < EŞİK) buldu = 1;
    önceki = şimdi; şimdi = sonraki;
  }
  return null;
}

// İki perdenin arası, sekizli sayılmadan: dem telleri de çınlarken ses bir sekizli pesten duyulabilir.
const arası = (k, p) => Math.abs((k - p + 26.5 + 530) % 53 - 26.5);

function kulak() {
  console.log('  yalnızca sesten okunan perdeler (rasttan koma)');
  makamlar(kısa ? 3 : 10).forEach(([ad, m]) => {
    const ses = saz.taksim(m, 3, m & 1), sayım = new Float64Array(1500);   // 1/10 koma
    let duyulan = 0;
    for (let i = 0; i < ses.length - 1300; i += 512) {
      const k = perdeyiDuy(ses, i);
      if (k === null || k < -40 || k > 100) continue;
      duyulan++;
      for (let j = -4; j <= 4; j++) sayım[Math.round((k + 40) * 10) + j] += 5 - Math.abs(j);
    }
    const perdeler = ['Çıkan', 'İnen', 'Geçki'].flatMap((d) => [...saz.dizi(d, 16, -4)].map(koma)), tepeler = [];
    for (let j = 15; j < 1485; j++) {                 // yöresinin en yükseği ve yüzde 4'ten çok
      const yöre = sayım.subarray(j - 15, j + 16);
      if (sayım[j] < Math.max(...yöre) || sayım[j - 1] === sayım[j] || top([...yöre]) < duyulan * 25 * 0.04) continue;
      const k = j / 10 - 40;
      tepeler.push(k.toFixed(1));
      bak(Math.min(...perdeler.map((p) => arası(k, p))) < 1, `${ad}: ${k.toFixed(1)} komada makamın olmayan bir perde duyuldu`);
    }
    console.log(`  ${ad.padEnd(9)} ${ÇALGILAR[m & 1].padEnd(6)}  ${tepeler.join('  ')}`);
  });
}

// ---------------------------------------------------------------- Sazende sayfası

let derlenmiş;
function sayfayıAç(seçenek) {
  derlenmiş ??= sistemiDerle({ ek: ['saz', 'sazende'].map((ad) => join(KÖK, 'kaynak', ad + '.kalem')), uygulama: 'sazende', sessiz: true });
  const b = new Başsız(derlenmiş, seçenek);
  b.sesKaydı = true;
  b.dizi = (ad) => { const s = b.makine.sözcük, yer = (s[derlenmiş.derleyici.simgeler.get(ad).değer] >> 2) - 4; return [...s.subarray(yer, yer + 16)]; };
  return b;
}

function sayfa() {
  // Senaryoyu koşturur, o sırada üretilen sesi döndürür.
  const dinle = (b, senaryo) => { b.sesler = []; b.senaryo(senaryo); return b.sesler.flatMap((p) => [...p]); };
  // Ses p perdesinden kaç sent sapıyor? Önce kulak perdeyi tanımalı, sonra temel sesin tayftaki
  // doruğu aranır: dem telleri de çınlarken kulak tek başına yarım koma yanılabiliyor.
  const sapması = (x, p) => {
    const duyulan = [], w = 2 * Math.PI * 146.8324 * 2 ** (p / 53) / ÖRNEKLEME;
    for (let i = 2700; i < 6500; i += 380) duyulan.push(perdeyiDuy(x, i));
    if (!(arası(sırada(duyulan.filter((k) => k !== null), 0.5), p) < 1)) return Infinity;
    const sentler = Array.from({ length: 81 }, (_, c) => c - 40), güç = sentler.map((c) => titreşim(x, 2500, w * 2 ** (c / 1200))[1]);
    return Math.abs(sentler[güç.indexOf(Math.max(...güç))]);
  };
  const satır = (d) => 416 - 24 * d;
  for (const [ad, m] of makamlar(kısa ? 1 : 4)) {
    const b = sayfayıAç();
    b.senaryo(`bekle 2; dokun ${m % 5 * 72 + 36} ${442 + (m / 5 | 0) * 24}; bekle 9`);
    const çıkan = b.dizi('Çıkan').map(koma), inen = b.dizi('İnen').map(koma);
    const sapmalar = Array.from({ length: 15 }, (_, d) => sapması(dinle(b, `bas 200 ${satır(d)}; bekle 30; kaldır`), d ? çıkan[d] : inen[0]));
    b.senaryo(`bas 200 ${satır(4)}; bekle 6; sürükle 200 ${satır(5)} 10`);
    const kayan = sapması(dinle(b, 'bekle 30; kaldır'), inen[5]);
    b.senaryo('bekle 100');
    const karşılık = tepe(dinle(b, 'bekle 120')), sonra = tepe(dinle(b, 'bekle 900').slice(-9000));
    console.log(`  ${ad.padEnd(9)} on beş çizgide en çok ${Math.max(...sapmalar)} sent sapma, kayan parmakta `
      + `${kayan}; karşılığın tepesi ${karşılık}, bittikten sonra ${sonra}`);
    bak(Math.max(...sapmalar, kayan) < 10, `${ad}: dokunulan perde çıkmadı`);
    bak(karşılık > 3000 && sonra < 300, `${ad}: okur duralayınca karşılık verilmedi`);
  }
}

// İki eş sayfa: ikincisine bir kez daha dokunulur. Sesleri ilk nerede ayrılıyor, o örnek ne zaman
// çalınacak? Dokunuş, karenin en erken ve en geç anında olabilir.
function gecikme() {
  for (const kareMs of [1000 / 60, 1000 / 30]) {
    const süreler = [];
    let önceki = null;
    for (let kaç = 0; kaç <= (kısa ? 4 : 10); kaç++) {
      const b = sayfayıAç({ kareMs });
      let çalınan = 0;
      b.senaryo('bekle 40');
      for (let k = 0; k < kaç; k++) {
        const yazılan = top(b.sesler.map((p) => p.length));
        çalınan = yazılan - Math.max(0, b.kuyruk - kareMs * ÖRNEKLEME / 1000);
        b.senaryo(`dokun 200 ${416 - 24 * (3 + k * 5 % 9)}; bekle ${9 + k % 3}`);
      }
      if (!kaç) b.senaryo('bekle 20'); else b.senaryo('bekle 12');
      const ses = b.sesler.flatMap((p) => [...p]);
      if (önceki) {
        const i = ses.findIndex((x, j) => Math.abs(x - önceki[j]) > 60);
        if (i >= 0) süreler.push((i - çalınan) / ÖRNEKLEME * 1000);
      }
      önceki = ses;
    }
    console.log(`  saniyede ${(1000 / kareMs).toFixed(0)} kare: ortalama ${(ortalama(süreler) + kareMs / 2).toFixed(0)}, `
      + `en çok ${(Math.max(...süreler) + kareMs).toFixed(0)} ms (${süreler.length} dokunuş)`);
    bak(Math.max(...süreler) + kareMs < 150, 'ses geç kalıyor');
  }
}

const BÖLÜMLER = { akort, taksim, kulak, sayfa, gecikme };
for (const [ad, ölç] of Object.entries(BÖLÜMLER)) {
  if (Object.keys(BÖLÜMLER).some((b) => istenen.includes(b)) && !istenen.includes(ad)) continue;
  console.log(ad);
  ölç();
}
console.log(hata ? `${hata} hata` : 'hepsi tamam');
process.exit(hata ? 1 : 0);
