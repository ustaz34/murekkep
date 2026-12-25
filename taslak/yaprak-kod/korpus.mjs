// Sınama fotoğrafları: üret, diske yaz, oku
import * as B from './benzetim.mjs'; import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
export const yapraklar = B.ornekYapraklar();
const tabOn = new Map();
export function tabaka(ad, s) { if (!tabOn.has(ad)) tabOn.set(ad, B.tabaka(s?.tek != null ? [yapraklar[s.tek]] : yapraklar, s?.tek != null ? { sutun: 1, kenarX: 25, kenarY: 25, ...s } : s)); return tabOn.get(ad); }
/** Bölgeyi (yaprak no ya da 'a4') kadraja sığdıran kamera. olcek: ortadaki px/göze; en,boy verilirse ölçek bulunur. */
export function kadraj(t, { bolge = 0, olcek = null, en = 0, boy = 0, kenar = 0.03, odak = 0.75, ...ac }) {
  const b = bolge === 'a4' ? { x0: 0, y0: 0, S: t.EN, T: t.BOY } : bolge === 'dort' ? { x0: t.yerler[0].x0, y0: t.yerler[0].y0, S: t.yerler.at(-1).x0 + t.yerler.at(-1).S - t.yerler[0].x0, T: t.yerler.at(-1).y0 + t.yerler.at(-1).T - t.yerler[0].y0 } : t.yerler[bolge];
  const cevre = []; for (let i = 0; i <= 10; i++) { cevre.push([b.x0 + (b.S * i) / 10, b.y0], [b.x0 + (b.S * i) / 10, b.y0 + b.T], [b.x0, b.y0 + (b.T * i) / 10], [b.x0 + b.S, b.y0 + (b.T * i) / 10]); }
  const sigdir = !!en; let W = en || 4000, H = boy || 4000, o = olcek || 3, hedef = [b.x0 + b.S / 2, b.y0 + b.T / 2], k;
  for (let it = 0; it < 14; it++) {
    k = { en: W, boy: H, olcek: o, hedef, f: odak * Math.max(W, H), ...ac }; const kam = B.kamera(t, k);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [u, v] of cevre) { const [x, y] = kam.izdusur(u, v); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    hedef = kam.tersi((x0 + x1) / 2, (y0 + y1) / 2);
    const m = 1 + 2 * kenar;
    if (sigdir) o *= Math.min(W / ((x1 - x0) * m), H / ((y1 - y0) * m)); else { W = Math.ceil((x1 - x0) * m); H = Math.ceil((y1 - y0) * m); }
  }
  return { ...k, en: W, boy: H, hedef, olcek: o };
}
export function uret(tanim) { // {ad, tabaka:[ad, sec], kadraj, cekim, hasar(t)}
  let t = tabaka(...tanim.tabaka); if (tanim.hasar) { t = B.kopya(t); tanim.hasar(t); }
  const k = kadraj(t, tanim.kadraj), kam = B.kamera(t, k), f = B.cek(t, kam, tanim.cekim || {});
  // beklenen yapraklar: tamamı kadrajda olanlar + kısmen görünenlerin oranı
  const gorunen = t.yerler.map((Y) => { let n = 0, q = 0; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const [x, y] = kam.izdusur(Y.x0 + (Y.S * i) / 12, Y.y0 + (Y.T * j) / 12); n++; if (x > 0 && y > 0 && x < f.en && y < f.boy) q++; } return q / n; });
  return { ...f, k, gorunen, nolar: t.yerler.map((Y) => Y.yaprak.no), yerler: t.yerler.map(({ x0, y0, S, T }) => ({ x0, y0, S, T })) };
}
const DIZ = '/tmp/claude-0/s/919849602988/scratchpad/yaprak-kod/korpus/'; mkdirSync(DIZ, { recursive: true });
export function yaz(ad, f) { writeFileSync(DIZ + ad + '.bin', f.gri); writeFileSync(DIZ + ad + '.json', JSON.stringify({ en: f.en, boy: f.boy, k: f.k, gorunen: f.gorunen, nolar: f.nolar, yerler: f.yerler })); }
export function oku(ad) { const j = JSON.parse(readFileSync(DIZ + ad + '.json')); return { ...j, gri: new Uint8Array(readFileSync(DIZ + ad + '.bin')) }; }
export const var_ = (ad) => existsSync(DIZ + ad + '.bin');
export { B, DIZ };
