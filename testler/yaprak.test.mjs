// Yaprak biçiminin sınamaları: Reed–Solomon, kodlayıcı, fotoğraftan okuyucu, toplayıcı.
//
// Fotoğraflar burada, küçük ve belirlenimci bir benzetimle üretilir: damlalar kâğıda dökülür,
// kâğıt eğik bir kameradan görülür (dönme, yatma, kıvrılma), ışık eşit dağılmaz, mercek
// bulanıklaştırır, algılayıcı kumludur. Çok daha gerçekçi bir benzetim testler/foto/ içindedir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rsKodla, rsSendrom, rsCoz, crc32 } from '../js/gf.js';
import { kapasite, izgara, yaprakla, damlala, yaprakPiksel, kunyeSozcugu, kunyeOku, maske, GOZ, PUL } from '../js/yaprak-yaz.js';
import { yapraklariBul, Toplayici } from '../js/yaprak-oku.js';
import { kâğıdaDök } from './cekim.mjs';

/** Belirlenimci rastgele sayılar (0 … 1). */
function rastgele(tohum) {
  let a = tohum >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return r;
}

const baytlar = (uzunluk, tohum) => {
  const r = rastgele(tohum);
  return Uint8Array.from({ length: uzunluk }, () => (r() * 256) | 0);
};

// ---------------------------------------------------------------------------------------------
// Reed–Solomon ve CRC
// ---------------------------------------------------------------------------------------------

