import { rsKodla, rsCoz, rsSendrom, crc32, uretec } from '/home/user/murekkep/js/gf.js';
let s = 12345;
const r = (n) => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >>> 8) % n; };
console.log((crc32(new TextEncoder().encode('123456789')) >>> 0).toString(16), 'cbf43926');
let basarili = 0, yanlis = 0, toplam = 0, asiri = 0, asiriYanlis = 0;
const t0 = performance.now();
for (let d = 0; d < 6000; d++) {
  const p = [64, 48, 32, 10][r(4)];
  const n = p + 1 + r(255 - p);
  const v = Uint8Array.from({ length: n - p }, () => r(256));
  const c = new Uint8Array(n); c.set(v); c.set(rsKodla(v, p), n - p);
  const f = r(Math.min(p, n) + 1);
  const tmax = (p - f) >> 1;
  const t = Math.min(r(tmax + 1), n - f);
  const yer = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = r(i + 1); [yer[i], yer[j]] = [yer[j], yer[i]]; }
  const sil = yer.slice(0, f), hat = yer.slice(f, f + t);
  const b = c.slice();
  for (const y of sil) b[y] = r(256);
  for (const y of hat) b[y] ^= 1 + r(255);
  const k = rsCoz(b, p, sil);
  toplam++;
  if (k === t && b.every((x, i) => x === c[i])) basarili++; else { yanlis++; if (yanlis < 5) console.log('HATA', { p, n, f, t, k }); }
}
console.log({ toplam, basarili, yanlis, ms: performance.now() - t0 });
// kapasiteyi asan hata: -1 beklenir
for (let d = 0; d < 3000; d++) {
  const p = 64, n = 255;
  const v = Uint8Array.from({ length: n - p }, () => r(256));
  const c = new Uint8Array(n); c.set(v); c.set(rsKodla(v, p), n - p);
  const b = c.slice();
  for (let i = 0; i < 80; i++) b[r(n)] ^= 1 + r(255);
  const o = b.slice();
  const k = rsCoz(b, p, []);
  if (k === -1) { asiri++; if (!b.every((x, i) => x === o[i])) console.log('sozcuk degismis'); } else asiriYanlis++;
}
console.log({ asiri, asiriYanlis });
// hiz
{
  const p = 64, n = 255, v = Uint8Array.from({ length: n - p }, () => r(256));
  const c = new Uint8Array(n); c.set(v); c.set(rsKodla(v, p), n - p);
  let t = performance.now();
  for (let i = 0; i < 2000; i++) { const b = c.slice(); for (let j = 0; j < 25; j++) b[j * 7] ^= 5; if (rsCoz(b, p) !== 25) throw 1; }
  console.log('onarim us/sozcuk', (performance.now() - t) / 2);
  const S = new Uint8Array(64);
  t = performance.now();
  for (let i = 0; i < 5000; i++) rsSendrom(c, p, S);
  console.log('sendrom us/sozcuk', (performance.now() - t) / 5);
}
