import { sıkıştır, aç } from './js/sikistir.js';
import { readFileSync } from 'node:fs';
const D = '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/';
const yazı = readFileSync(D + 'ayar/yazi.bin'), kod = readFileSync(D + 'ayar/kod.bin');
let t = performance.now(); const s = sıkıştır([{ bayt: yazı }, { bayt: kod, kod: true }]); console.log('hepsi', s.length, (performance.now() - t | 0) + ' ms');
console.log('yazı', sıkıştır([{ bayt: yazı }]).length, 'kod', sıkıştır([{ bayt: kod, kod: true }]).length, 'boş', sıkıştır([{ bayt: [] }]), sıkıştır([]));
t = performance.now(); const [a, b] = aç(s, [{ boy: yazı.length }, { boy: kod.length, kod: true }]); console.log('açma', (performance.now() - t | 0) + ' ms', Buffer.compare(Buffer.from(a), yazı), Buffer.compare(Buffer.from(b), kod));
