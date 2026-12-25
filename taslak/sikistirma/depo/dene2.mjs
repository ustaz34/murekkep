import { readFileSync } from 'node:fs';
import { sıkıştır, aç, KOD, FİLİZ } from './js/sikistir.js';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar/', y = readFileSync(D + 'yazi.bin'), k = readFileSync(D + 'kod.bin'), m = readFileSync('../k4/iki/model.bin');
const t = performance.now(), L = (...p) => sıkıştır(p).length;
console.log('filiz', L({ bayt: m, tür: FİLİZ }), 'yazı', L({ bayt: y }), 'kod', L({ bayt: k, tür: KOD }), (performance.now() - t | 0) + ' ms');
const s = sıkıştır([{ bayt: m, tür: FİLİZ }, { bayt: y.subarray(0, 50000) }, { bayt: k, tür: KOD }]), a = aç(s, [{ boy: m.length, tür: FİLİZ }, { boy: 50000 }, { boy: k.length, tür: KOD }]);
console.log(s.length, a.map((x, i) => Buffer.compare(Buffer.from(x), [m, y.subarray(0, 50000), k][i]) === 0));
