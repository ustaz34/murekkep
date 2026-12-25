// Bilinen geometriyle: örnekleme + denkleştirici yapılarının BER sınırları
import * as B from './benzetim.mjs';
import { izgara } from '/home/user/murekkep/js/yaprak-yaz.js';
const y = B.ornekYapraklar();
const tab = {}; for (const ad of ['gravur','duz','koyu']) tab[ad] = B.tabaka([y[0]], { sutun: 1, kenarX: 25, kenarY: 25, resim: B.RESIMLER[ad], damlaGenlesme: 0.05, titreme: 0.03 });
const g = izgara(12, 16); const { S, T, harita } = g; const goz = y[0].gozeler;
function ornekle(f, kam, yer, P, tip) { // P alt örnek/göze ; (S*P) x (T*P); alt örnek k -> konum (k+0.5)/P  (P tek ise göze ortası dahil)
  const W = S * P, H = T * P, o = new Float32Array(W * H), { gri, en, boy } = f;
  const al = (x, y) => gri[(y < 0 ? 0 : y >= boy ? boy - 1 : y) * en + (x < 0 ? 0 : x >= en ? en - 1 : x)];
  // yavaş ama kesin: her örnek için izdüşüm
  const A = 4; // göze adımı
  const gw = Math.ceil(S / A) + 1, gh = Math.ceil(T / A) + 1, gx = new Float64Array(gw * gh), gy = new Float64Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const [a, b] = kam.izdusur(yer.x0 + i * A, yer.y0 + j * A); gx[j * gw + i] = a; gy[j * gw + i] = b; }
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const cu = P === 2 ? (u * 0.5 + 0.0) : (u + 0.5) / P, cv = P === 2 ? v * 0.5 : (v + 0.5) / P; // P=2: örnekler 0, .5 (göze kenarı, göze ortası)
    const iu = Math.floor(cu / A), iv = Math.floor(cv / A), a = cu / A - iu, b = cv / A - iv, q = iv * gw + iu;
    const x = (gx[q] * (1 - a) + gx[q + 1] * a) * (1 - b) + (gx[q + gw] * (1 - a) + gx[q + gw + 1] * a) * b - 0.5;
    const yy = (gy[q] * (1 - a) + gy[q + 1] * a) * (1 - b) + (gy[q + gw] * (1 - a) + gy[q + gw + 1] * a) * b - 0.5;
    const ix = Math.floor(x), iy = Math.floor(yy), fx = x - ix, fy = yy - iy;
    let s = 0;
    if (tip === 'dogrusal') s = (al(ix, iy) * (1 - fx) + al(ix + 1, iy) * fx) * (1 - fy) + (al(ix, iy + 1) * (1 - fx) + al(ix + 1, iy + 1) * fx) * fy;
    else {
      const w = tip === 'katmull' ? (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2]
        : (t) => [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6];
      const wx = w(fx), wy = w(fy);
      for (let j = 0; j < 4; j++) { let r = 0; for (let i = 0; i < 4; i++) r += wx[i] * al(ix - 1 + i, iy - 1 + j); s += wy[j] * r; }
    }
    o[v * W + u] = s;
  }
  return { o, W, H, P };
}
function kutu(a, W, H, r) { // yerel ortalama
  const I = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += a[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
  const o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1); o[y * W + x] = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0)); } return o;
}
function eskicoz(A, b, n) { // Cholesky
  const L = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12)); else L[i * n + j] = s / L[j * n + j]; }
  const x = Float64Array.from(b); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= L[i * n + k] * x[k]; x[i] /= L[i * n + i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k * n + i] * x[k]; x[i] /= L[i * n + i]; } return x;
}
const veriler = []; for (let y = 3; y < T - 3; y++) for (let x = 3; x < S - 3; x++) if (!harita[y * S + x]) veriler.push(y * S + x);