test('Reed–Solomon onarım baytları bilinen örnekle aynı', () => {
  // QR kodunun da kullandığı alan ve üreteç: "HELLO WORLD" 1-M örneği
  const veri = Uint8Array.from([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]);
  assert.deepEqual([...rsKodla(veri, 10)], [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('CRC-32 bilinen örnekle aynı', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('Reed–Solomon yanlışları ve silintileri onarır, gücünü aşanı reddeder', () => {
  const r = rastgele(11);
  for (const p of [16, 48, 56, 64]) {
    for (let deneme = 0; deneme < 60; deneme++) {
      const veri = baytlar(255 - p, 1000 * p + deneme);
      const sozcuk = new Uint8Array(255);
      sozcuk.set(veri);
      sozcuk.set(rsKodla(veri, p), 255 - p);
      const yerler = Array.from({ length: 255 }, (_, i) => i).sort(() => r() - 0.5);
      // f silinti ve e yanlış, f + 2e ≤ p
      const f = (r() * (p + 1)) | 0;
      const e = (r() * (Math.floor((p - f) / 2) + 1)) | 0;
      const bozuk = sozcuk.slice();
      for (const i of yerler.slice(0, f + e)) bozuk[i] ^= 1 + ((r() * 255) | 0);
      const S = new Uint8Array(p);
      assert.equal(rsSendrom(bozuk, p, S), f + e > 0);
      const t = rsCoz(bozuk, p, yerler.slice(0, f), S);
      assert.equal(t, e, `p ${p}, ${f} silinti, ${e} yanlış`);
      assert.deepEqual(bozuk, sozcuk);
      // Gücünü aşan bozulma: onarılmaz ya da yanlış sözcüğe dönmez
      const cok = sozcuk.slice();
      for (const i of yerler.slice(0, p / 2 + 3)) cok[i] ^= 1 + ((r() * 255) | 0);
      const kopya = cok.slice();
      const u = rsCoz(cok, p);
      assert.ok(u < 0, `p ${p}: ${p / 2 + 3} yanlış onarılmış sayıldı`);
      assert.deepEqual(cok, kopya, 'onarılamayan sözcük değiştirilmemeli');
    }
  }
});

// ---------------------------------------------------------------------------------------------
// Kodlayıcı
// ---------------------------------------------------------------------------------------------

test('kapasite belgedeki çizelgeyle aynı', () => {
  assert.deepEqual(kapasite(15, 21, 56), { S: 425, T: 593, N: 242301, C: 30223, B: 118, k: 199, yuk: 23482 });
  assert.deepEqual(kapasite(6, 8, 48), { S: 173, T: 229, N: 37118, C: 4575, B: 17, k: 207, yuk: 3519 });
  assert.equal(kapasite(12, 16, 64).yuk, 13752);
  assert.equal(kapasite(2, 2, 6).B, 1);
});

test('ızgara: işaretler, künye ve gövde yerleri', () => {
  const { S, T, N, harita, kunyeYeri, govdeYeri } = izgara(6, 8);
  let goz = 0;
  let pul = 0;
  for (const h of harita) { if (h === GOZ) goz++; if (h === PUL) pul++; }
  assert.equal(goz, 4 * 256);
  assert.equal(pul, (7 * 9 - 4) * 25);
  assert.equal(N, S * T - goz - pul);
  assert.equal(kunyeYeri.length + govdeYeri.length, N);
  // Künye biti k, k·⌊N/512⌋ numaralı veri gözesindedir
  const veriGozeleri = [];
  for (let g = 0; g < S * T; g++) if (!harita[g]) veriGozeleri.push(g);
  const q = Math.floor(N / 512);
  for (let k = 0; k < 512; k += 37) assert.equal(kunyeYeri[k], veriGozeleri[k * q]);
});

test('künye onarım baytlarıyla birlikte okunur', () => {
  const kunye = { tur: 1, no: 2, D: 3, E: 1, p: 56, uzunluk: 70000, crc: 0xdeadbeef };
  const sozcuk = kunyeSozcugu(kunye);
  assert.equal(sozcuk.length, 64);
  assert.deepEqual(kunyeOku(sozcuk), { surum: 1, ...kunye });
  for (let i = 0; i < 20; i++) sozcuk[3 * i] ^= 0x5a;
  assert.equal(rsCoz(sozcuk, 48), 20);
  assert.deepEqual(kunyeOku(sozcuk), { surum: 1, ...kunye });
  assert.equal(kunyeOku(Uint8Array.from([0x4d, 0xdc, 1, 0, 4, 3, 1, 56, 0, 0, 0, 0, 0, 0, 0, 0])), null, 'no ≥ D + E');
});

test('maske: ilk baytlar ve tam sayı kuralı', () => {
  // s = (s · 1103515245 + 12345) mod 2^31, maske baytı ⌊s / 65536⌋ mod 256
  let s = 1206n;
  const beklenen = [];
  for (let i = 0; i < 8; i++) {
    s = (s * 1103515245n + 12345n) % 2147483648n;
    beklenen.push(Number((s / 65536n) % 256n));
  }
  assert.deepEqual([...maske(8)], beklenen);
});

test('gövde: veri baytları sırayla ve maskeyle gözelerde', () => {
  const veri = baytlar(3000, 5);
  const [yaprak] = yaprakla(veri, { m: 6, n: 8, p: 48, eslik: 0 });
  const { govdeYeri } = izgara(6, 8);
  const ortu = maske(govdeYeri.length >> 3);
  for (let j = 0; j < 3000; j += 97) {
    let bayt = 0;
    for (let t = 0; t < 8; t++) bayt |= yaprak.gozeler[govdeYeri[8 * j + t]] << t;
    assert.equal(bayt ^ ortu[j], veri[j]);
  }
});

test('biçim donduruldu: kodlayıcının çıktısı değişmedi', () => {
  // Bu sayılar değişirse eski kâğıtlar okunamaz olur; biçim değişecekse sürüm artmalıdır.
  const yapraklar = yaprakla(Uint8Array.from({ length: 5000 }, (_, i) => (i * 7 + (i >> 8)) & 255), { m: 6, n: 8, p: 48, eslik: 1 });
  assert.equal(yapraklar.length, 3);
  const gozeler = new Uint8Array(yapraklar.flatMap((y) => [...y.gozeler]));
  const damlalar = damlala(yapraklar[0], { adim: 22, koyuluk: (x, y) => (x * 3 + y * 5) & 255, ox: 1000, oy: 2000 });
  const piksel = yaprakPiksel(yapraklar[2]);
  assert.deepEqual([crc32(gozeler), crc32(new Uint8Array(damlalar.buffer)), crc32(piksel)].map((x) => x.toString(16)), DONDURULMUS);
});
const DONDURULMUS = ['28bf392', '7912b141', 'a3f5657e'];

test('damlala: sıra, sayı ve tam sayı kuralları', () => {
  const [yaprak] = yaprakla(baytlar(100, 3), { m: 6, n: 8, p: 48, eslik: 0 });
  const adim = 22;
  const d = damlala(yaprak, { adim, koyuluk: () => 255, ox: 50, oy: 70 });
  const { S, T } = yaprak;
  const birler = yaprak.gozeler.reduce((a, v) => a + (v === 1), 0);
  assert.equal(d.length, 3 * (12 + 7 * 9 - 4 + birler));
  // Gözler: sol üst, sağ üst, sol alt, sağ alt; her biri siyah, beyaz, siyah
  const merkez = (x) => 50 + x * adim + (adim >> 1);
  const gozler = [[7, 7], [S - 8, 7], [7, T - 8], [S - 8, T - 8]];
  gozler.forEach(([x, y], i) => {
    const c = [15 * adim, -Math.floor((75 * adim) / 7), Math.floor((45 * adim) / 7)];
    for (let k = 0; k < 3; k++) assert.deepEqual([...d.subarray(9 * i + 3 * k, 9 * i + 3 * k + 3)], [merkez(x), 70 + y * adim + (adim >> 1), c[k]]);
  });
  // Pullar satır satır, sonra veri damlaları; koyuluk 255 → çap 31/28 göze
  assert.deepEqual([...d.subarray(36, 39)], [merkez(30), 70 + 2 * adim + (adim >> 1), 3 * adim]);
  const ilkVeri = 36 + 3 * (7 * 9 - 4);
  assert.equal(d[ilkVeri + 2], Math.floor((31 * adim) / 28));
  for (let i = ilkVeri; i + 5 < d.length; i += 3) assert.ok(d[i + 1] < d[i + 4] || (d[i + 1] === d[i + 4] && d[i] < d[i + 3]));
  assert.equal(damlala(yaprak, { adim: 28, koyuluk: () => 0 })[ilkVeri + 2], 18);
});

// ---------------------------------------------------------------------------------------------
// Ekrandaki yaprak: bir göze bir (ya da birkaç) piksel
// ---------------------------------------------------------------------------------------------

/** 1 göze = 1 piksellik resmi büyütür, döndürür, aynalar; çevresine boşluk koyar. */
function ekran(yaprak, { kat = 2, donme = 0, ayna = false, bosluk = 12 } = {}) {
  const px = yaprakPiksel(yaprak);
  const { S, T } = yaprak;
  const [w, h] = donme % 2 ? [T, S] : [S, T];
  const en = (w + 2 * bosluk) * kat;
  const boy = (h + 2 * bosluk) * kat;
  const gri = new Uint8Array(en * boy).fill(235);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [u, v] = [[x, y], [y, T - 1 - x], [S - 1 - x, T - 1 - y], [S - 1 - y, x]][donme];
      if (ayna) u = S - 1 - u;
      if (!px[v * S + u]) continue;
      for (let j = 0; j < kat; j++) gri.fill(20, ((y + bosluk) * kat + j) * en + (x + bosluk) * kat, ((y + bosluk) * kat + j) * en + (x + bosluk + 1) * kat);
    }
  }
  return { gri, en, boy };
}

test('ekrandaki yaprak her yönde okunur', () => {
  const veri = baytlar(3000, 7);
  const [yaprak] = yaprakla(veri, { m: 6, n: 8, p: 48, eslik: 0 });
  for (const [kat, donme, ayna] of [[1, 0, false], [2, 1, false], [3, 2, true], [2, 3, false]]) {
    const { gri, en, boy } = ekran(yaprak, { kat, donme, ayna });
    const sonuc = yapraklariBul(gri, en, boy);
    assert.equal(sonuc.length, 1, `kat ${kat}, dönme ${donme}`);
    assert.equal(sonuc[0].cozulen, sonuc[0].B);
    const t = new Toplayici();
    t.ekle(sonuc);
    assert.deepEqual(t.bitti(), veri);
  }
});

// ---------------------------------------------------------------------------------------------
// Fotoğraf benzetimi
// ---------------------------------------------------------------------------------------------

/**
 * Yaprakları kâğıda dizer (sutun sütunlu), damlaları dökülmüş kâğıdı döndürür: göze başına
 * K piksel, 0 mürekkep … 255 kâğıt. ara: yapraklar arasındaki boşluk (göze).
 */
function kagit(yapraklar, { K = 5, sutun = 1, ara = 27, kenar = 20, koyuluk = (x, y) => (x * 2 + y) & 255 } = {}) {
  const { S, T } = yapraklar[0];
  const satir = Math.ceil(yapraklar.length / sutun);
  const en = 2 * kenar + sutun * S + (sutun - 1) * ara;
  const boy = 2 * kenar + satir * T + (satir - 1) * ara;
  const damlalar = [];
  yapraklar.forEach((y, i) => {
    const ox = 100 * (kenar + (i % sutun) * (S + ara));
    const oy = 100 * (kenar + Math.floor(i / sutun) * (T + ara));
    const d = damlala(y, { adim: 100, ox, oy, koyuluk });
    for (let j = 0; j < d.length; j += 3) damlalar.push([d[j], d[j + 1], d[j + 2]]);
  });
  return { ...kâğıdaDök({ en: 100 * en, boy: 100 * boy, damlalar }, K), K };
}

/** Kâğıdın göze biriminde bir dairesini boyar (leke ya da silinmiş göz). */
function boya(k, x, y, r, renk) {
  const { gri, en, boy, K } = k;
  for (let j = Math.max(0, Math.floor((y - r) * K)); j < Math.min(boy, (y + r) * K); j++) {
    for (let i = Math.max(0, Math.floor((x - r) * K)); i < Math.min(en, (x + r) * K); i++) {
      if (Math.hypot(i / K - x, j / K - y) < r) gri[j * en + i] = renk(gri[j * en + i]);
    }
  }
}

/** Kalemle karalar: rastgele yürüyen kalın çizgiler, toplam boy göze cinsinden. */
function karala(k, x0, y0, x1, y1, uzunluk, kalinlik, r) {
  let x = x0 + r() * (x1 - x0);
  let y = y0 + r() * (y1 - y0);
  let yon = r() * 6.28;
  for (let s = 0; s < uzunluk; s += kalinlik / 2) {
    yon += r.gauss() * 0.15;
    x = Math.min(x1, Math.max(x0, x + (Math.cos(yon) * kalinlik) / 2));
    y = Math.min(y1, Math.max(y0, y + (Math.sin(yon) * kalinlik) / 2));
    boya(k, x, y, kalinlik / 2, () => 35);
  }
}

/**
 * Kâğıdın fotoğrafı. olcek: ortadaki piksel/göze; donme, yatma (derece); kivrim: kâğıdın
 * düzlemden sapması (göze); bulanik: Gauss σ (piksel); kum: gürültü (0 … 1 ölçeğinde);
 * isik: [genel, yatay eğim, düşey eğim, gölge]; hedef: görüntünün ortasına gelen kâğıt noktası.
 */
function fotograf(k, { en = 1600, boy = 1200, olcek = 3, donme = 0, yatma = 0, yatmaYonu = 30, kivrim = 0, bulanik = 0.8, kum = 0.02, isik = [0.8, 0.15, -0.1, 0], hedef = null, tohum = 1 } = {}) {
  const r = rastgele(tohum);
  const dr = Math.PI / 180;
  const f = 1.1 * Math.max(en, boy);
  const D = f / olcek;
  const [hx, hy] = hedef ?? [k.en / k.K / 2, k.boy / k.K / 2];
  // Kâğıt düzleminin yönü: yatmaYonu ekseni çevresinde yatma kadar eğik
  const ax = Math.cos(yatmaYonu * dr);
  const ay = Math.sin(yatmaYonu * dr);
  const c = Math.cos(yatma * dr);
  const s = Math.sin(yatma * dr);
  const dondur = ([x, y, z]) => { // Rodrigues: (ax, ay, 0) ekseni çevresinde
    const d = ax * x + ay * y;
    return [x * c + ay * z * s + (1 - c) * d * ax, y * c - ax * z * s + (1 - c) * d * ay, z * c + (ax * y - ay * x) * s];
  };
  const e1 = dondur([Math.cos(donme * dr), Math.sin(donme * dr), 0]);
  const e2 = dondur([-Math.sin(donme * dr), Math.cos(donme * dr), 0]);
  const nn = dondur([0, 0, 1]);
  const kagitEn = k.en / k.K;
  const kagitBoy = k.boy / k.K;
  const yansima = (u, v) => { // kâğıdın (u, v) noktası, iki doğrusal
    const x = u * k.K - 0.5;
    const y = v * k.K - 0.5;
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (i < 0 || j < 0 || i >= k.en - 1 || j >= k.boy - 1) return 0.25; // masa
    const a = x - i;
    const b = y - j;
    const q = j * k.en + i;
    const g = k.gri;
    return (0.08 + (0.82 * ((g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + k.en] * (1 - a) + g[q + k.en + 1] * a) * b)) / 255);
  };
  const isikta = new Float32Array(en * boy);
  for (let py = 0; py < boy; py++) {
    for (let px = 0; px < en; px++) {
      let top = 0;
      for (let alt = 0; alt < 4; alt++) {
        const dx = px + 0.25 + 0.5 * (alt & 1) - en / 2;
        const dy = py + 0.25 + 0.5 * (alt >> 1) - boy / 2;
        // Işın (dx, dy, f), düzlem: nn · X = D
        const t = D / (nn[0] * dx + nn[1] * dy + nn[2] * f);
        const X = [t * dx, t * dy, t * f - D];
        let u = hx + X[0] * e1[0] + X[1] * e1[1] + X[2] * e1[2];
        let v = hy + X[0] * e2[0] + X[1] * e2[1] + X[2] * e2[2];
        if (kivrim) { // kıvrık kâğıt: düzlemdeki yerler yavaşça kayar
          u += kivrim * Math.sin((Math.PI * v) / kagitBoy) * Math.sin((Math.PI * u) / kagitEn);
          v += 0.6 * kivrim * Math.sin((2 * Math.PI * u) / kagitEn + 1);
        }
        top += yansima(u, v);
      }
      const nx = px / en - 0.5;
      const ny = py / boy - 0.5;
      const golge = isik[3] && nx + 0.3 * ny > 0.1 ? 1 - isik[3] : 1;
      isikta[py * en + px] = (top / 4) * isik[0] * (1 + isik[1] * nx + isik[2] * ny) * golge;
    }
  }
  const b = bulanik ? bulaniklastir(isikta, en, boy, bulanik) : isikta;
  const gri = new Uint8Array(en * boy);
  for (let i = 0; i < gri.length; i++) {
    const v = Math.max(0, b[i] + kum * Math.sqrt(Math.max(0, b[i])) * r.gauss());
    gri[i] = Math.min(255, Math.round(255 * v ** (1 / 2.2)));
  }
  return { gri, en, boy };
}

function bulaniklastir(a, en, boy, sigma) {
  const r = Math.ceil(3 * sigma);
  const w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const top = w.reduce((x, y) => x + y, 0);
  const ara = new Float32Array(en * boy);
  const cikti = new Float32Array(en * boy);
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += w[i + r] * a[y * en + Math.min(en - 1, Math.max(0, x + i))];
      ara[y * en + x] = s / top;
    }
  }
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += w[i + r] * ara[Math.min(boy - 1, Math.max(0, y + i)) * en + x];
      cikti[y * en + x] = s / top;
    }
  }
  return cikti;
}

