// Çizimin sınaması: kaynak/cizim.kalem ile kaynak/yazi.kalem'in ekrana koyduğu her nokta, burada
// düz tanımıyla yazılmış ağırkanlı bir eşinin koyduğuyla karşılaştırılır. Dayandıkları sayılar
// (kaynak/sayilar.kalem) da gerçekleriyle.
//
// Eş, ekranın 184 320 noktasına tek tek bakar ve "bu nokta şeklin içinde mi?" diye sorar; sözcük,
// maske, kaydırma bilmez. Her çağrıdan sonra ekranın dışında belleğin tek baytı değişmemiş
// olmalıdır. Sayılar rastgele ama her koşuda aynıdır.
//
//   node --test testler/cizim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { Makine, DURDU, BÜTÇE } from '../js/makine.js';
import { bayta } from '../js/harfler.js';
import { KÖK, birleştir, derleYaDaHata } from '../araclar/ortak.mjs';

const EN = 360, BOY = 512, ENİNE = 48, EKRAN = 0xc0000, EKRAN_SONU = EKRAN + ENİNE * BOY, YERİM = 0x300000;
const ÖRTER = 0, EKLER = 1, SİLER = 2, TERS = 3, KİPLER = ['ÖRTER', 'EKLER', 'SİLER', 'TERS'];
const KALIN = 1, EĞİK = 2, ÇİZGİLİ = 4, BEYAZ = 8;

// ------------------------------------------------------------------ makine

const { derleyici: d, giriş } = derleYaDaHata(birleştir(['cekirdek', 'derleyici', 'sayilar', 'cizim', 'yazi', 'hurufat']
  .map((ad) => ({ yol: join(KÖK, 'kaynak', ad + '.kalem'), ad }))));
const m = new Makine(), M = m.bayt, W = m.sözcük;
M.set(d.bellek.subarray(0x4000, d.Kod * 4), 0x4000);
M.set(d.bellek.subarray(0x40000, d.Veri), 0x40000);
m.pc = giriş;
while (m.yürüt(1e7) === BÜTÇE);

const genel = (ad) => W[d.simge(ad).değer];
const koy = (ad, v) => { W[d.simge(ad).değer] = v; };

// Kalem'deki bir işi çağırır, yanıtını döndürür.
function çağır(ad, ...değerler) {
  m.f = 0; m.derinlik = 0; m.durum = BÜTÇE; m.sayaç = 0;
  m.yazmaç.fill(0x5a5a5a5a, 0, 512);
  değerler.forEach((v, i) => { m.yazmaç[i] = v; });
  m.pc = d.simge(ad).değer & 0xffff;
  while (m.sayaç < 2e8 && m.yürüt(1e6) === BÜTÇE);
  assert.equal(m.durum, DURDU, `${ad}(${değerler.join(', ')}) bitmedi`);
  return m.yazmaç[0];
}

// ------------------------------------------------------------------ rastgele sayılar

let r = 1923;
const rast = (n) => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return (r >>> 1) % n; };
const arası = (a, b) => a + rast(b - a + 1);
const seç = (d) => d[rast(d.length)];

// Çoğu ekranda, kimi kıyısında, kimi çok uzağında duran bir konum
function konum(son, uzak = 5000) {
  const n = rast(20);
  if (n < 12) return rast(son);
  if (n < 15) return arası(-40, son + 40);
  if (n < 17) return seç([-33, -32, -31, -1, 0, 1, 31, 32, 33, son - 1, son, son + 1, 383, 384]);
  return n < 19 ? arası(-700, 1200) : arası(-uzak, uzak);
}

function boyut(son) {
  const n = rast(12);
  return n < 7 ? rast(40) : n < 10 ? rast(son) : n < 11 ? arası(-5, 2) : arası(0, 6000);
}

// ------------------------------------------------------------------ eş

// 8 × 8 Bayer dizisi, tanımıyla: her adımda dört kopyası 0, 2, 3, 1 eklenerek yan yana konur.
let BAYER = [[0]];
while (BAYER.length < 8) BAYER = [[0, 2], [3, 1]].flatMap((ek) => BAYER.map((satır) => ek.flatMap((k) => satır.map((e) => 4 * e + k))));

