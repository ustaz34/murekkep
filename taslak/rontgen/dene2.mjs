import { readFileSync } from 'node:fs';
const K = '/tmp/claude-0/s/919849602988/scratchpad/birlesik/';
const { filmÇek, bak, satırlar, bedel, dosyanınYeri } = await import(K + 'js/rontgen.js');
const g = new Uint8Array(readFileSync(K + 'yapim/murekkep.img')), t = performance.now();
const f = filmÇek(g, { m: 15, n: 21, p: 56 }); console.log((performance.now() - t).toFixed(0), 'ms', f.metin.length, 'harf', f.dosyalar.length, 'dosya', f.kod.length, 'kod');
const say = {}; for (let no = 0; no < 4; no++) for (let y = 0; y < f.T; y += 3) for (let x = 0; x < f.S; x += 3) { const b = bak(f, no, x, y); say[b.tür] = (say[b.tür] ?? 0) + 1; }
console.log(say);
for (const [no, x, y] of [[0, 40, 3], [0, 44, 60], [0, 200, 77], [1, 222, 300], [2, 111, 111], [2, 311, 420], [3, 100, 100]]) {
  const b = bak(f, no, x, y); console.log(no, x, y, JSON.stringify({ ...b, değerler: b.değerler?.join(' ') }));
  if (b.tür === 'kaynak') { const s = satırlar(f, b.harf, 3); console.log('   ', s.dosya.ad, s.no, JSON.stringify(f.metin.slice(b.harf, b.son)), bedel(f, b.harf, b.son).toFixed(2), 'bit'); for (const q of s.satırlar) console.log('      |' + q.metin); }
}
console.log(f.dosyalar.map((d) => d.ad + ' ' + dosyanınYeri(f, d).map((y) => `${y.no}:${y.baş}-${y.son}`).join('+')).join('\n'));
