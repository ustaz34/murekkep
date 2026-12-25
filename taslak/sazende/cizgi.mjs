// Hangi çizgide ne duyuluyor? node cizgi.mjs makam
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const FS = 22050, m = +process.argv[2];
const d = sistemiDerle({ ek: ['saz', 'sazende'].map((a) => join(KÖK, 'kaynak', a + '.kalem')), uygulama: 'sazende', sessiz: true });
const b = new Başsız(d); b.sesKaydı = true; const W = b.makine.sözcük, G = (a) => d.derleyici.simgeler.get(a).değer;
const dizi = (a) => { const y = (W[G(a)] >> 2) - 4; return [...W.subarray(y, y + 16)].map((x) => x / 256); };
function yin(x, i) { const S = 1024; let top = 0, ö = 1, ş = 1, bul = 0; for (let t = 1; t < 232; t++) { let f = 0; for (let j = i; j < i + S; j++) { const q = x[j] - x[j + t]; f += q * q; } top += f; const s = f * t / (top || 1); if (bul && s >= ş) { const boy = t - 1 + (ö - s) / 2 / (ö - 2 * ş + s); return 53 * Math.log2(FS / boy / 146.8324); } if (t > 23 && s < .12) bul = 1; ö = ş; ş = s; } return null; }
// temel sesin frekansı: pencereli ayrık dönüşümün tepesi
function tepe(x, f0) { const N = 8192; let en = 0, enf = 0; for (let c = -60; c <= 60; c += 1) { const w = 2 * Math.PI * f0 * 2 ** (c / 1200) / FS; let re = 0, im = 0; for (let j = 0; j < N; j++) { const y = x[2500 + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / N)); re += y * Math.cos(w * j); im += y * Math.sin(w * j); } const g = re * re + im * im; if (g > en) { en = g; enf = c; } } return enf; }
b.senaryo(`bekle 2; dokun ${m % 5 * 72 + 36} ${442 + (m / 5 | 0) * 24}; bekle 9`);
const ç = dizi('Çıkan'), n = dizi('İnen');
for (let k = 0; k < 15; k++) { b.sesler = []; b.senaryo(`bas 200 ${416 - 24 * k}; bekle 30; kaldır`); const x = b.sesler.flatMap((p) => [...p]); const p = k ? ç[k] : n[0]; const du = []; for (let i = 2700; i < 6500; i += 380) du.push(yin(x, i)); console.log(k, 'beklenen', p.toFixed(2), 'Basılan', (W[G('Basılan')] / 256).toFixed(2), 'duyulan', du.map((v) => v === null ? '-' : v.toFixed(2)).join(' '), '| 1. ve 2. titreşimin sapması (sent)', tepe(x, 146.8324 * 2 ** (p / 53)), tepe(x, 2 * 146.8324 * 2 ** (p / 53))); }