const ekran = new Uint8Array(EN * BOY);
let kip = ÖRTER, ton = 64;

function boya(x, y, t = ton, k = kip) {
  if (x < 0 || x >= EN || y < 0 || y >= BOY) return;
  const mürekkep = BAYER[y & 7][x & 7] < t, i = y * EN + x;
  if (k === ÖRTER) ekran[i] = +mürekkep;
  else if (mürekkep) ekran[i] = k === EKLER ? 1 : k === SİLER ? 0 : 1 - ekran[i];
}

// İçinde olan her noktayı boyar.
function doldur(içinde) { for (let y = 0; y < BOY; y++) for (let x = 0; x < EN; x++) if (içinde(x, y)) boya(x, y); }

function makineninEkranı() {
  const e = new Uint8Array(EN * BOY);
  for (let y = 0; y < BOY; y++) for (let x = 0; x < EN; x++) e[y * EN + x] = M[EKRAN + y * ENİNE + (x >> 3)] >> (x & 7) & 1;
  return e;
}

// Ekranı ve eşini aynı rastgele lekelerle doldurur.
function lekele() {
  for (let i = EKRAN; i < EKRAN_SONU; i++) M[i] = rast(256);
  ekran.set(makineninEkranı());
}

const önce = new Uint8Array(M.length);

// Aynı şekli makineye ve eşine çizdirir, noktaları ve belleğin gerisini karşılaştırır.
// "yazabilir": işin ekran dışında kullandığı kendi yerleri, [baş, son] çiftleri.
function karşılaştır(anlat, iş, eş, { yazabilir = [], kenardan = false } = {}) {
  önce.set(M);
  iş(); eş();
  const şimdi = makineninEkranı();
  const i = Buffer.compare(şimdi, ekran) ? şimdi.findIndex((v, i) => v !== ekran[i]) : -1;
  if (i >= 0) {
    let kaç = 0; for (let j = 0; j < ekran.length; j++) kaç += +(şimdi[j] !== ekran[j]);
    assert.fail(`${anlat()}, ${KİPLER[kip]}, ton ${ton}: ${kaç} nokta ayrı, ilki (${i % EN}, ${i / EN | 0})`);
  }
  if (!kenardan) for (let y = 0; y < BOY; y++) for (let x = EN / 8; x < ENİNE; x++) assert.equal(M[EKRAN + y * ENİNE + x], önce[EKRAN + y * ENİNE + x], `${anlat()}: görünmeyen sütunlara taştı`);
  önce.set(M.subarray(EKRAN, EKRAN_SONU), EKRAN);
  for (const [a, b] of yazabilir) önce.set(M.subarray(a, b), a);
  if (Buffer.compare(M, önce)) assert.fail(`${anlat()}: ekranın dışına, 0x${M.findIndex((b, i) => b !== önce[i]).toString(16)} adresine yazdı`);
}

function kipVeTon() {
  kip = rast(4); ton = seç([64, 64, 64, 0, rast(65), rast(65)]);
  koy('Kip', kip); çağır('ton', ton);
}

// n rastgele deneme. "üret" { ad, d (değerler), içinde ya da eş } döndürür.
function dene(n, üret, seçenek) {
  for (let i = 0; i < n; i++) {
    if (i % 12 === 0) lekele();
    kipVeTon();
    const { ad, d, içinde, eş } = üret();
    karşılaştır(() => `${ad}(${d.join(', ')})`, () => çağır(ad, ...d), eş ?? (() => doldur(içinde)), seçenek);
  }
}

// ------------------------------------------------------------------ şekiller

test('tonlar: 65 basamaklı Bayer deseni', () => {
  for (ton = 0; ton <= 64; ton++) {
    kip = ÖRTER; koy('Kip', kip); çağır('ton', ton);
    karşılaştır(() => 'kutu', () => çağır('kutu', 0, 0, EN, BOY), () => doldur(() => true));
  }
  assert.equal(new Set(BAYER.flat()).size, 64);
});

