// Yalın bir fotoğraf benzetimi: matbaadan çıkan damlaları kâğıda döker, kâğıda eğik bakar.
// Buruşuk, gölgeli, lekeli kâğıtların insafsız sınavı testler/foto/ içindedir; buradaki, zinciri
// uçtan uca koşturan sınamalar içindir.

// Damlalar → gri resim (0 mürekkep, 255 kâğıt); "ölçek" milimetre başına noktadır.
export function kâğıdaDök({ en, boy, damlalar }, ölçek) {
  const s = ölçek / 100, W = Math.round(en * s), H = Math.round(boy * s), g = new Uint8Array(W * H).fill(255);
  for (const [x, y, çap] of damlalar) {
    const cx = x * s, cy = y * s, r = Math.abs(çap) * s / 2, renk = çap < 0 ? 255 : 0;
    const x0 = Math.max(0, Math.floor(cx - r - 0.5)), x1 = Math.min(W - 1, Math.ceil(cx + r));
    const y1 = Math.min(H - 1, Math.ceil(cy + r));
    for (let j = Math.max(0, Math.floor(cy - r - 0.5)); j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const örtü = r - Math.hypot(i + 0.5 - cx, j + 0.5 - cy) + 0.5;
      if (örtü > 0) g[j * W + i] += (renk - g[j * W + i]) * Math.min(1, örtü);
    }
  }
  return { gri: g, en: W, boy: H };
}

// Kâğıdı masanın üstünde, azıcık dönük ve yatık görür; ışık bir köşeden gelir, algılayıcı kumludur.
// "kes": kâğıdın yalnızca bir bölümü ([x, y, en, boy], hepsi 0–1 arası).
export function fotoğrafla({ gri, en, boy }, { dönük = 0.04, yatık = 0.06, kum = 6, kes = [0, 0, 1, 1], tohum = 1 } = {}) {
  const [kx, ky, kw, kh] = kes, W = Math.round(en * kw * 1.08), H = Math.round(boy * kh * 1.08), f = new Uint8Array(W * H);
  const c = Math.cos(dönük), s = Math.sin(dönük), ox = en * (kx + kw / 2), oy = boy * (ky + kh / 2);
  let r = tohum >>> 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i - W / 2) / H, v = (j - H / 2) / H, z = H / (1 + yatık * v + yatık / 2 * u);
    const x = ox + (u * c - v * s) * z - 0.5, y = oy + (u * s + v * c) * z - 0.5, x0 = Math.floor(x), y0 = Math.floor(y);
    let p = 70;                                               // masa
    if (x0 >= 0 && y0 >= 0 && x0 < en - 1 && y0 < boy - 1) {
      const a = x - x0, b = y - y0, q = y0 * en + x0;
      p = 40 + 0.8 * ((gri[q] * (1 - a) + gri[q + 1] * a) * (1 - b) + (gri[q + en] * (1 - a) + gri[q + en + 1] * a) * b);
    }
    r = Math.imul(r, 1664525) + 1013904223 >>> 0;
    f[j * W + i] = Math.max(0, Math.min(255, p * (0.75 + 0.25 * i / W) + ((r >>> 24) - 128) * kum / 128));
  }
  return { gri: f, en: W, boy: H };
}
