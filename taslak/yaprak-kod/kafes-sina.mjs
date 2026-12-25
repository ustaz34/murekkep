import * as B from './benzetim.mjs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js';
const { piramitKur, gozleriBul, taslaklariBul, kafesKur, kafesOku } = _ic;
const y = B.ornekYapraklar(); const tab = B.tabaka(y, {});
const merkez = [193, 293];
export const sen = [
  ['12MP duz', { en: 4032, boy: 3024, olcek: 3.5, donus: 90 }, {}],
  ['12MP egik', { en: 4032, boy: 3024, olcek: 3.3, donus: 80, egimX: 25 }, { bulanik: { gauss: 1.0 }, gurultu: { atis: 0.002, okuma: 0.01 } }],
  ['12MP kivrik', { en: 4032, boy: 3024, olcek: 3.3, donus: 92, egimX: 10, yuzey: { yon: 25, genlik: 25, dalga: 700, faz: 1 } }, { bulanik: { gauss: 1.0 } }],
  ['tek duz', { en: 1920, boy: 1440, olcek: 3.6, donus: 90, hedef: merkez }, {}],
  ['tek egik35', { en: 4032, boy: 3024, olcek: 7, donus: 90, hedef: merkez, egimY: 35 }, { bulanik: { gauss: 2.0 } }],
  ['tek kivrik cok', { en: 2400, boy: 1900, olcek: 4, donus: 95, hedef: merkez, egimX: 10, yuzey: { yon: 70, genlik: 45, dalga: 500, faz: 0.5 } }, { bulanik: { gauss: 1.0 } }],
  ['tek ters', { en: 1600, boy: 2000, olcek: 3.8, donus: 178, hedef: merkez, egimX: 20, egimY: -15 }, { bulanik: { gauss: 1.2 }, isik: { seviye: 0.4, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.02, siddet: 0.5 }] } }],
];
for (const [ad, k, c] of sen) {
  const kam = B.kamera(tab, k), f = B.cek(tab, kam, c);
  const t0 = performance.now(); const P = piramitKur(f.gri, f.en, f.boy); const g = gozleriBul(P, 1); const t1 = performance.now();
  const ts = taslaklariBul(g); const t2 = performance.now();
  console.log(`${ad}: goz ${g.length} (${(t1 - t0).toFixed(0)} ms), taslak ${ts.length} (${(t2 - t1).toFixed(1)} ms)`, ts.slice(0, 5).map((t) => `${t.koseler.join('/')} ${t.m}x${t.n} ${t.puan.toFixed(1)}`).join(' | '));
  const kull = new Set(); let den = 0;
  for (const t of ts) {
    if (t.koseler.some((q) => kull.has(q))) continue; if (den++ > 12) break;
    const t3 = performance.now(); const ka = kafesKur(P, g, t); const t4 = performance.now();
    if (!ka) { console.log('   red', t.koseler.join('/'), t.m, t.n, (t4 - t3).toFixed(1), 'ms'); continue; }
    t.koseler.forEach((q) => q >= 0 && kull.add(q));
    // hangi yaprak + yön? gerçek kafesle karşılaştır
    let en = null; const o = [0, 0];
    for (const [yi, Y] of tab.yerler.entries()) for (const [ters, fx, fy] of [[0, 0, 0], [0, 1, 1], [1, 1, 0], [1, 0, 1]]) {
      const Sk = ka.m * 28 + 5, Tk = ka.n * 28 + 5; let hata = [], out = 0;
      for (let v = 0; v < Y.T; v += 9) for (let u = 0; u < Y.S; u += 9) { let a = ters ? v : u, b = ters ? u : v; a = fx ? Sk - 1 - a : a; b = fy ? Tk - 1 - b : b; kafesOku(ka, a, b, o); const [px, py] = kam.izdusur(Y.x0 + u + 0.5, Y.y0 + v + 0.5); const [qx, qy] = kam.izdusur(Y.x0 + u + 1.5, Y.y0 + v + 0.5); hata.push(Math.hypot(o[0] - px + 0.5, o[1] - py + 0.5) / Math.hypot(qx - px, qy - py)); }
      hata.sort((a, b) => a - b); const r = { yi, ters, fx, ort: hata[hata.length >> 1], y95: hata[Math.floor(hata.length * 0.95)], enc: hata[hata.length - 1] }; if (!en || r.ort < en.ort) en = r;
    }
    console.log(`   yaprak ${en.yi} yon ${en.ters}${en.fx} pul ${ka.bulunan}/${ka.toplam} hata(göze) ortanca ${en.ort.toFixed(3)} %95 ${en.y95.toFixed(3)} en cok ${en.enc.toFixed(3)}  ${(t4 - t3).toFixed(1)} ms`);
  }
}
