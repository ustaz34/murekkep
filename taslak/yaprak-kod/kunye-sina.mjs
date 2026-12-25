import * as B from './benzetim.mjs'; import { _ic } from '/home/user/murekkep/js/yaprak-oku.js'; import { izgara } from '/home/user/murekkep/js/yaprak-yaz.js';
const I = _ic;
const y = B.ornekYapraklar(); const tab = B.tabaka(y, { damlaGenlesme: 0.04, titreme: 0.03 });
const merkez = [193, 293];
const sen = [
  ['12MP duz', { en: 4032, boy: 3024, olcek: 3.5, donus: 90 }, {}],
  ['12MP egik', { en: 4032, boy: 3024, olcek: 3.3, donus: 80, egimX: 25 }, { bulanik: { gauss: 1.0 }, gurultu: { atis: 0.002, okuma: 0.01 } }],
  ['12MP kivrik', { en: 4032, boy: 3024, olcek: 3.3, donus: 92, egimX: 10, yuzey: { yon: 25, genlik: 25, dalga: 700, faz: 1 } }, { bulanik: { gauss: 1.0 } }],
  ['tek 3.0 g1.4', { en: 1920, boy: 1440, olcek: 3.0, donus: 90, hedef: merkez }, { bulanik: { gauss: 1.4 } }],
  ['tek 3.5 disk2.4', { en: 1920, boy: 1440, olcek: 3.5, donus: 90, hedef: merkez }, { bulanik: { gauss: 0.6, disk: 2.4 } }],
  ['tek 3.5 har7', { en: 1920, boy: 1440, olcek: 3.5, donus: 90, hedef: merkez }, { bulanik: { gauss: 0.8, hareket: [7, 30] } }],
  ['tek egik35', { en: 4032, boy: 3024, olcek: 7, donus: 90, hedef: merkez, egimY: 35 }, { bulanik: { gauss: 2.0 } }],
  ['tek kivrik cok', { en: 2400, boy: 1900, olcek: 4, donus: 95, hedef: merkez, egimX: 10, yuzey: { yon: 70, genlik: 45, dalga: 500, faz: 0.5 } }, { bulanik: { gauss: 1.0 } }],
  ['tek ters', { en: 1600, boy: 2100, olcek: 3.6, donus: 178, hedef: merkez, egimX: 12, egimY: -10 }, { bulanik: { gauss: 1.2 }, isik: { seviye: 0.4, golge: [{ x: 0.5, y: 0.5, aci: 1, yumusak: 0.02, siddet: 0.5 }] } }],
];
for (const [ad, k, c] of sen) {
  const kam = B.kamera(tab, k), f = B.cek(tab, kam, c);
  const t0 = performance.now(); const P = I.piramitKur(f.gri, f.en, f.boy); const g = I.gozleriBul(P, 1); const t1 = performance.now();
  const ts = I.taslaklariBul(g); console.log(`${ad}: goz ${g.length} (${(t1 - t0).toFixed(0)} ms) taslak ${ts.length}`);
  const kull = new Set(); let den = 0;
  for (const t of ts) {
    if (t.koseler.some((q) => kull.has(q))) continue; if (den++ > 20) break;
    const a0 = performance.now(); const ka = I.kafesKur(P, g, t); const a1 = performance.now(); if (!ka) continue;
    const { l, dar, orta } = I.katSec(P, ka); const S2 = 28 * ka.m + 5, T2 = 28 * ka.n + 5, iz = I.piramitKur && izgara(ka.m, ka.n);
    const ham = I.ornekle(P, l, ka, S2, T2, I.ISIK_KARE); const a2 = performance.now();
    const A = I.duzle(ham, S2, T2, iz.harita); const a3 = performance.now();
    const W = 2 * (S2 + 6);
    // kör seçim
    const ornek = []; for (let i = 7; i < iz.govdeYeri.length; i += 37) ornek.push(iz.govdeYeri[i]); const oy = I.ortaYerler(ornek, S2); const z = new Float32Array(oy.length);
    const puanlar = I.suzgecAilesi().map((w, i) => { I.suz(A, W, w, oy, z); return [I.dagilim(z), i]; }).sort((p, q) => p[0] - q[0]); const a4 = performance.now();
    const son = I.yonBul(A, ka.m, ka.n, puanlar.slice(0, 6).map(([, i]) => I.suzgecAilesi()[i])); const a5 = performance.now();
    let ber = '';
    if (son) {
      t.koseler.forEach((q) => q >= 0 && kull.add(q)); const Y = y[son.kunye.no]; const [m, n] = [Y.m, Y.n]; const gz = izgara(m, n);
      const yer = Int32Array.from(gz.govdeYeri, (q) => { const [a, b] = I.cevir(son.bakisim, q % gz.S, Math.floor(q / gz.S), S2, T2); return (2 * b + 6) * W + 2 * a + 6; });
      const zz = new Float32Array(yer.length); const olc = (w) => { I.suz(A, W, w, yer, zz); let h = 0; for (let i = 0; i < zz.length; i++) if ((zz[i] > 0) !== (Y.gozeler[gz.govdeYeri[i]] === 1)) h++; return (100 * h / zz.length).toFixed(2); };
      ber = `BER ilk ${olc(son.suzgec)}`; let ww = son.suzgec;
      for (let it = 0; it < 3; it++) { I.suz(A, W, ww, yer, zz); const sec = [], he = []; for (let i = it; i < yer.length; i += 13) { sec.push(yer[i]); he.push(zz[i] > 0 ? 1 : -1); } const b0 = performance.now(); ww = I.suzgecEgit(A, W, sec, he); ber += ` > ${olc(ww)} (${(performance.now() - b0).toFixed(0)}ms)`; }
    }
    console.log(`  ${ka.m}x${ka.n} pul ${ka.bulunan}/${ka.toplam} kat ${l} dar ${dar.toFixed(2)} orta ${orta.toFixed(2)} | kafes ${(a1 - a0).toFixed(0)} ornek ${(a2 - a1).toFixed(0)} duzle ${(a3 - a2).toFixed(0)} aile ${(a4 - a3).toFixed(0)} kunye ${(a5 - a4).toFixed(0)} ms | kor ${puanlar.slice(0, 3).map(([p, i]) => i + ':' + p.toFixed(3)).join(' ')} | ${son ? `no ${son.kunye.no} hata ${son.hata} bak ${son.bakisim.join('')}` : 'KUNYE YOK'} ${ber}`);
  }
}