/** Fotoğraftaki yaprakları okur; tamamen çözülenlerin numaraları ve süre. */
function oku(foto, secenek) {
  const t0 = performance.now();
  const sonuc = yapraklariBul(foto.gri, foto.en, foto.boy, secenek);
  return { sonuc, tam: sonuc.filter((y) => y.kunye && y.cozulen === y.B).map((y) => y.kunye.no).sort(), ms: performance.now() - t0 };
}

const kucukVeri = baytlar(3519 * 3, 21);
const kucukler = yaprakla(kucukVeri, { m: 6, n: 8, p: 48, eslik: 1 });

test('tek yaprak: eğik, dönük, bulanık, kumlu fotoğraf', () => {
  const [yaprak] = yaprakla(baytlar(20000, 9), { m: 15, n: 21, p: 56, eslik: 0 });
  const k = kagit([yaprak]);
  const { tam } = oku(fotograf(k, { en: 1700, boy: 2000, olcek: 3.2, donme: 28, yatma: 30, bulanik: 1, kum: 0.03 }));
  assert.deepEqual(tam, [0]);
});

test('baş aşağı, kıvrık, gölgeli kâğıt', () => {
  const k = kagit([kucukler[1]]);
  const { tam } = oku(fotograf(k, { en: 800, boy: 900, olcek: 3, donme: 187, yatma: 20, yatmaYonu: 100, kivrim: 3, isik: [0.9, -0.3, 0.2, 0.45], tohum: 2 }));
  assert.deepEqual(tam, [1]);
});