const senaryolar = [];
for (const [olcek, gauss] of [[3.5, 1.1], [3, 1.1], [3.5, 1.4], [3, 1.4], [3.5, 1.8], [3, 1.7], [2.5, 1.2], [2.2, 1.0], [2, 0.7]]) senaryolar.push({ olcek, bulanik: { gauss } });
senaryolar.push({ olcek: 3.5, bulanik: { gauss: 0.6, disk: 2.4 } }, { olcek: 3.5, bulanik: { gauss: 0.6, disk: 3 } }, { olcek: 3.5, bulanik: { gauss: 0.8, hareket: [5, 30] } }, { olcek: 3.5, bulanik: { gauss: 0.8, hareket: [7, 30] } }, { olcek: 3.5, bulanik: { gauss: 0.8, hareket: [7, 90] } });
const P = 2, R = 4;
function egitUygula(oz, etiket, agirlik) { // etiket(yer) -> hedef; agirlik(yer)
  const K = oz.K, A = new Float64Array(K * K), c = new Float64Array(K), f = new Float64Array(K); let top = 0;
  for (let i = 0; i < veriler.length; i += 4) { const q = agirlik(veriler[i]); if (!q) continue; oz(veriler[i], f); const t = etiket(veriler[i]); top += q; for (let a = 0; a < K; a++) { c[a] += q * t * f[a]; for (let b = 0; b <= a; b++) A[a * K + b] += q * f[a] * f[b]; } }
  for (let a = 0; a < K; a++) { A[a * K + a] += 2e-4 * top; for (let b = 0; b < a; b++) A[b * K + a] = A[a * K + b]; }
  const w = coz(A, c, K); const z = new Float32Array(S * T);
  for (let i = 0; i < veriler.length; i++) { oz(veriler[i], f); let s = 0; for (let a = 0; a < K; a++) s += w[a] * f[a]; z[veriler[i]] = s; }
  return { z, w };
}
const ber = (z) => { let h = 0; for (const v of veriler) if ((z[v] > 0) !== (goz[v] === 1)) h++; return (100 * h / veriler.length).toFixed(2); };
export function coz(A, b, n) { const L = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12)); else L[i * n + j] = s / L[j * n + j]; }
  const x = Float64Array.from(b); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= L[i * n + k] * x[k]; x[i] /= L[i * n + i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k * n + i] * x[k]; x[i] /= L[i * n + i]; } return x; }
const kom = [-1, 1, -S, S, -S - 1, -S + 1, S - 1, S + 1, -2, 2, -2 * S, 2 * S];
let genel = null; // orta bulanıklıkta gerçekle eğitilmiş genel denkleştirici
function hazirla(s, dog) {
  const en = Math.ceil(400 * s.olcek), boy = Math.ceil(510 * s.olcek), t = tab[process.argv[2] || 'gravur'];
  const kam = B.kamera(t, { en, boy, olcek: s.olcek, donus: 3, egimX: 5 });
  const f = B.cek(t, kam, { bulanik: s.bulanik, gurultu: { atis: 0.0008, okuma: 0.006 }, keskin: { miktar: 0.6 }, jpeg: 85 });
  const kare = dog ? { ...f, gri: Float32Array.from(f.gri, (v) => v * v / 255) } : f;
  const o = ornekle(kare, kam, t.yerler[0], P, 'bspline'), W = o.W, H = o.H, a = o.o;
  const ort = kutu(a, W, H, 7 * P), k2 = kutu(a.map((v) => v * v), W, H, 7 * P), sap = ort.map((m, i) => Math.sqrt(Math.max(1, k2[i] - m * m)));
  const merkez = (yer) => { const x = yer % S, y = (yer / S) | 0; return (y * P + 1) * W + x * P + 1; };
  const ofs = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dy) <= R + 0.3) ofs.push(dy * W + dx);
  const n1 = ofs.length; const guv = (i) => (i < 0 ? 0 : i >= a.length ? a.length - 1 : i);
  const oz = (yer, f) => { const m = merkez(yer), mu = ort[m], s = 1 / sap[m]; for (let i = 0; i < n1; i++) f[i] = (a[guv(m + ofs[i])] - mu) * s; f[n1] = 1; }; oz.K = n1 + 1;
  const z0 = new Float32Array(S * T); for (const v of veriler) { const m = merkez(v); z0[v] = (ort[m] - a[m]) / sap[m]; }
  const oz2 = (e) => { const q = (yer, f) => { oz(yer, f); for (let i = 0; i < kom.length; i++) f[n1 + 1 + i] = Math.tanh(2 * e[yer + kom[i]]); }; q.K = n1 + 1 + kom.length; return q; };
  return { oz, oz2, z0, W };
}
{ const { oz } = hazirla({ olcek: 3, bulanik: { gauss: 1.1 } }, true); genel = egitUygula(oz, (v) => goz[v] === 1 ? 1 : -1, () => 1).w; }
for (const s of senaryolar) {
  const { oz, oz2, z0 } = hazirla(s, true); const satir = [];
  const gercek = egitUygula(oz, (v) => goz[v] === 1 ? 1 : -1, () => 1).z;
  const zg = new Float32Array(S * T), f = new Float64Array(oz.K); for (const v of veriler) { oz(v, f); let q = 0; for (let a = 0; a < oz.K; a++) q += genel[a] * f[a]; zg[v] = q; }
  for (const [ad, bas] of [['esikten', z0], ['genelden', zg]]) {
    let z = bas; const l = [ber(z)];
    for (let it = 0; it < 6; it++) { const e = z; z = egitUygula(oz, (v) => e[v] > 0 ? 1 : -1, () => 1).z; l.push(ber(z)); }
    for (let it = 0; it < 4; it++) { const e = z; z = egitUygula(oz2(e), (v) => e[v] > 0 ? 1 : -1, () => 1).z; l.push('g' + ber(z)); }
    satir.push(ad + ' ' + l.join(' '));
  }
  console.log(s.olcek, JSON.stringify(s.bulanik), 'gercekle:', ber(gercek), '|', satir.join(' | '));
}
