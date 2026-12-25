// fotoğraf(lar)ı okuyucuyla çözer: node fotooku.mjs m n foto.jpg …
import { execFileSync } from 'node:child_process';
import { yapraklariBul, Toplayici } from '/home/user/murekkep/js/yaprak-oku.js';
const [m, n, ...dosyalar] = process.argv.slice(2);
const t = new Toplayici();
for (const d of dosyalar) {
  const b = execFileSync('convert', [d, '-colorspace', 'Gray', '-depth', '8', 'pgm:-'], { maxBuffer: 1 << 28 });
  let p = 0; const say = () => { while (b[p] <= 32) p++; let s = ''; while (b[p] > 32) s += String.fromCharCode(b[p++]); return s; };
  say(); const en = +say(), boy = +say(); say(); p++;
  const t0 = performance.now();
  const y = yapraklariBul(new Uint8Array(b.buffer, b.byteOffset + p, en * boy), en, boy, { boylar: [[+m, +n]] });
  t.ekle(y);
  console.log(d.split('/').pop(), en, '×', boy, y.map((x) => `${x.kunye?.no ?? '?'}: ${x.cozulen}/${x.B}`).join('  '), ((performance.now() - t0) / 1000).toFixed(1), 'sn');
}
const v = t.bitti(); console.log(v ? `tamam: ${v.length} bayt` : 'eksik', JSON.stringify(t.ilerleme().yapraklar?.map((x) => x.oran.toFixed(2))));
