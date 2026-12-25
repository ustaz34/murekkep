// Okuma işçisi: ağır işleri sayfadan ayrı bir iş parçacığında yapar.
//
//   { iş: 'diz', veri, biçim }        → { çap, adet }       kapaktaki kâğıdın damlaları
//   { iş: 'çiz', görünüş }            → { resim }           o kâğıdın istenen boydaki resmi
//   { iş: 'izle', resim, en, boy, boylar, baştan, arasın } → { dörtlüler, gözSayısı, göze, arasın }
//       canlı çerçeve; ölçüler resmin enine oranladır
//   { iş: 'baştan', tür }             → {}                  yeni bir okumaya başlar
//   { iş: 'oku', resim, en, boy, canlı, boylar } → { yapraklar, ilerleme, veri }
//       yaprakları çözer, biriktirir; her yaprakta { ara: true, … } olarak ara haber de verir;
//       veri tamamlanınca durur
//   { iş: 'kalanlar', biçim }         → { yapraklar }       okunmasına gerek kalmayan yapraklar
//
// resim bir ImageBitmap ya da RGBA baytlarıdır. İletideki "no" yanıtta geri döner.
import { yapraklariBul, Toplayici, _ic } from '../js/yaprak-oku.js';
import { izgara, kapasite, maske, kunyeYaz, yaprakPiksel } from '../js/yaprak-yaz.js';
import { rsKodla } from '../js/gf.js';
import { kâğıdıDiz, kâğıdıÇiz, yapraklarıDiz, yaprakYeri } from './kagit.js';
import { izdüşüm, uygula, dikdörtgen } from './izdusum.js';

let tuval = null, çizer = null;

function griyeÇevir(resim, en, boy) {
  if (typeof ImageBitmap !== 'undefined' && resim instanceof ImageBitmap) {
    tuval ??= new OffscreenCanvas(en, boy);
    if (tuval.width !== en || tuval.height !== boy || !çizer) {
      tuval.width = en;
      tuval.height = boy;
      çizer = tuval.getContext('2d', { willReadFrequently: true, alpha: false });
    }
    çizer.drawImage(resim, 0, 0, en, boy);
    resim.close();
    resim = çizer.getImageData(0, 0, en, boy).data;
  }
  const r = new Uint8Array(resim.buffer ?? resim), gri = new Uint8Array(en * boy);
  for (let i = 0, p = 0; i < gri.length; i++, p += 4) gri[i] = r[p] + 2 * r[p + 1] + r[p + 2] + 2 >> 2;
  return gri;
}

// ---------------------------------------------------------------- izleme

// Canlı görüntüde çerçeveler kâğıda yapışık durmalıdır. Gözleri bütün karede aramak yavaştır;
// bir kez bulunan gözler sonraki karelerde yalnız eski yerlerinin çevresinde aranır.
let izlenen = [], izlenenEn = 0, sıradakiArama = 0;

// Yaprağın gözelerini resme götüren izdüşüm, dört gözünün merkezlerinden (sol üst, sağ üst, sağ
// alt, sol alt)
const yaprakİzdüşümü = ({ gözler, m, n }) => izdüşüm([[7, 7], [28 * m - 3, 7], [28 * m - 3, 28 * n - 3], [7, 28 * n - 3]], gözler);
const köşeler = (y) => dikdörtgen(28 * y.m + 5, 28 * y.n + 5).map(([a, b]) => uygula(yaprakİzdüşümü(y), a - 0.5, b - 0.5));

// Göz: siyah halka, beyaz halka, siyah göbek; yarıçapları 6,4 – 4,3 – 0 … 2 göze.
const HALKALAR = [[6.43, 8, -0.5], [4.28, 8, 1], [1.7, 5, -0.4], [0, 1, -0.1]].flatMap(([r, n, ağırlık]) =>
  Array.from({ length: n }, (_, i) => [r * Math.cos(2 * Math.PI * i / n + r), r * Math.sin(2 * Math.PI * i / n + r), ağırlık / n]));
const MENZİL = 14;                        // iki kare arasında bir göz en çok bu kadar piksel oynar