test('yatay', () => dene(300, () => {
  const x0 = konum(EN), x1 = rast(3) ? x0 + boyut(EN) : konum(EN), y = konum(BOY, 1e6);
  return { ad: 'yatay', d: [x0, x1, y], içinde: (x, Y) => Y === y && x >= x0 && x < x1 };
}));

test('yatay: sözcük sınırlarında her uzunluk', () => {
  kip = TERS; koy('Kip', kip); ton = 64; çağır('ton', ton); lekele();
  for (const x0 of [0, 1, 31, 32, 33, 63, 64]) for (const x1 of [x0, x0 + 1, 31, 32, 33, 63, 64, 65, 96, 352, 353, 359, 360, 361, 384]) {
    karşılaştır(() => `yatay(${x0}, ${x1})`, () => { for (let y = 0; y < 8; y++) çağır('yatay', x0, x1, y); }, () => doldur((x, y) => y < 8 && x >= x0 && x < x1));
  }
});

test('kutu', () => dene(150, () => {
  const [x, y, g, b] = [konum(EN), konum(BOY), boyut(EN), boyut(BOY)];
  return { ad: 'kutu', d: [x, y, g, b], içinde: (X, Y) => X >= x && X < x + g && Y >= y && Y < y + b };
}));

test('çerçeve', () => dene(100, () => {
  const [x, y, g, b] = [konum(EN), konum(BOY), 2 + rast(rast(2) ? 60 : 500), 2 + rast(rast(2) ? 60 : 700)];
  const kutuda = (X, Y, p) => X >= x + p && X < x + g - p && Y >= y + p && Y < y + b - p;
  return { ad: 'çerçeve', d: [x, y, g, b], içinde: (X, Y) => kutuda(X, Y, 0) && !kutuda(X, Y, 1) };
}));

test('nokta', () => dene(200, () => {
  const [x, y] = [konum(EN, 1e9), konum(BOY, 1e9)];
  return { ad: 'nokta', d: [x, y], eş: () => boya(x, y) };
}));

test('ince_nokta', () => dene(100, () => {
  const [x0, x1, y] = [konum(EN), konum(EN), konum(BOY)];
  return { ad: 'ince_nokta', d: [x0, x1, y], içinde: (x, Y) => Y === y && x >= x0 && x < x1 && x % 4 === 0 };
}));

test('çizgi', () => dene(250, () => {
  const [x0, y0] = [konum(EN, 2000), konum(BOY, 2000)], [x1, y1] = rast(4) ? [konum(EN, 2000), konum(BOY, 2000)] : [x0 + arası(-9, 9), y0 + arası(-9, 9)];
  return { ad: 'çizgi', d: [x0, y0, x1, y1], eş: () => {
    // Uzun ekseninde birer birer yürür; öteki eksende en yakın noktayı seçer (tam yarıdaysa ileridekini).
    const [dx, dy] = [Math.abs(x1 - x0), Math.abs(y1 - y0)], n = Math.max(dx, dy), [sx, sy] = [Math.sign(x1 - x0), Math.sign(y1 - y0)];
    for (let i = 0; i <= n; i++) boya(x0 + sx * (n === dx ? i : Math.floor((2 * i * dx + n) / (2 * n))), y0 + sy * (n === dy ? i : Math.floor((2 * i * dy + n) / (2 * n))));
  } };
}));

