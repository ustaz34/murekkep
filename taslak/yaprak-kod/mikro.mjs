const TAP = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.3) TAP.push([x, y]);
const W = 694, H = 918, A = Float32Array.from({ length: W * H }, () => Math.random() - 0.5), kay = Int32Array.from(TAP, ([x, y]) => y * W + x), w = Float32Array.from(TAP, () => Math.random() - 0.5);
const yer = Int32Array.from({ length: 146880 }, (_, i) => (6 + 2 * Math.floor(i / 336)) * W + 6 + 2 * (i % 336)); const z = new Float32Array(yer.length);
function a1() { for (let i = 0; i < z.length; i++) { const p = yer[i]; let s = 0; for (let t = 0; t < 61; t++) s += w[t] * A[p + kay[t]]; z[i] = s; } }
function a2() { for (let i = 0; i < z.length; i++) { const p = yer[i]; let s = w[60] * A[p + kay[60]]; for (let t = 0; t < 60; t += 4) s += w[t] * A[p + kay[t]] + w[t + 1] * A[p + kay[t + 1]] + w[t + 2] * A[p + kay[t + 2]] + w[t + 3] * A[p + kay[t + 3]]; z[i] = s; } }
// satır parçaları
const parca = []; { let t = 0; for (let y = -4; y <= 4; y++) { const r = TAP.filter((q) => q[1] === y).length; parca.push([t, r, y * W + TAP[t][0]]); t += r; } } const pt = Int32Array.from(parca.flat());
function a3() { for (let i = 0; i < z.length; i++) { const p = yer[i]; let s = 0; for (let k = 0; k < 27; k += 3) { let t = pt[k]; const son = t + pt[k + 1]; let q = p + pt[k + 2]; for (; t < son; t++, q++) s += w[t] * A[q]; } z[i] = s; } }
// tap dışta: her tap için bütün gözeler
function a4() { z.fill(0); for (let t = 0; t < 60; t += 4) { const w0 = w[t], w1 = w[t + 1], w2 = w[t + 2], w3 = w[t + 3], k0 = kay[t], k1 = kay[t + 1], k2 = kay[t + 2], k3 = kay[t + 3]; for (let i = 0; i < z.length; i++) { const p = yer[i]; z[i] += w0 * A[p + k0] + w1 * A[p + k1] + w2 * A[p + k2] + w3 * A[p + k3]; } } const w0 = w[60], k0 = kay[60]; for (let i = 0; i < z.length; i++) z[i] += w0 * A[yer[i] + k0]; }
const olc = (ad, f) => { let en = 1e9; for (let i = 0; i < 12; i++) { const t = process.cpuUsage(); f(); const u = process.cpuUsage(t); en = Math.min(en, (u.user + u.system) / 1000); } console.log(ad, en.toFixed(1), 'ms'); };
olc('basit', a1); olc('4lu', a2); olc('satir', a3); olc('tap dista', a4);
// LS
const K = 62, N = 7000; const F = Float64Array.from({ length: K * N }, () => Math.random() - 0.5);
function l1() { const M = new Float64Array(K * K); for (let i = 0; i < N; i++) { const o = i * K; for (let a = 0, q = 0; a < K; a++, q += K) { const u = F[o + a]; for (let b = 0; b <= a; b++) M[q + b] += u * F[o + b]; } } return M[5]; }
function l4() { const M = new Float64Array(K * K); const f = new Float64Array(4 * K); for (let i = 0; i < N; i += 4) { for (let j = 0; j < 4 * K; j++) f[j] = F[i * K + j]; for (let a = 0, q = 0; a < K; a++, q += K) { const u0 = f[a], u1 = f[a + K], u2 = f[a + 2 * K], u3 = f[a + 3 * K]; for (let b = 0, b1 = K, b2 = 2 * K, b3 = 3 * K; b <= a; b++, b1++, b2++, b3++) M[q + b] += u0 * f[b] + u1 * f[b1] + u2 * f[b2] + u3 * f[b3]; } } return M[5]; }
function l8() { const M = new Float64Array(K * K); const f = new Float64Array(8 * K); for (let i = 0; i < N; i += 8) { for (let a = 0; a < K; a++) for (let j = 0; j < 8; j++) f[a * 8 + j] = F[(i + j) * K + a]; for (let a = 0, q = 0; a < K; a++, q += K) { const o = a * 8; const u0 = f[o], u1 = f[o + 1], u2 = f[o + 2], u3 = f[o + 3], u4 = f[o + 4], u5 = f[o + 5], u6 = f[o + 6], u7 = f[o + 7]; for (let b = 0, c = 0; b <= a; b++, c += 8) M[q + b] += u0 * f[c] + u1 * f[c + 1] + u2 * f[c + 2] + u3 * f[c + 3] + u4 * f[c + 4] + u5 * f[c + 5] + u6 * f[c + 6] + u7 * f[c + 7]; } } return M[5]; }
olc('LS 1', l1); olc('LS 4', l4); olc('LS 8', l8);