test('dört yaprak bir fotoğrafta; eşlik yaprağı birini tamamlar', () => {
  const k = kagit(kucukler, { sutun: 2 });
  const foto = fotograf(k, { en: 1500, boy: 1700, olcek: 3, donme: -12, yatma: 15, tohum: 3 });
  const { sonuc, tam } = oku(foto);
  assert.deepEqual(tam, [0, 1, 2, 3]);
  const t = new Toplayici();
  t.ekle(sonuc.filter((y) => y.kunye.no !== 2));
  assert.deepEqual(t.bitti(), kucukVeri);
  assert.deepEqual(t.ilerleme().eksikler, [2]);
});

test('karalanmış, lekelenmiş, bir gözü yok edilmiş yaprak', () => {
  const k = kagit([kucukler[0]]);
  const r = rastgele(5);
  const { S, T } = kucukler[0];
  // Gövdenin yaklaşık %6'sı kalemle karalanır, bir kahve lekesi, sol alt göz kazınır
  karala(k, 20, 20, 20 + S, 20 + T, 700, 3, r);
  boya(k, 20 + 0.7 * S, 20 + 0.3 * T, 22, (v) => 0.55 * v);
  boya(k, 20 + 7.5, 20 + T - 7.5, 9, () => 255);
  const { tam } = oku(fotograf(k, { en: 1150, boy: 1050, olcek: 3.4, donme: 75, yatma: 18, tohum: 4 }));
  assert.deepEqual(tam, [0]);
});