test('çok uzun çizgi: ekranda kalan parçası gerçek doğrudan en çok birkaç nokta sapar', () => {
  kip = EKLER; koy('Kip', kip); çağır('ton', 64);
  let görünen = 0;
  for (let i = 0; i < 150; i++) {
    const [uzak, sapma] = seç([[8000, 1.5], [100000, 2.5], [8e8, 5.5]]), uç = () => [arası(-uzak, uzak), arası(-uzak, uzak)];
    const ekranda = [rast(EN), rast(BOY)], [x0, y0] = uç(), k = 0.2 + rast(1000) / 1000;
    const [x1, y1] = i % 3 ? [ekranda[0] - x0 * k | 0, ekranda[1] - y0 * k | 0] : uç();             // çoğu ekrandan geçsin
    M.fill(0, EKRAN, EKRAN_SONU); çağır('çizgi', x0, y0, x1, y1);
    const e = makineninEkranı(), yatık = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    // uzun eksendeki her adımda gerçek yerin iki yanında bir nokta olmalı, uzağında olmamalı
    for (let a = 0; a < (yatık ? EN : BOY); a++) {
      const [b0, b1, c0, c1] = yatık ? [x0, x1, y0, y1] : [y0, y1, x0, x1], son = yatık ? BOY : EN;
      const içinde = a >= Math.min(b0, b1) && a <= Math.max(b0, b1), yer = c0 + (a - b0) * (c1 - c0) / (b1 - b0);
      let kaç = 0;
      for (let c = 0; c < son; c++) {
        if (!e[yatık ? c * EN + a : a * EN + c]) continue;
        kaç++;
        assert.ok(içinde && Math.abs(c - yer) <= sapma, `çizgi(${[x0, y0, x1, y1]}): ${[a, c]} yerinde değil, doğrusu ${yer}`);
      }
      if (içinde && yer > sapma && yer < son - 1 - sapma) { görünen++; assert.ok(kaç, `çizgi(${[x0, y0, x1, y1]}): ${a} boş`); }
    }
  }
  assert.ok(görünen > 5000);
});

test('elips ve daire', () => dene(150, () => {
  const [x, y] = [konum(EN), konum(BOY)], rx = rast(rast(2) ? 30 : 400), ry = 1 + rast(rast(2) ? 30 : 400), daire = !rast(3);
  // Bir satırdaki yarı genişlik: rx · √(ry² − i²) / ry, karekökün 16'da birine kadar alınmış hâliyle
  const yarı = (i) => Math.floor((daire ? ry : rx) * Math.floor(16 * Math.sqrt(ry * ry - i * i)) / (16 * ry));
  for (let i = -ry; i <= ry; i++) assert.ok(Math.abs(yarı(i) - (daire ? ry : rx) * Math.sqrt(1 - i * i / ry / ry)) <= 1 + rx / ry / 16);
  return { ad: daire ? 'daire' : 'elips', d: daire ? [x, y, ry] : [x, y, rx, ry], içinde: (X, Y) => Math.abs(Y - y) <= ry && Math.abs(X - x) <= yarı(Y - y) };
}));

test('çember', () => {
  dene(100, () => {
    const [x, y] = [konum(EN), konum(BOY)], R = 1 + rast(rast(2) ? 20 : 400);
    return { ad: 'çember', d: [x, y, R], eş: () => {
      const noktalar = new Set();
      for (let b = 0, a = R; b <= a; b++) {         // sekizde birinde, her b için (a − ½)² + b² < R² olan en büyük a
        while (a && a * a - a + b * b >= R * R) a--;
        if (b <= a) for (const [i, j] of [[a, b], [b, a]]) for (const s of [1, -1]) for (const t of [1, -1]) noktalar.add(`${x + s * i} ${y + t * j}`);
      }
      for (const n of noktalar) boya(...n.split(' ').map(Number));
    } };
  });
});

const çokgenYeri = (p) => { p.flat().forEach((v, i) => { W[(YERİM >> 2) + i] = v; }); return YERİM; };

