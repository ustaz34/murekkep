// Tohumdaki derleyicide hiç çağrılmayan işler: kaç bayt?
const A = process.argv[2]; const { tohumuDerle, TOHUM_YERİ } = await import(`${A}/araclar/ortak.mjs`); const { sıkıştır, KOD } = await import(`${A}/js/sikistir.js`);
const { derleyici: d } = tohumuDerle(); const S = new Int32Array(d.bellek.buffer, d.bellek.byteOffset, d.bellek.length >> 2), k0 = TOHUM_YERİ.kod >> 2, k1 = d.Kod;
const işler = d.işler.map(([ad, a, b]) => ({ ad, a, b })); const bul = (w) => işler.findIndex((i) => i.a === w);
const komutlar = (a, b) => { const r = []; for (let i = a; i <= b; i++) { const w = S[i], k = w & 255; r.push([i, k, w]); if (k === 2) i++; } return r; };
// Hangi iş hangi işin adresini anıyor (ÇAĞIR 27 ya da AL ile adres)
const anar = işler.map(({ a, b }) => { const s = new Set(); for (const [i, k, w] of komutlar(a, b)) { const t = w >>> 16, j = bul(t); if (j >= 0 && (k === 27 || k === 1)) s.add(j); } return s; });
const son = işler.at(-1).b, üst = new Set(); const içinde = new Set(işler.flatMap(({ a, b }) => Array.from({ length: b - a + 1 }, (_, i) => a + i)));
for (let i = k0; i < k1; i++) if (!içinde.has(i)) { const w = S[i], j = bul(w >>> 16); if (j >= 0) üst.add(j); }
const canlı = new Set(üst), kuyruk = [...üst]; while (kuyruk.length) for (const j of anar[kuyruk.pop()]) if (!canlı.has(j)) { canlı.add(j); kuyruk.push(j); }
const ölü = işler.filter((_, i) => !canlı.has(i)), boy = (x) => x.reduce((t, i) => t + i.b - i.a + 1, 0) * 4;
console.log(işler.length, 'iş', (k1 - k0) * 4, 'bayt; ölü', ölü.length, boy(ölü), 'bayt:', ölü.map((i) => `${i.ad} ${(i.b - i.a + 1) * 4}`).join(', '));
const kod = d.bellek.subarray(k0 * 4, k1 * 4), kalan = Buffer.concat([kod.subarray(0, 4), ...işler.filter((_, i) => canlı.has(i)).map((i) => Buffer.from(d.bellek.subarray(i.a * 4, i.b * 4 + 4))), Buffer.from(d.bellek.subarray(işler.at(-1).b * 4 + 4, k1 * 4))]);
const L = (b) => sıkıştır([{ bayt: b, tür: KOD }]).length; console.log('sıkışık', L(kod), '→', L(kalan), kalan.length);
console.log(işler.map((i, n) => `${i.ad} ${(i.b - i.a + 1) * 4}`).join(', '));
