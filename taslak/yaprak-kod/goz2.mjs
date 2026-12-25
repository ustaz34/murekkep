import { piramitKur, gozAdaylari } from './goz.mjs';
export { piramitKur, gozAdaylari };
// Işınsal doğrulama: A = birim (modül) çemberi piksele götüren simetrik 2x2 matris
const ISIN = 32, COS = [], SIN = []; for (let i = 0; i < ISIN; i++) { COS.push(Math.cos((2 * Math.PI * i) / ISIN)); SIN.push(Math.sin((2 * Math.PI * i) / ISIN)); }
const RN = 19, R0 = 0.25, DR = 0.25; // yarıçap örnekleri 0.25 .. 4.75 modül
const prof = new Float64Array(RN);
export function gozUydur(katlar, x0, y0, u0, tur = 5) {
  let a = u0, b = 0, d = u0, x = x0, y = y0, sonuc = null;
  for (let t = 0; t < tur; t++) {
    const u = Math.sqrt(Math.max(1e-6, a * d - b * b));
    let l = 0; while (l + 1 < katlar.length && u / 2 ** (l + 1) >= 3.2) l++;
    const { v, en, boy } = katlar[l], k = 1 / 2 ** l;
    const cx = (x + 0.5) * k - 0.5, cy = (y + 0.5) * k - 0.5, aa = a * k, bb = b * k, dd = d * k;
    const N = new Float64Array(15), g = new Float64Array(5), satir = []; // kenar ölçümleri
    let koyuT = 0, acikT = 0;
    for (let i = 0; i < ISIN; i++) {
      const c = COS[i], s = SIN[i], ex = aa * c + bb * s, ey = bb * c + dd * s;
      let disari = false;
      for (let r = 0; r < RN; r++) { const ro = R0 + r * DR, px = cx + ex * ro, py = cy + ey * ro, ix = Math.floor(px), iy = Math.floor(py); if (ix < 0 || iy < 0 || ix >= en - 1 || iy >= boy - 1) { disari = true; prof[r] = r ? prof[r - 1] : 0; continue; } const fx = px - ix, fy = py - iy, q = iy * en + ix; prof[r] = (v[q] * (1 - fx) + v[q + 1] * fx) * (1 - fy) + (v[q + en] * (1 - fx) + v[q + en + 1] * fx) * fy; }
      // kenarlar: 1.5 (artan), 2.5 (azalan), 3.5 (artan)
      const kenar = (lo, hi, yon) => { let en1 = 0, yer = -1; for (let r = lo; r < hi; r++) { const e = yon * (prof[r + 1] - prof[r]); if (e > en1) { en1 = e; yer = r; } } if (yer < 0) return null; let t0 = 0, t1 = 0; for (let r = Math.max(lo - 1, yer - 2); r <= Math.min(hi, yer + 2); r++) { if (r < 0 || r + 1 >= RN) continue; const e = yon * (prof[r + 1] - prof[r]); if (e > 0) { t0 += e; t1 += e * (R0 + (r + 0.5) * DR); } } return [t1 / t0, t0]; };
      const e1 = kenar(2, 8, 1), e2 = kenar(6, 12, -1), e3 = kenar(10, 16, 1);
      // r indeksleri: ρ = 0.25 + 0.25 r ; 1.5 -> 5, 2.5 -> 9, 3.5 -> 13
      satir.push([e1, e2, e3]);
      koyuT += (prof[1] + prof[2] + prof[3]) / 3; acikT += (prof[6] + prof[7] + prof[8]) / 3;
    }
    const kontrast = (acikT - koyuT) / ISIN;
    if (kontrast < 3) return null;
    // sağlam uydurma: bilinmeyen dx, dy, e, c, d
    let p = [0, 0, 0, 0, 0], ic = 0, art = 0;
    for (let tekrar = 0; tekrar < 4; tekrar++) {
      const M = new Float64Array(25), h = new Float64Array(5); ic = 0; art = 0; let aT = 0;
      for (let i = 0; i < ISIN; i++) for (let j = 0; j < 3; j++) {
        const e = satir[i][j]; if (!e) continue; const R = 1.5 + j; const c = COS[i], s = SIN[i], c2 = c * c - s * s, s2 = 2 * c * s;
        const sat = [c, s, R, R * c2, R * s2]; const kal = e[0] - R - (sat[0] * p[0] + sat[1] * p[1] + sat[2] * p[2] + sat[3] * p[3] + sat[4] * p[4]);
        const olc = tekrar === 0 ? 0.6 : 0.25; const q = (kal / olc) ** 2; const w = (q < 1 ? (1 - q) ** 2 : 0) * Math.min(1, e[1] / (0.5 * kontrast)) * (j === 2 ? 0.5 : 1);
        if (Math.abs(kal) < 0.25 && e[1] > 0.3 * kontrast) { ic += 1; art += kal * kal; }
        for (let m = 0; m < 5; m++) { h[m] += w * sat[m] * (e[0] - R); for (let n = 0; n < 5; n++) M[m * 5 + n] += w * sat[m] * sat[n]; } aT += w;
      }
      for (let m = 0; m < 5; m++) M[m * 6] += 1e-3 * aT + 1e-6;
      p = gauss(M, h, 5);
    }
    x += a * p[0] + b * p[1]; y += b * p[0] + d * p[1];
    const e11 = 1 + p[2] + p[3], e22 = 1 + p[2] - p[3], e12 = p[4];
    // A <- simetrik kısım (A·E); A·E·Eᵀ·A = yeni A²  -> karekök
    const m11 = a * e11 + b * e12, m12 = a * e12 + b * e22, m21 = b * e11 + d * e12, m22 = b * e12 + d * e22;
    const s11 = m11 * m11 + m12 * m12, s12 = m11 * m21 + m12 * m22, s22 = m21 * m21 + m22 * m22, dt = Math.sqrt(Math.max(1e-9, s11 * s22 - s12 * s12)), tt = Math.sqrt(s11 + s22 + 2 * dt);
    a = (s11 + dt) / tt; b = s12 / tt; d = (s22 + dt) / tt;
    const uy = Math.sqrt(a * d - b * b);
    if (!(uy > u0 * 0.55 && uy < u0 * 1.8) || Math.hypot(x - x0, y - y0) > 1.8 * u0) return null;
    sonuc = { x, y, a, b, d, u: uy, ic, hata: Math.sqrt(art / Math.max(1, ic)), kontrast };
  }
  return sonuc;
}
export function gauss(M, h, n) { const A = Float64Array.from(M), b = Float64Array.from(h); for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j * n + i]) > Math.abs(A[p * n + i])) p = j; if (p !== i) { for (let k = 0; k < n; k++) { const t = A[i * n + k]; A[i * n + k] = A[p * n + k]; A[p * n + k] = t; } const t = b[i]; b[i] = b[p]; b[p] = t; } const v = A[i * n + i] || 1e-12; for (let j = i + 1; j < n; j++) { const f = A[j * n + i] / v; if (!f) continue; for (let k = i; k < n; k++) A[j * n + k] -= f * A[i * n + k]; b[j] -= f * b[i]; } } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) b[i] -= A[i * n + k] * b[k]; b[i] /= A[i * n + i] || 1e-12; } return Array.from(b); }
