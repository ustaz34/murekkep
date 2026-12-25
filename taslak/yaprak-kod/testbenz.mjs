// Yaprak biçiminin sınamaları: Reed–Solomon, kodlayıcı, fotoğraftan okuyucu, toplayıcı.
//
// Fotoğraflar burada, küçük ve belirlenimci bir benzetimle üretilir: damlalar kâğıda dökülür,
// kâğıt eğik bir kameradan görülür (dönme, yatma, kıvrılma), ışık eşit dağılmaz, mercek
// bulanıklaştırır, algılayıcı kumludur. Çok daha gerçekçi bir benzetim testler/foto/ içindedir.
import assert from 'node:assert/strict';
import { rsKodla, rsSendrom, rsCoz, crc32 } from '/home/user/murekkep/js/gf.js';
import { kapasite, izgara, yaprakla, damlala, yaprakPiksel, kunyeSozcugu, kunyeOku, maske, GOZ, PUL } from '/home/user/murekkep/js/yaprak-yaz.js';
import { yapraklariBul, Toplayici } from '/home/user/murekkep/js/yaprak-oku.js';
import { kâğıdaDök } from '/home/user/murekkep/testler/cekim.mjs';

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

export { rastgele, baytlar, kagit, boya, karala, fotograf, oku, ekran };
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

