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
export function coz(A, b, n) { // Cholesky
  const L = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12)); else L[i * n + j] = s / L[j * n + j]; }
  const x = Float64Array.from(b); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= L[i * n + k] * x[k]; x[i] /= L[i * n + i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k * n + i] * x[k]; x[i] /= L[i * n + i]; } return x;
}
const veriler = []; for (let y = 3; y < T - 3; y++) for (let x = 3; x < S - 3; x++) if (!harita[y * S + x]) veriler.push(y * S + x);
function degerlendir(oz, ad, sonuc) { // oz: (yer, dizi) özellik doldurur; tek yarıda eğit, ötekinde sına
  const K = oz.K, A = new Float64Array(K * K), c = new Float64Array(K), f = new Float64Array(K);
  for (let i = 0; i < veriler.length; i += 4) { oz(veriler[i], f); const t = goz[veriler[i]] ? 1 : -1; for (let a = 0; a < K; a++) { c[a] += t * f[a]; for (let b = 0; b <= a; b++) A[a * K + b] += f[a] * f[b]; } }
  for (let a = 0; a < K; a++) { A[a * K + a] += 1e-3 * veriler.length / 4 * 0.05; for (let b = 0; b < a; b++) A[b * K + a] = A[a * K + b]; }
  const w = coz(A, c, K); let h = 0, n = 0; const z = new Float32Array(S * T);
  for (let i = 0; i < veriler.length; i++) { oz(veriler[i], f); let s = 0; for (let a = 0; a < K; a++) s += w[a] * f[a]; z[veriler[i]] = s; if (i % 4 === 1 || i % 4 === 3) { n++; if ((s > 0) !== (goz[veriler[i]] === 1)) h++; } }
  sonuc[ad] = (100 * h / n).toFixed(2); return z;
}

const senaryolar = [];
for (const [olcek, gauss] of [[3.5, 1.4], [3.5, 1.8], [3, 1.4], [3, 1.7], [2.5, 1.2], [2.2, 1.0], [2, 0.7]]) senaryolar.push({ olcek, bulanik: { gauss } });
senaryolar.push({ olcek: 3.5, bulanik: { gauss: 0.6, disk: 2.4 } }, { olcek: 3.5, bulanik: { gauss: 0.6, disk: 3 } }, { olcek: 3.5, bulanik: { gauss: 0.8, hareket: [7, 30] } }, { olcek: 3.5, bulanik: { gauss: 0.8, hareket: [7, 90] } });
for (const res of (process.argv[2] || 'gravur').split(',')) for (const s of senaryolar) {
  const en = Math.ceil(400 * s.olcek), boy = Math.ceil(510 * s.olcek), t = tab[res];
  const kam = B.kamera(t, { en, boy, olcek: s.olcek, donus: 3, egimX: 5 });
  const f = B.cek(t, kam, { bulanik: s.bulanik, gurultu: { atis: 0.0008, okuma: 0.006 }, keskin: { miktar: 0.6 }, jpeg: 85 });
  const kare = { ...f, gri: Float32Array.from(f.gri, (v) => v * v / 255) };
  const yer = t.yerler[0], sonuc = {};
  for (const [P, tip, R, gor, ek] of [[2, 'bspline', 3, 0, 0], [2, 'bspline', 3, 1, 0], [2, 'bspline', 4, 0, 0], [2, 'bspline', 5, 0, 0], [2, 'bspline', 4, 0, 1], [2, 'bspline', 4, 1, 1], [3, 'bspline', 4, 0, 0], [3, 'bspline', 5, 0, 1], [3, 'bspline', 6, 0, 1], [3, 'bspline', 6, 1, 1]]) {
    const o = ornekle(gor ? kare : f, kam, yer, P, tip), W = o.W, H = o.H, a = o.o;
    const om = 1;
    const ort = kutu(a, W, H, 7 * P), k2 = kutu(a.map((v) => v * v), W, H, 7 * P), sap = ort.map((m, i) => Math.sqrt(Math.max(1, k2[i] - m * m)));
    const ek1 = ek ? [kutu(a, W, H, P), kutu(a, W, H, 2 * P), kutu(a, W, H, 4 * P)] : [];
    const merkez = (yer) => { const x = yer % S, y = (yer / S) | 0; return (y * P + om) * W + x * P + om; };
    const ofs = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dy) <= R + 0.3) ofs.push(dy * W + dx);
    const n1 = ofs.length, n2 = ek1.length;
    const guv = (i) => (i < 0 ? 0 : i >= a.length ? a.length - 1 : i);
    const oz = (yer, f) => { const m = merkez(yer), mu = ort[m], s = 1 / sap[m]; for (let i = 0; i < n1; i++) f[i] = (a[guv(m + ofs[i])] - mu) * s; f[n1] = 1; for (let i = 0; i < n2; i++) f[n1 + 1 + i] = (ek1[i][m] - mu) * s; }; oz.K = n1 + 1 + n2;
    const ad = `P${P}R${R}${gor ? 'dog' : ''}${ek ? 'ek' : ''}(${n1})`;
    const z = degerlendir(oz, ad, sonuc);
    if (ek) {
      const kom = [-1, 1, -S, S, -S - 1, -S + 1, S - 1, S + 1, -2, 2, -2 * S, 2 * S], K0 = oz.K;
      const oz2 = (kay) => { const q = (yer, f) => { oz(yer, f); for (let i = 0; i < kom.length; i++) f[K0 + i] = kay(yer + kom[i]); }; q.K = K0 + kom.length; return q; };
      let zz = z; for (let it = 0; it < 2; it++) { const e = zz; zz = degerlendir(oz2((v) => Math.tanh(2 * e[v])), `+karar${it}`, sonuc); }
      sonuc[ad] += '>' + sonuc['+karar1']; delete sonuc['+karar0']; delete sonuc['+karar1'];
    }
  }
  console.log(res, s.olcek, JSON.stringify(s.bulanik), JSON.stringify(sonuc).replaceAll('"', ''));
}
