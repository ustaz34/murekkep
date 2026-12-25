// Damla boyu (genlik) modellemenin kazancı: gerçek bitlerle eğitilen süzgeçlerin BER sınırı
import { yapraklar, uret, B } from './korpus.mjs'; import { yapraklariBul, _ic } from '/home/user/murekkep/js/yaprak-oku.js'; import { izgara } from '/home/user/murekkep/js/yaprak-yaz.js';
const I = _ic; const iyi = { bulanik: { gauss: 0.8 }, gurultu: { atis: 0.0006, okuma: 0.004 }, keskin: { miktar: 0.5 }, jpeg: 90 };
const resimler = { gravur: B.RESIMLER.gravur, duz: B.RESIMLER.duz, rasgele: (x, y) => ((x * 7919 + y * 104729) * 2654435761 >>> 24) };
for (const [rad, res] of Object.entries(resimler)) for (const [ad, k, c] of [['3.0/1.4', { olcek: 3 }, { gauss: 1.4 }], ['3.0/1.7', { olcek: 3 }, { gauss: 1.7 }], ['3.5/disk3', { olcek: 3.5 }, { gauss: 0.6, disk: 3 }], ['2.2/0.9', { olcek: 2.2 }, { gauss: 0.9 }]]) {
  const f = uret({ tabaka: ['g_' + rad, { resim: res, damlaGenlesme: 0.05, titreme: 0.03 }], kadraj: { bolge: 0, donus: 4, ...k }, cekim: { ...iyi, bulanik: c } });
  let sayfa = null; yapraklariBul(f.gri, f.en, f.boy, { izle: (a, s) => { if (a === 'ilk') sayfa = s; } }); if (!sayfa) { console.log(rad, ad, 'bulunamadi'); continue; }
  const s = sayfa, Y = yapraklar[s.kunye.no], g = izgara(s.m, s.n), N = s.z.length; const d = Int8Array.from(s.goze, (_, i) => Y.gozeler[g.govdeYeri[i]] === 1 ? 1 : -1);
  s.kur(); // son kafesle
  const cap = Float32Array.from({ length: N }, (_, i) => { const q = g.govdeYeri[i]; return (18 + Math.floor(17 * res(q % g.S, Math.floor(q / g.S)) / 255)) / 28; });
  const W = s.W, A = s.A, T = I.TAP, kay = T.map(([x, y]) => y * W + x); const PW = s.PW;
  const kom = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, -2], [0, 2]].map(([x, y]) => y * PW + x);
  const Pb = s.P.slice(), Pa = s.P.slice(); for (let i = 0; i < N; i++) { Pb[s.pYer[i]] = d[i]; Pa[s.pYer[i]] = d[i] > 0 ? cap[i] ** 2 : 0; } for (let i = 0; i < Pa.length; i++) if (Pa[i] === -1) Pa[i] = 0;
  const dene = (ek, hedef, karar) => { const K = 62 + ek.length, M = new Float64Array(K * K), h = new Float64Array(K), v = new Float64Array(K);
    const doldur = (i) => { const p = s.yer[i]; for (let t = 0; t < 61; t++) v[t] = A[p + kay[t]]; v[61] = 1; for (let e = 0; e < ek.length; e++) v[62 + e] = ek[e](i); };
    for (let i = 0; i < N; i += 7) { doldur(i); const t = hedef(i); for (let a = 0; a < K; a++) { h[a] += t * v[a]; for (let b = 0; b <= a; b++) M[a * K + b] += v[a] * v[b]; } } for (let a = 0; a < K; a++) M[a * K + a] += 2; I.choleskyCoz(M, h, K);
    let y = 0, n = 0; for (let i = 3; i < N; i += 7) { doldur(i); let z = 0; for (let a = 0; a < K; a++) z += h[a] * v[a]; n++; if (karar(z, i) !== (d[i] > 0)) y++; } return (100 * y / n).toFixed(2); };
  const kb = kom.map((o) => (i) => Pb[s.pYer[i] + o]), ka = kom.map((o) => (i) => Pa[s.pYer[i] + o]);
  console.log(rad.padEnd(8), ad.padEnd(10), 'temel', dene([], (i) => d[i], (z) => z > 0), '| komsu', dene(kb, (i) => d[i], (z) => z > 0), '| genlikli hedef', dene([], (i) => d[i] > 0 ? cap[i] ** 2 : 0, (z, i) => z > cap[i] ** 2 / 2), '| +genlikli komsu', dene(ka, (i) => d[i] > 0 ? cap[i] ** 2 : 0, (z, i) => z > cap[i] ** 2 / 2), '| genlikli komsu, bilinmeyen esik', dene(ka, (i) => d[i] > 0 ? cap[i] ** 2 : 0, (z) => z > 0.3), 'cozulen');
}
