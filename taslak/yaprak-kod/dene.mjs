// Anlık görüntülerde kestirim denemeleri. node dene.mjs tur süzgeç -- değişke...
import { readFileSync, readdirSync } from 'node:fs'; import { _ic as I } from '/home/user/murekkep/js/yaprak-oku.js';
export const yukle = (ad) => { const j = JSON.parse(readFileSync(`anlik/${ad}.json`)); const oku = (u, T) => { const b = readFileSync(`anlik/${ad}.${u}`); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }; return { ...j, A: oku('A', Float32Array), u: oku('u', Float32Array), B: oku('B', Int8Array), K: oku('K', Int8Array) }; };
export const olc = (k, B, L = k.L) => { let h = 0, H = 0, M = 0; for (let g = 0; g < B.length; g++) { if (!B[g] || k.bilinen[g]) continue; M++; const v = L[g] * B[g]; if (v <= 0) h++; H += Math.log2(1 + Math.exp(-Math.max(-40, Math.min(40, v)))); } return [100 * h / M, H / M]; };
export const adlar = (suzgec, enAz = 0, enCok = 99) => readdirSync('anlik').filter((a) => a.endsWith('.json')).map((a) => a.slice(0, -5)).filter((a) => new RegExp(suzgec).test(a)).filter((a) => { const b = JSON.parse(readFileSync(`anlik/${a}.json`)).ber; return b >= enAz && b <= enCok; });
export { I };