test('göze başına 2,4 piksel, düşük karşıtlık', () => {
  const k = kagit([kucukler[3]]);
  const { tam } = oku(fotograf(k, { en: 880, boy: 900, olcek: 2.4, donme: 41, yatma: 10, bulanik: 0.7, kum: 0.015, isik: [0.35, 0.2, 0.2, 0], tohum: 6 }));
  assert.deepEqual(tam, [3]);
});

test('boş ve gürültülü resimlerde yaprak bulunmaz, çabuk biter', () => {
  const r = rastgele(8);
  for (const gri of [new Uint8Array(1920 * 1080).fill(128), Uint8Array.from({ length: 1920 * 1080 }, () => (r() * 256) | 0)]) {
    const t0 = performance.now();
    assert.deepEqual(yapraklariBul(gri, 1920, 1080, { hizli: true }), []);
    assert.ok(performance.now() - t0 < 2000);
  }
});

test('canlı görüntü için hızlı okuma', () => {
  const k = kagit([kucukler[2]]);
  const foto = fotograf(k, { en: 1280, boy: 720, olcek: 2.8, donme: 8, yatma: 12, tohum: 9 });
  const { tam } = oku(foto, { hizli: true });
  assert.deepEqual(tam, [2]);
});

// ---------------------------------------------------------------------------------------------
// Toplayıcı
// ---------------------------------------------------------------------------------------------