// Eski yerinin çevresinde gözü arar; döndürdüğü yer pikselden incedir.
function gözüİzle(gri, en, boy, { x, y }, u) {
  const pay = Math.ceil(8 * u) + 1;
  const puan = (x, y) => {
    if (x < pay || y < pay || x >= en - pay || y >= boy - pay) return -1e9;
    let t = 0;
    for (const [a, b, w] of HALKALAR) t += w * gri[(y + b * u + 0.5 | 0) * en + (x + a * u + 0.5 | 0)];
    return t;
  };
  let iyi = { x: Math.round(x), y: Math.round(y), p: -1e9 };
  for (const [menzil, adım] of [[MENZİL, 2], [2, 1]]) {
    const { x: x0, y: y0 } = iyi;
    for (let b = -menzil; b <= menzil; b += adım) for (let a = -menzil; a <= menzil; a += adım) {
      const p = puan(x0 + a, y0 + b);
      if (p > iyi.p) iyi = { x: x0 + a, y: y0 + b, p };
    }
  }
  if (iyi.p < 24) return null;
  // Göbeğin ağırlık merkezi
  const r = Math.max(2, Math.round(3.2 * u));
  let sx = 0, sy = 0, t = 0;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    if (a * a + b * b > r * r) continue;
    const k = Math.max(0, 200 - gri[(iyi.y + b) * en + iyi.x + a]);
    sx += k * a; sy += k * b; t += k;
  }
  return { x: iyi.x + (t ? sx / t : 0), y: iyi.y + (t ? sy / t : 0) };
}

// Bulunan dört göz gerçekten bir yaprağın köşeleri mi? Kenarlardaki pullar yerinde olmalıdır:
// ortası siyah, çevresi ak. Dönen: yerinde duranların payı.
function pulPayı(gri, en, boy, y) {
  const { m, n } = y, H = yaprakİzdüşümü(y);
  const bak = (a, b) => { const { x, y } = uygula(H, a, b); return x < 0 || y < 0 || x >= en - 1 || y >= boy - 1 ? 128 : gri[(y + 0.5 | 0) * en + (x + 0.5 | 0)]; };
  let tutan = 0, bakılan = 0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
    if ((i % m && j % n) || (!(i % m) && !(j % n))) continue;
    const a = 2 + 28 * i, b = 2 + 28 * j;
    bakılan++;
    if (Math.min(bak(a - 2.3, b), bak(a + 2.3, b), bak(a, b - 2.3), bak(a, b + 2.3)) > bak(a, b) + 12) tutan++;
  }
  return tutan / bakılan;
}

// Bir yaprağı bir sonraki karede bulur; bulamazsa null.
function yaprağıİzle(gri, en, boy, eski) {
  const u = eski.göze, gözler = eski.gözler.map((g) => gözüİzle(gri, en, boy, g, u));
  if (!gözler.every(Boolean)) return null;
  const y = ölç({ ...eski, gözler });
  return y.göze > 0.9 * u && y.göze < 1.1 * u && pulPayı(gri, en, boy, y) > 0.45 ? y : null;
}

// Gözesinin kaç piksel olduğunu yaprağa yazar.
function ölç(y) {
  const [a, b, c, d] = y.gözler, u = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  return { ...y, göze: (u(a, b) + u(d, c) + u(b, c) + u(a, d)) / (56 * (y.m + y.n) - 40) };
}

// Gözleri bütün karede, en ince kattan başlayarak arar: uzaktaki kâğıdın gözleri de görülsün.
function gözleriAra(gri, en, boy) {
  const katlar = _ic.piramitKur(gri, en, boy), gözler = [];
  for (const aday of _ic.gozAdaylari(katlar, 0)) {
    const g = _ic.gozUydur(katlar, aday);
    if (!g || g.kenar < 62 || gözler.some((h) => Math.hypot(g.x - h.x, g.y - h.y) < 2 * Math.max(g.u, h.u))) continue;
    const o = 7 / 15, det = o * (g.a * g.d - g.b * g.b);         // göze başına piksel matrisi ve tersi
    gözler.push({ ...g, J: [g.a * o, g.b * o, g.b * o, g.d * o], K: [g.d / det, -g.b / det, -g.b / det, g.a / det] });
  }
  return gözler;
}

