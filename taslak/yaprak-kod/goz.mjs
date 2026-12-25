// 1. aşama taslağı: piramit + göz arama + elips uydurma
export function piramitKur(gri, en, boy) {
  const katlar = [{ v: gri, en, boy }];
  while (Math.min(en, boy) >= 40) {
    const w = en >> 1, h = boy >> 1, a = katlar[katlar.length - 1].v, b = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      let p = 2 * y * en, q = y * w;
      for (let x = 0; x < w; x++, p += 2, q++) b[q] = (a[p] + a[p + 1] + a[p + en] + a[p + en + 1] + 2) >> 2;
    }
    katlar.push({ v: b, en: w, boy: h }); en = w; boy = h;
  }
  return katlar;
}
const OLCEKLER = [[2, 4, 6, 2.0], [3, 5, 7, 2.42], [3, 6, 9, 2.9], [4, 7, 10, 3.4]];
export function gozAdaylari(katlar, { enAz = 1, esikC = 0.22, esikK = 0.16 } = {}) {
  const adaylar = [];
  for (let l = enAz; l < katlar.length; l++) {
    const { v, en, boy } = katlar[l];
    if (Math.min(en, boy) < 16) break;
    // toplam tablosu
    const I = new Uint32Array(en * boy);
    for (let y = 0, p = 0; y < boy; y++) { let s = 0; for (let x = 0; x < en; x++, p++) { s += v[p]; I[p] = s + (y ? I[p - en] : 0); } }
    const k = 2 ** l;
    for (const [a, b, c, u] of OLCEKLER) {
      const na = (2 * a + 1) ** 2, nb = (2 * b + 1) ** 2, nc = (2 * c + 1) ** 2;
      const w1 = 1 / (nb - na), w2 = 1 / (nc - nb), w0 = 1 / na;
      const A1 = a * en + a, A2 = -(a + 1) * en + a, A3 = a * en - a - 1, A4 = -(a + 1) * en - a - 1;
      const B1 = b * en + b, B2 = -(b + 1) * en + b, B3 = b * en - b - 1, B4 = -(b + 1) * en - b - 1;
      const C1 = c * en + c, C2 = -(c + 1) * en + c, C3 = c * en - c - 1, C4 = -(c + 1) * en - c - 1;
      for (let y = c + 1; y < boy - c; y += 2) for (let x = c + 1, p = y * en + x; x < en - c; x += 2, p += 2) {
        const sa = (I[p + A1] - I[p + A2] - I[p + A3] + I[p + A4]) >>> 0;
        const sb = (I[p + B1] - I[p + B2] - I[p + B3] + I[p + B4]) >>> 0;
        const W = (sb - sa) * w1; if (W - sa * w0 < esikC * W) continue;
        const sc = (I[p + C1] - I[p + C2] - I[p + C3] + I[p + C4]) >>> 0;
        const K = (sc - sb) * w2; if (W - K < esikK * W) continue;
        adaylar.push({ x: (x + 0.5) * k - 0.5, y: (y + 0.5) * k - 0.5, u: u * k, puan: Math.min(W - sa * w0, 1.3 * (W - K)) / W });
      }
    }
  }
  adaylar.sort((p, q) => q.puan - p.puan);
  const secilen = [];
  for (const a of adaylar) { let iyi = true; for (const s of secilen) { const r = 2.2 * Math.max(a.u, s.u) ; if (Math.abs(a.x - s.x) < r && Math.abs(a.y - s.y) < r) { iyi = false; break; } } if (iyi) { secilen.push(a); if (secilen.length >= 400) break; } }
  return { secilen, ham: adaylar.length };
}