/** Yaprağın ekran resminden okunmuş, eksiksiz sonucu. */
function okunmus(yaprak) {
  const { gri, en, boy } = ekran(yaprak, { kat: 1 });
  const [sonuc] = yapraklariBul(gri, en, boy);
  assert.equal(sonuc.cozulen, sonuc.B);
  return sonuc;
}

test('toplayıcı: iki eşlik yaprağı iki eksiği tamamlar', () => {
  const veri = baytlar(3519 * 3 - 100, 31);
  const yapraklar = yaprakla(veri, { m: 6, n: 8, p: 48, eslik: 2 });
  const sonuclar = yapraklar.map(okunmus);
  for (const eksik of [[0, 2], [1, 4], [3, 4], [0, 1]]) {
    const t = new Toplayici();
    t.ekle(sonuclar.filter((y) => !eksik.includes(y.kunye.no)));
    assert.deepEqual(t.bitti(), veri, `eksik ${eksik}`);
  }
  const t = new Toplayici();
  t.ekle(sonuclar.slice(3));
  assert.equal(t.bitti(), null, 'üç eksik tamamlanamaz');
  assert.ok(t.ilerleme().oran < 1);
});

test('toplayıcı: yarım okunan yapraklar birleşir, bozuk veri CRC ile yakalanır', () => {
  const sonuclar = kucukler.map(okunmus);
  const yarim = (y, tek) => ({ ...y, obekler: y.obekler.map((o, b) => (b % 2 === tek ? o : null)), cozulen: y.B >> 1 });
  const t = new Toplayici();
  for (const y of sonuclar.slice(0, 3)) t.ekle(yarim(y, 0));
  assert.equal(t.bitti(), null);
  for (const y of sonuclar.slice(0, 3)) t.ekle(yarim(y, 1));
  assert.deepEqual(t.bitti(), kucukVeri);

  const bozuk = sonuclar.map((y) => ({ ...y, obekler: y.obekler.map((o) => o.slice()) }));
  bozuk[1].obekler[5][17] ^= 4;
  const t2 = new Toplayici();
  t2.ekle(bozuk);
  assert.equal(t2.bitti(), null);
});