// Karedeki yaprakların yeri. "arasın" denirse bütün kareye bakar, yoksa bildiklerini izler.
function izle(gri, en, boy, { boylar, baştan, arasın }) {
  if (baştan) { izlenen = []; sıradakiArama = 0; }
  const k = en / (izlenenEn || en);
  izlenenEn = en;
  izlenen = izlenen.map((y) => yaprağıİzle(gri, en, boy, { ...y, göze: k * y.göze, gözler: y.gözler.map((g) => ({ x: k * g.x, y: k * g.y })) })).filter(Boolean);
  let gözSayısı = 4 * izlenen.length;
  if (arasın) {
    const an = performance.now(), gözler = gözleriAra(gri, en, boy), alınan = new Set();
    gözSayısı = Math.max(gözSayısı, gözler.length);
    for (const y of izlenen) for (const g of y.gözler) gözler.forEach((h, i) => { if (Math.hypot(g.x - h.x, g.y - h.y) < 8 * y.göze) alınan.add(i); });
    // Önce bilinen boylar (puan < 6). Bilinmeyen boylarda küçükten büyüğe: kâğıdın dört dış gözü
    // de büyük bir yaprağın köşeleri gibi durur.
    const bilinen = (t) => t.puan < 6, sıra = (t) => bilinen(t) ? t.puan : 100 + t.m * t.n;
    const taslaklar = _ic.taslaklariBul(gözler, { boylar }).filter((t) => t.puan < 14 && t.koseler.every((k) => k >= 0)).sort((p, q) => sıra(p) - sıra(q));
    for (const t of taslaklar) {
      if (t.koseler.some((k) => alınan.has(k))) continue;
      const [a, b, c, d] = t.koseler.map((k) => ({ x: gözler[k].x, y: gözler[k].y })), y = ölç({ gözler: [a, b, d, c], m: t.m, n: t.n });
      if (pulPayı(gri, en, boy, y) < (bilinen(t) ? 0.5 : 0.8)) continue;
      t.koseler.forEach((k) => alınan.add(k));
      izlenen.push(y);
    }
    // Aramalar zamanın küçük bir bölümünü tutsun; elde yaprak varken daha da seyrek olsun.
    const son = performance.now();
    sıradakiArama = son + Math.max(300, (son - an) * (izlenen.length ? 5 : 1));
  }
  const ö = izlenen.map((y) => y.göze).sort((a, b) => a - b);
  return {
    dörtlüler: izlenen.map((y) => ({ köşeler: köşeler(y).map((p) => ({ x: p.x / en, y: p.y / en })), m: y.m, n: y.n })),
    göze: (ö[ö.length >> 1] ?? 0) / en, gözSayısı, arasın: izlenen.length < 4 && performance.now() > sıradakiArama,
  };
}

// ---------------------------------------------------------------- okuma

let toplayıcı = null, yapraklar = null, tür = 0;

// Çözülen öbeklerin gözelerini açar: 0 bilinmiyor, 1 kâğıt, 2 mürekkep
function gözeleriAç(y, obekler) {
  const { m, n, kunye } = y, { S, T, harita, govdeYeri, kunyeYeri } = izgara(m, n), { B, k } = kapasite(m, n, kunye.p);
  if (!y.gözeler) {
    y.gözeler = new Uint8Array(S * T);
    y.açılan = new Uint8Array(B);
    const kb = new Uint8Array(64);
    kb.set(kunyeYaz(kunye));
    kb.set(rsKodla(kb.subarray(0, 16), 48), 16);
    kunyeYeri.forEach((g, i) => { y.gözeler[g] = 1 + (kb[i >> 3] >> (i & 7) & 1); });
    const işaretler = yaprakPiksel({ S, T, gozeler: harita });       // köşe gözleri ve pullar
    for (let g = 0; g < harita.length; g++) if (harita[g]) y.gözeler[g] = 1 + işaretler[g];
    y.örtü = maske(Math.ceil(govdeYeri.length / 8));
    for (let i = 255 * B * 8; i < govdeYeri.length; i++) y.gözeler[govdeYeri[i]] = 1 + (y.örtü[i >> 3] >> (i & 7) & 1);
  }
  let yeni = false;
  for (let b = 0; b < B; b++) {
    if (!obekler[b] || y.açılan[b]) continue;
    y.açılan[b] = 1;
    yeni = true;
    const söz = new Uint8Array(255);
    söz.set(obekler[b]);
    söz.set(rsKodla(obekler[b], kunye.p), k);
    for (let i = 0; i < 255; i++) {
      const j = b + B * i, bayt = söz[i] ^ y.örtü[j];
      for (let t = 0; t < 8; t++) y.gözeler[govdeYeri[8 * j + t]] = 1 + (bayt >> t & 1);
    }
  }
  return yeni;
}

