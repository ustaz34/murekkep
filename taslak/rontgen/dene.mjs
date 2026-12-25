import { readFileSync } from 'node:fs';
import { Röntgen } from './rontgen.js';
const g = new Uint8Array(readFileSync('g.img')); const t = performance.now();
const r = new Röntgen(g, { m: 15, n: 21, p: 48 }); console.log((performance.now() - t).toFixed(0), 'ms', r.yazı.length, 'harf', r.akış, r.dosyalar.length, 'dosya; veri', r.veri, 'yük', r.yük, 'görüntü', g.length);
let u = 0; for (let k = 0; k < 14; k++) { const no = k % 3, x = 40 + (k * 53) % 300, y = 10 + (k * 97) % 440; const b = r.bak(no, x, y, 48); console.log(no, x, y, b.tür, b.dosya ?? '', b.satır ?? '', b.harfler ? JSON.stringify(b.önce) + ' «' + JSON.stringify(b.harfler) + '» ' + JSON.stringify(b.sonra) : ''); }
