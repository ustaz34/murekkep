import { piramitKur, gozUydur } from './goz2.mjs';
export { piramitKur, gozUydur };
// Yatay ve düşey kesitlerde 1:1:3:1:1; kesitlerin ölçekleri birbirinden bağımsız
const OLC = [1.85, 2.2, 2.62, 3.1, 3.7];
// u -> kesit sınırları (yarım açık, merkez pikselinden): C: [-c,c], W: [w0,w1], K: [k0,k1], kalınlık h
const KES = OLC.map((u) => { const c = Math.max(1, Math.round(1.2 * u - 0.5)); const w0 = Math.max(c + 1, Math.round(1.75 * u)), w1 = Math.max(w0, Math.round(2.25 * u)); const k0 = Math.max(w1 + 1, Math.round(2.75 * u)), k1 = Math.max(k0, Math.round(3.25 * u)); return { u, c, w0, w1, k0, k1, h: Math.max(1, Math.round(0.62 * u - 0.3)) }; });
export { KES };
const YON = 16, YC = [], YS = []; for (let i = 0; i < YON; i++) { YC.push(Math.cos((2 * Math.PI * (i + 0.5)) / YON)); YS.push(Math.sin((2 * Math.PI * (i + 0.5)) / YON)); }
// halka sınaması: beyaz halka ile siyah halka + merkez arasında Fisher oranı
function halka(v, en, boy, x, y, ux, uy) {
  let w = 0, ww = 0, k = 0, kk = 0, c = 0, cc = 0;
  const al = (X, Y) => { const ix = Math.floor(X), iy = Math.floor(Y); if (ix < 0 || iy < 0 || ix >= en - 1 || iy >= boy - 1) return -1; const fx = X - ix, fy = Y - iy, q = iy * en + ix; return (v[q] * (1 - fx) + v[q + 1] * fx) * (1 - fy) + (v[q + en] * (1 - fx) + v[q + en + 1] * fx) * fy; };
  for (let i = 0; i < YON; i++) {
    const t = 1 / Math.sqrt((YC[i] / ux) ** 2 + (YS[i] / uy) ** 2), dx = t * YC[i], dy = t * YS[i];
    const a = al(x + 2 * dx, y + 2 * dy), b = al(x + 3 * dx, y + 3 * dy), e = al(x + 0.9 * dx, y + 0.9 * dy); if (a < 0 || b < 0) return 0;
    w += a; ww += a * a; k += b; kk += b * b; c += e; cc += e * e;
  }
  w /= YON; k /= YON; c /= YON; ww = ww / YON - w * w; kk = kk / YON - k * k; cc = cc / YON - c * c;
  const kon = w - Math.max(k, c); if (kon <= 0.04 * w) return 0;
  return kon / Math.sqrt((ww + kk + cc) / 3 + 2);
}
export function gozAdaylari3(katlar, { enAz = 1, esikH = 1.2, oran = 0.22, enAzKontrast = 0.05, enCok = 600, adimK = 2 } = {}) {
  const adaylar = [];
  for (let l = enAz; l < katlar.length; l++) {
    const { v, en, boy } = katlar[l]; if (Math.min(en, boy) < 16) break;
    const w1 = en + 1, I = new Uint32Array(w1 * (boy + 1));
    for (let y = 0, p = 0; y < boy; y++) { let s = 0; let q = (y + 1) * w1 + 1; for (let x = 0; x < en; x++, p++, q++) { s += v[p]; I[q] = s + I[q - w1]; } }
    const k = 2 ** l, kn = KES.map((z) => {
      // kutu toplamı: satır [y-h, y+h], sütun [x+a, x+b] => I köşeleri
      const kutu = (xa, xb, ya, yb) => ({ a: (yb + 1) * w1 + xb + 1, b: ya * w1 + xb + 1, c: (yb + 1) * w1 + xa, d: ya * w1 + xa, n: 1 / ((xb - xa + 1) * (yb - ya + 1)) });
      const { c, w0, w1: ww, k0, k1, h } = z;
      return { z, H: [kutu(-c, c, -h, h), kutu(-ww, -w0, -h, h), kutu(w0, ww, -h, h), kutu(-k1, -k0, -h, h), kutu(k0, k1, -h, h)], V: [kutu(-h, h, -c, c), kutu(-h, h, -ww, -w0), kutu(-h, h, w0, ww), kutu(-h, h, -k1, -k0), kutu(-h, h, k0, k1)] };
    });
    const al = (p, q) => ((I[p + q.a] - I[p + q.b] - I[p + q.c] + I[p + q.d]) >>> 0) * q.n;
    const kesit = (p, T) => { // min(W) - max(K, C)
      const C = al(p, T[0]), a = al(p, T[1]); if (a - C < enAzKontrast * a) return 0; const b = al(p, T[2]); if (b - C < enAzKontrast * b) return 0;
      const W = a < b ? a : b; const e = al(p, T[3]); if (e >= W) return 0; const f = al(p, T[4]); if (f >= W) return 0;
      const K = e > f ? e : f; const D = K > C ? K : C; const kon = (a + b) / 2 - C; const r = (W - D) / kon; return r;
    };
    for (let y = 8; y < boy - 8; y += adimK) for (let x = 8; x < en - 8; x += adimK) {
      const p = y * w1 + x; let h = 0, hu = 0;
      for (let s = 0; s < kn.length; s++) { if (x < kn[s].z.k1 || x + kn[s].z.k1 >= en) break; const r = kesit(p, kn[s].H); if (r > h) { h = r; hu = kn[s].z.u; } }
      if (h < oran) continue;
      let d = 0, du = 0;
      for (let s = 0; s < kn.length; s++) { if (y < kn[s].z.k1 || y + kn[s].z.k1 >= boy) break; const r = kesit(p, kn[s].V); if (r > d) { d = r; du = kn[s].z.u; } }
      if (d < oran) continue;
      const o = halka(v, en, boy, x - 0.5, y - 0.5, hu, du); if (o < esikH) continue;
      adaylar.push({ x: (x + 0.5) * k - 0.5, y: (y + 0.5) * k - 0.5, u: Math.sqrt(hu * du) * k, ux: hu * k, uy: du * k, puan: o });
    }
  }
  adaylar.sort((p, q) => q.puan - p.puan);
  const secilen = [];
  for (const a of adaylar) { let iyi = true; for (const s of secilen) { const r = 1.5 * Math.max(a.u, s.u); if (Math.abs(a.x - s.x) < r && Math.abs(a.y - s.y) < r && a.u < 1.8 * s.u && s.u < 1.8 * a.u) { iyi = false; break; } } if (iyi) { secilen.push(a); if (secilen.length >= enCok) break; } }
  return { secilen, ham: adaylar.length };
}