test('toplayıcı: tek başına okunamayan iki fotoğrafın bit güvenleri toplanır', () => {
  const veri = baytlar(3000, 41);
  const [yaprak] = yaprakla(veri, { m: 6, n: 8, p: 48, eslik: 0 });
  const sonuc = okunmus(yaprak);
  const { govdeYeri } = izgara(6, 8);
  const bit = sonuc.B * 255 * 8;
  const r = rastgele(12);
  const gurultulu = () => ({
    ...sonuc,
    obekler: new Array(sonuc.B).fill(null),
    cozulen: 0,
    // Her bit ±1 + Gauss gürültüsü (σ = 0,55): yalnız başına bayt hatası %25 dolayında
    yumusak: Int8Array.from({ length: bit }, (_, i) => {
      const y = (yaprak.gozeler[govdeYeri[i]] ? 1 : -1) + 0.55 * r.gauss();
      return Math.max(-127, Math.min(127, Math.round((8 * 2 * y) / 0.3)));
    }),
  });
  const t = new Toplayici();
  assert.equal(t.ekle(gurultulu()), 0);
  assert.ok(t.ekle(gurultulu()) >= sonuc.B - 1);
  if (t.ilerleme().oran < 1) t.ekle(gurultulu());
  assert.deepEqual(t.bitti(), veri);
});