test('çokgen', () => dene(200, () => {
  const n = 3 + rast(rast(3) ? 4 : 30), p = Array.from({ length: n }, () => [konum(EN, 3000), konum(BOY, 3000)]);
  // Nokta, solunda tek sayıda kenar varsa içeridedir. Kenar o satırda tam olarak nerede?
  const kenarlar = p.map((b, i) => [p.at(i - 1), b]).map(([a, b]) => a[1] < b[1] ? [a, b] : [b, a]);
  const solunda = kenarlar.map(([a, b]) => (y) => a[1] <= y && y < b[1] ? a[0] + Math.trunc((y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) : null);
  let satır = -1, x = [];
  const içinde = (X, Y) => {
    if (Y !== satır) { satır = Y; x = solunda.map((f) => f(Y)).filter((v) => v !== null); }
    let tek = false; for (const v of x) if (v <= X) tek = !tek;
    return tek;
  };
  return { ad: 'çokgen', d: [çokgenYeri(p), n], içinde };
}, { yazabilir: [[genel('Kesişim'), genel('Kesişim') + 256]] }));

test('çokgen: komşu iki çokgen arasında boşluk da üst üste binme de olmaz', () => {
  koy('Kip', TERS); çağır('ton', 64);
  for (let i = 0; i < 60; i++) {
    // köşeleri sırayla dört yanda duran bir dörtgen, a–c köşegeninden ikiye bölünür
    const [a, b, c, e] = [[rast(120), rast(170)], [240 + rast(120), rast(170)], [240 + rast(120), 340 + rast(172)], [rast(120), 340 + rast(172)]];
    const bir = i & 1 ? [a, b, c] : [c, b, a], iki = i & 2 ? [a, c, e] : [e, c, a];      // ortak kenar iki yönde de geçilsin
    const boyalı = (p) => { M.fill(0, EKRAN, EKRAN_SONU); çağır('çokgen', çokgenYeri(p), p.length); return makineninEkranı(); };
    const [u, v, hepsi] = [bir, iki, [a, b, c, e]].map(boyalı);
    let üst = 0, fark = 0;
    for (let j = 0; j < u.length; j++) { üst += u[j] & v[j]; fark += u[j] ^ v[j] ^ hepsi[j]; }
    assert.deepEqual([üst, fark], [0, 0], `${JSON.stringify([bir, iki])}: ${üst} nokta iki kez, ${fark} nokta eksik ya da fazla`);
  }
});

test('damga', () => {
  const enine = 52, resim = YERİM + 0x1000;
  for (let i = 0; i < enine * 600; i++) M[resim + i] = rast(3) ? rast(256) : 0;
  dene(250, () => {
    const [x, y, g, b] = [konum(EN), konum(BOY), Math.min(416, boyut(416)), Math.min(600, boyut(600))], t = 4 * arası(Math.max(1, Math.ceil(g / 32)), 13);
    return { ad: 'damga', d: [resim, t, x, y, g, b], eş: () => {          // yalnız resmin mürekkebi basılır, düz tonla
      for (let j = 0; j < b; j++) for (let i = 0; i < g; i++) if (M[resim + j * t + (i >> 3)] >> (i & 7) & 1) boya(x + i, y + j, 64);
    } };
  }, { kenardan: true });
});

test('ters_çevir, sil', () => {
  dene(60, () => {
    const [x, y, g, b] = [konum(EN), konum(BOY), boyut(EN), boyut(BOY)];
    return { ad: 'ters_çevir', d: [x, y, g, b], eş: () => { for (let Y = Math.max(0, y); Y < Math.min(BOY, y + b); Y++) for (let X = Math.max(0, x); X < Math.min(EN, x + g); X++) boya(X, Y, 64, TERS); } };
  });
  lekele(); çağır('sil');
  assert.ok(M.subarray(EKRAN, EKRAN_SONU).every((b) => b === 0));
});

test('Hedef başka bir yer olunca ekrana dokunulmaz', () => {
  const ARKA = EKRAN + ENİNE * BOY;
  lekele(); kip = ÖRTER; koy('Kip', kip); çağır('ton', 32); koy('Hedef', ARKA);
  const önce = M.slice(EKRAN, EKRAN_SONU);
  çağır('kutu', -5, -5, 1000, 1000); çağır('çizgi', 0, 0, 359, 511); çağır('daire', 100, 100, 50); çağır('harf_bas', 65, 0, 0);
  assert.equal(Buffer.compare(önce, M.slice(EKRAN, EKRAN_SONU)), 0);
  assert.equal(M[ARKA + 511 * ENİNE] !== 0 || M[ARKA + 510 * ENİNE] !== 0, true);
  koy('Hedef', EKRAN); M.fill(0, ARKA, ARKA + ENİNE * BOY);
});

test('çok uzaktaki şekiller bekletmez, makineyi kilitlemez', () => {
  kip = ÖRTER; koy('Kip', kip); çağır('ton', 64);
  const B = 2 ** 30 - 1;
  for (const [ad, ...v] of [['yatay', -B, B, 5], ['yatay', B, -B, 5], ['nokta', B, 5], ['nokta', 5, -B],
    ['kutu', -B, -B, 2 * B, 2 * B], ['kutu', 5, B, 5, 5], ['kutu', 5, 5, 5, B], ['çerçeve', -B, 10, 2 * B, B], ['ters_çevir', -B, -B, 2 * B, 2 * B],
    ['çizgi', -B, -B, -5, B], ['çizgi', -B, 100, B, 101], ['çizgi', 5, 5, 10, B], ['çizgi', B, -B, -B, B - 3],
    ['daire', 100, 100, 5000], ['elips', 100, -3000, 20, 2900]]) {
    çağır(ad, ...v);
    assert.ok(m.sayaç < 1.5e6, `${ad}(${v.join(', ')}): ${m.sayaç} komut`);
  }
});

// ------------------------------------------------------------------ sayılar

const büyüklük = () => { const v = rast(2 ** 31) | 0; return (rast(2) ? v : -v) >> rast(31); };         // her büyüklükten sayı
const UÇLAR = [0, 1, 2, 3, 100, 32767, 32768, 32769, 65535, 65536, 65537, 2 ** 30, 2 ** 31 - 1].flatMap((v) => [v, -v]);

test('kesirli bölme: (a << 16) / b, sıfıra doğru kesilir; 0\'a bölüm 0', () => {
  const dene = (a, b) => assert.equal(çağır('kesir_böl', a, b), b ? Number(BigInt.asIntN(32, (BigInt(a) << 16n) / BigInt(b))) : 0, `${a} /. ${b}`);
  for (const a of UÇLAR) for (const b of UÇLAR) dene(a, b);
  for (let i = 0; i < 5000; i++) dene(büyüklük(), büyüklük());
});

test('karekök: tam kısmı; eksi sayınınki 0', () => {
  for (const n of [...UÇLAR, -(2 ** 31), 46340 ** 2, 46340 ** 2 - 1, ...Array.from({ length: 3000 }, büyüklük)]) assert.equal(çağır('karekök', n), Math.floor(Math.sqrt(Math.max(0, n))), `karekök(${n})`);
});

test('sin, kos, açı', () => {
  const tur = (a) => (a % 4096 + 6144) % 4096 - 2048;
  for (let a = -4200; a < 8400; a += 7) for (const [ad, f] of [['sin', Math.sin], ['kos', Math.cos]]) assert.ok(Math.abs(çağır(ad, a) / 65536 - f(a * Math.PI / 2048)) < 5e-5, `${ad}(${a})`);
  for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1], [5, 5], [-7, 7], [-1, -1], [9, -9]]) assert.equal(çağır('açı', x, y), Math.atan2(y, x) / Math.PI * 2048 & 4095);
  for (let i = 0; i < 5000; i++) {
    const [x, y] = rast(2) ? [büyüklük(), büyüklük()] : [arası(-400, 400), arası(-400, 400)];
    if (x || y) assert.ok(Math.abs(tur(çağır('açı', x, y) - Math.atan2(y, x) / Math.PI * 2048)) <= 2.1, `açı(${x}, ${y})`);
  }
  assert.equal(çağır('açı', 0, 0), 0);
});