// Yaprağın fotoğraftaki hâlinin küçük, düzeltilmiş resmi: 3 × 3 gözeye bir nokta, 0 … 255 koyuluk.
function küçült(gri, en, boy, y) {
  const S = 28 * y.m + 5, T = 28 * y.n + 5, w = Math.floor(S / 3), h = Math.floor(T / 3);
  const H = izdüşüm(dikdörtgen(S, T), y.koseler), v = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let t = 0;
    for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) {
      const { x, y: yy } = uygula(H, 3 * i + a / 2 + 0.25, 3 * j + b / 2 + 0.25);
      t += gri[Math.max(0, Math.min(boy - 1, Math.round(yy))) * en + Math.max(0, Math.min(en - 1, Math.round(x)))];
    }
    v[j * w + i] = t / 36;
  }
  return { en: w, boy: h, koyu: koyult(v) };
}

// Işık ölçülerini 0 … 255 koyuluğa çevirir; en açık yer kâğıt, en karanlık yer mürekkeptir.
function koyult(v) {
  const sıralı = Float32Array.from(v).sort(), ak = sıralı[sıralı.length * 0.97 | 0], kara = sıralı[sıralı.length * 0.02 | 0];
  return Uint8Array.from(v, (p) => Math.max(0, Math.min(255, 255 * (ak - p) / Math.max(8, ak - kara))));
}

// Çözücünün bulduğu bir yaprağı biriktirir, sayfanın göstereceği hâle getirir.
function işle(y, gri, en, boy) {
  const { koseler: köşeler, m, n, kunye: künye, B } = y;
  if (!künye) return { köşeler, m, n };
  if (künye.tur !== tür) return { köşeler, m, n, no: künye.no, künye, uygun: false };
  const ad = `${künye.crc}/${künye.no}`;
  toplayıcı.ekle(y);
  let k = yapraklar.get(ad);
  if (!k) yapraklar.set(ad, k = { m, n, kunye: künye });
  if (gözeleriAç(k, y.obekler) || !k.küçük) k.küçük = küçült(gri, en, boy, y);
  return { köşeler, m, n, no: künye.no, künye, uygun: true, B, çözülen: k.açılan.reduce((a, b) => a + b, 0), gözeler: k.gözeler.slice(), küçük: k.küçük };
}

// Çözücünün üzerinde çalıştığı sayfadan, yapraklariBul'un döndüreceği yaprağı çıkarır.
function yarımYaprak({ kafes, bulgu, m, n, govde: { B, obekler, cozulen } }) {
  const [değiş, ax, ay] = bulgu.bakisim, S = 28 * m + 5, T = 28 * n + 5, S2 = 28 * kafes.m + 5, T2 = 28 * kafes.n + 5, o = [0, 0];
  const koseler = dikdörtgen(S, T).map(([x, y]) => {
    const u = (değiş ? y : x) - 0.5, v = (değiş ? x : y) - 0.5;
    _ic.kafesOku(kafes, ax ? S2 - 1 - u : u, ay ? T2 - 1 - v : v, o);
    return { x: o[0], y: o[1] };
  });
  return { koseler, m, n, kunye: bulgu.kunye, B, obekler, cozulen };
}

