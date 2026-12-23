// İzdüşüm: düz bir kâğıdın eğik bakıştaki hâli. Dört noktayı dört noktaya götüren dönüşüm sekiz
// sayıdır: x' = (h0·x + h1·y + h2) / (h6·x + h7·y + 1),  y' = (h3·x + h4·y + h5) / (aynı payda)

// kaynak: [[x, y] × 4], hedef: [{ x, y } × 4]
export function izdüşüm(kaynak, hedef) {
  const M = [];
  kaynak.forEach(([x, y], i) => {
    const { x: u, y: v } = hedef[i];
    M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  for (let i = 0; i < 8; i++) {
    let p = i;
    for (let j = i + 1; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    [M[i], M[p]] = [M[p], M[i]];
    for (let j = 0; j < 8; j++) {
      if (j === i) continue;
      const k = M[j][i] / M[i][i];
      for (let q = i; q < 9; q++) M[j][q] -= k * M[i][q];
    }
  }
  return M.map((s, i) => s[8] / s[i]);
}

export function uygula(H, x, y) {
  const w = H[6] * x + H[7] * y + 1;
  return { x: (H[0] * x + H[1] * y + H[2]) / w, y: (H[3] * x + H[4] * y + H[5]) / w };
}

// en × boy'luk dikdörtgenin köşeleri: sol üst, sağ üst, sağ alt, sol alt
export const dikdörtgen = (en, boy) => [[0, 0], [en, 0], [en, boy], [0, boy]];

// Aynı dönüşüm, CSS'in diliyle
export const matris = (H) => `matrix3d(${[H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].map((v) => v.toFixed(9)).join(',')})`;