// ------------------------------------------------------------------ yazı

const hurufatlar = ['Defter', 'Daktilo'].map(genel);

// x sütununa basılan harfin noktaları: [sütun, satır] çiftleri. Eğik harfin üst satırları üç nokta
// sağa kayar; harf bunun için bir nokta soldan başlar, ama satırın en solunda başlayacak yer yoktur.
function* harfinNoktaları(hurufat, h, stil, x) {
  for (let i = 0; i < W[(hurufat >> 2) + 4160]; i++) for (let s = 0; s < 32; s++) {
    if (!(W[(hurufat >> 2) + h * 16 + i] >> s & 1)) continue;
    const X = x + s + (stil & EĞİK ? (i < 5) + (i < 9) + (i < 12) - +(x > 0) : 0);
    yield [X, i];
    if (stil & KALIN) yield [X + 1, i];
  }
}
const harfEni = (hurufat, h, stil) => M[hurufat + 16384 + h] + (stil & KALIN);

test('harflerin mürekkebi 16 noktayı aşmaz', () => {      // harf_bas buna güvenir
  for (const f of hurufatlar) for (let h = 0; h < 256; h++) {
    for (const [x] of harfinNoktaları(f, h, 0, 0)) assert.ok(x < 16);
  }
});

test('harf_bas', () => dene(600, () => {
  const f = seç(hurufatlar), h = rast(256), stil = rast(16) & ~ÇİZGİLİ;
  const x = seç([rast(EN + 1), rast(3), EN - rast(20)]), y = seç([konum(BOY), rast(3), -rast(20), BOY - rast(20)]);
  çağır('yazı', f, stil);
  return { ad: 'harf_bas', d: [h, x, y], eş: () => {
    for (const [X, i] of harfinNoktaları(f, h, stil, x)) if (X < EN && y + i >= 0 && y + i < BOY) ekran[(y + i) * EN + X] = stil & BEYAZ ? 0 : 1;
  } };
}, { kenardan: true }));

