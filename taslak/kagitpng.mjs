// damla listesini gri PNG'ye çevirir: node kagitpng.mjs … (modül olarak kullanılır)
import { png } from '/home/user/murekkep/araclar/ortak.mjs';
import { writeFileSync } from 'node:fs';
export function kâğıtPng(yol, k, dpi = 200, kes = null) {
  const s = dpi / 2540, x0 = kes ? kes[0] * s : 0, y0 = kes ? kes[1] * s : 0;
  const W = Math.round((kes ? kes[2] : k.en) * s), H = Math.round((kes ? kes[3] : k.boy) * s), g = new Float32Array(W * H).fill(1);
  for (const [x, y, ç] of k.damlalar) {
    const cx = x * s - x0, cy = y * s - y0, r = Math.abs(ç) * s / 2, v = ç < 0 ? 1 : 0;
    const a = Math.max(0, Math.floor(cx - r - 1)), b = Math.min(W - 1, Math.ceil(cx + r + 1)), c = Math.max(0, Math.floor(cy - r - 1)), d = Math.min(H - 1, Math.ceil(cy + r + 1));
    for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
      // yaklaşık örtme: kenardan uzaklık
      const u = Math.hypot(i + .5 - cx, j + .5 - cy), o = Math.max(0, Math.min(1, r - u + .5)) * Math.min(1, r * r * 3.14159);
      const p = j * W + i; g[p] = g[p] * (1 - o) + v * o;
    }
  }
  const u8 = new Uint8Array(W * H); for (let i = 0; i < u8.length; i++) u8[i] = Math.round(g[i] * 255);
  writeFileSync(yol, png(u8, W, H));
}