// canlı: hız titizlikten önemlidir, bir sonraki kare zaten gelecek. ilet: yapraklar tek tek
// çözüldükçe çağrılır; okur bilgisayarın yaprak yaprak okunduğunu görür. Veri tamamlanınca kalan
// yaprağa bakılmaz: dört yaprağın herhangi üçü yeter.
function oku(gri, en, boy, canlı, boylar, ilet) {
  const YETTİ = {};
  let süren = null, bulunan = [];
  const biri = () => {
    if (!süren) return;
    const s = süren;
    süren = null;
    try { ilet({ yapraklar: [işle(yarımYaprak(s), gri, en, boy)], ilerleme: toplayıcı.ilerleme() }); } catch { return; /* sonunda hepsi zaten bildirilecek */ }
    if (toplayıcı.bitti()) throw YETTİ;
  };
  const izle = (ad, x) => {
    if (ad === 'aile' || ad === 'ilk' || ad === 'kunyesiz') biri();
    if (ad === 'ilk') süren = x;
  };
  try { bulunan = yapraklariBul(gri, en, boy, { hizli: canlı, toplayici: toplayıcı, boylar, izle }); } catch (e) { if (e !== YETTİ) throw e; }
  return { yapraklar: bulunan.map((y) => işle(y, gri, en, boy)), ilerleme: toplayıcı.ilerleme(), veri: toplayıcı.bitti() };
}

// Bilgisayar tamamlanınca okunmamış yaprak da bilinir: matbaanın bastığı gibi yeniden dizilir.
// Başka düzende basılmış bir kâğıtsa boş döner.
function kalanlar(biçim) {
  const { kunye: k, yapraklar: l } = toplayıcı.ilerleme(), { m, n, p, göze, sol, üst } = biçim;
  const benzer = [...yapraklar.values()].some((y) => y.kunye.crc === k.crc && y.m === m && y.n === n);
  if (tür || !benzer || k.p !== p || k.D !== 3 || k.E !== 1 || l.every((y) => y.oran === 1)) return [];
  const S = 28 * m + 5, T = 28 * n + 5, w = Math.floor(S / 3), h = Math.floor(T / 3), dizi = yapraklarıDiz(toplayıcı.bitti(), biçim);
  return l.filter((y) => y.oran < 1).map(({ no, B }) => {
    const [x0, y0] = yaprakYeri(biçim, no), d = dizi[no], ışık = new Float32Array(w * h);
    const gözeler = yaprakPiksel({ S, T, gozeler: new Uint8Array(S * T) }).map((v) => v + 1);
    for (let i = 36; i < d.length; i += 3) {                       // ilk 12 damla gözlerindir
      const x = (d[i] - sol) / göze - x0, y = (d[i + 1] - üst) / göze - y0, a = Math.floor(x / 3), b = Math.floor(y / 3);
      gözeler[y * S + x] = 2;
      if (a < w && b < h) ışık[b * w + a] -= d[i + 2] ** 2;
    }
    return { m, n, no, uygun: true, B, çözülen: B, gözeler, küçük: { en: w, boy: h, koyu: koyult(ışık) } };
  });
}

let kâğıt = null, biçim = null;

self.onmessage = ({ data: d }) => {
  let yanıt = {};
  try {
    if (d.iş === 'diz') {
      ({ biçim } = d);
      kâğıt = { ...kâğıdıDiz(d.veri, biçim), üstlük: d.üstlük };
      yanıt = { çap: kâğıt.çap, adet: kâğıt.adet };
    } else if (d.iş === 'çiz') yanıt = { resim: kâğıdıÇiz(kâğıt, biçim, d.görünüş) };
    else if (d.iş === 'baştan') { toplayıcı = new Toplayici(); yapraklar = new Map(); tür = d.tür; }
    else if (d.iş === 'kalanlar') yanıt = { yapraklar: kalanlar(d.biçim) };
    else {
      const gri = griyeÇevir(d.resim, d.en, d.boy);
      yanıt = d.iş === 'izle' ? izle(gri, d.en, d.boy, d) : oku(gri, d.en, d.boy, d.canlı, d.boylar, (ara) => self.postMessage({ no: d.no, ara: true, ...ara }));
    }
  } catch (e) {
    yanıt = { hata: String(e?.stack ?? e) };
  }
  self.postMessage({ no: d.no, ...yanıt }, yanıt.resim ? [yanıt.resim.data.buffer] : []);
};