test('sayıların yazılışı', () => {
  const yer = YERİM + 0x30000;
  const yazdır = (ad, n) => { koy('Tampon', yer); çağır(ad, n); const son = genel('Tampon'); koy('Tampon', 0); return String.fromCharCode(...M.subarray(yer, son)); };
  const roma = (n) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [d, h]) => { while (n >= d) { s += h; n -= d; } return s; }, '');
  for (const n of [...UÇLAR, -(2 ** 31), 9, 10, 11, 99, 100, 101, -327, -328, ...Array.from({ length: 1000 }, büyüklük)]) {
    assert.equal(yazdır('yaz_sayı', n), String(n));
    assert.equal(yazdır('yaz_onaltılık', n), (n >>> 0).toString(16));
    const yüzde = Math.floor((Math.abs(n) + 328) * 100 / 65536);     // en yakın yüzde bire
    assert.equal(yazdır('yaz_kesir', n), `${n < 0 && yüzde ? '-' : ''}${Math.floor(yüzde / 100)},${String(yüzde % 100).padStart(2, '0')}`);
  }
  for (let n = 0; n < 60; n++) assert.equal(yazdır('yaz_roma', n), roma(n));
});

test('yaz_metin: satır sonu, kaydırma, altı çizili', () => {
  const metin = YERİM + 0x20000;
  for (let i = 0; i < 40; i++) {
    lekele(); kip = ÖRTER; koy('Kip', kip); ton = 64; çağır('ton', 64);
    const f = seç(hurufatlar), stil = rast(8), aralık = W[(f >> 2) + 4160];
    const [sol, üst] = [rast(100), rast(200)], [sağ, alt] = [arası(sol + 40, EN), arası(üst + 40, BOY)];
    const s = Array.from({ length: rast(400) }, () => seç([...'aeiklmrn  ıİğŞWM.,', '\n'])).join('');
    çağır('yazı', f, stil); koy('Sol', sol); koy('Sağ', sağ); koy('Üst', üst); koy('Alt', alt); koy('X', sol); koy('Y', üst);
    M.set([...bayta(s), 0], metin);
    let [x, y] = [sol, üst];
    karşılaştır(() => `yaz_metin(${JSON.stringify(s)}) (${[sol, üst, sağ, alt]}) stil ${stil}`, () => çağır('yaz_metin', metin), () => {
      for (const h of bayta(s)) {
        if (h === 10) { x = sol; y += aralık; continue; }
        const g = harfEni(f, h, stil);
        if (x + g > sağ) { x = sol; y += aralık; }
        for (; y + aralık > alt; y--) for (let Y = üst; Y < alt; Y++) for (let X = 0; X < EN; X++) ekran[Y * EN + X] = Y === alt - 1 ? 0 : ekran[(Y + 1) * EN + X];
        for (const [X, i] of harfinNoktaları(f, h, stil, x)) if (X < EN && y + i < BOY) ekran[(y + i) * EN + X] = 1;
        if (stil & ÇİZGİLİ) for (let X = x; X < x + g; X++) boya(X, y + 13);
        x += g;
      }
    }, { kenardan: true, yazabilir: [[d.simge('X').değer * 4, d.simge('X').değer * 4 + 4], [d.simge('Y').değer * 4, d.simge('Y').değer * 4 + 4]] });
    assert.deepEqual([genel('X'), genel('Y')], [x, y]);
  }
});
