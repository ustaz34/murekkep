// Kör deney: yalnız kaynak/tarif.txt (ve sınamanın arayüzü için testler/uyum/OKU.md) okunarak
// yazılmış makine.   node testler/uyum/kostur.mjs -- node testler/kor-deney/makine.mjs
import { readFileSync } from 'node:fs';

const BOY = 8388608, MASKE = BOY - 1;
const CRC = new Uint32Array(256).map((_, i) => {
  for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ (i >>> 1) : i >>> 1;
  return i;
});
const crc = (d) => {
  let c = -1;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
  return ((c ^ -1) >>> 0).toString(16).padStart(8, '0');
};

function yurut(veri, sinir) {
  const m = new Uint8Array(BOY), w = new Int32Array(m.buffer), R = new Int32Array(65536);
  m.set(veri.subarray(0, BOY));
  let pc = 0, f = 0, n = 0, kare = 0, durdu = false, sakli = new Uint8Array(0);
  const yigin = [];
  const oku4 = (a) => w[(a & MASKE) >>> 2];
  const yaz4 = (a, v) => { w[(a & MASKE) >>> 2] = v; };
  const sigan = (bas, uz) => Math.min(uz, BOY - bas);

  while (!durdu && n < sinir) {
    const p = pc & MASKE & ~3;
    const k = m[p], a = m[p + 1], b = m[p + 2], c = m[p + 3];
    pc = (pc + 4) & MASKE;
    n++;
    const x = R[f + b], y = k & 128 ? (c << 24 >> 24) : R[f + c];
    const u = b + 256 * c, s = u << 16 >> 16, A = f + a;
    const git = () => { pc = (pc + 4 * s) & MASKE; };
    const cagir = (hedef) => {
      yigin.push([pc, f]);
      f += a;
      pc = hedef & MASKE;
      if (yigin.length > 4096 || f > 65024) {
        const kesme = oku4(4);
        if (kesme === 0) durdu = true;
        else { yigin.length = 0; f = 0; R[0] = 2; pc = (kesme * 4) & MASKE; }
      }
    };
    switch (k & 31) {
      case 0: {
        const S = R[f + b], T = R[f + b + 1];
        let d = 0;
        if (c === 0) { durdu = true; break; }
        else if (c === 1) d = 20 * ++kare;
        else if (c === 2) d = S === 0 ? 20 * kare : S === 1 ? 19659 : S === 2 ? 43200000 + 20 * kare : 0;
        else if (c === 7) {
          if (T > 0) { const q = S & MASKE; sakli = m.slice(q, q + sigan(q, T)); }
        } else if (c === 8) {
          const q = S & MASKE;
          d = Math.max(0, Math.min(T, sakli.length, BOY - q));
          m.set(sakli.subarray(0, d), q);
        } else if (c === 9) d = 512;
        else if (c === 10) process.stderr.write(String.fromCharCode(S & 255));
        R[A] = d;
        break;
      }
      case 1: R[A] = s; break;
      case 2: R[A] = oku4(pc); pc = (pc + 4) & MASKE; break;
      case 3: R[A] = x + y; break;
      case 4: R[A] = x - y; break;
      case 5: R[A] = Math.imul(x, y); break;
      case 6: R[A] = y === 0 ? 0 : Math.trunc(x / y); break;
      case 7: R[A] = y === 0 ? 0 : x % y; break;
      case 8: R[A] = Number(BigInt.asIntN(32, (BigInt(x) * BigInt(y)) >> 16n)); break;
      case 9: R[A] = x & y; break;
      case 10: R[A] = x | y; break;
      case 11: R[A] = x ^ y; break;
      case 12: R[A] = x << (y & 31); break;
      case 13: R[A] = x >> (y & 31); break;
      case 14: R[A] = x >>> (y & 31); break;
      case 15: R[A] = x === y ? 1 : 0; break;
      case 16: R[A] = x < y ? 1 : 0; break;
      case 17: R[A] = x > y ? 0 : 1; break;
      case 18: R[A] = m[(x + y) & MASKE]; break;
      case 19: m[(x + y) & MASKE] = R[A]; break;
      case 20: R[A] = oku4((x + Math.imul(4, y)) | 0); break;
      case 21: yaz4((x + Math.imul(4, y)) | 0, R[A]); break;
      case 22: R[A] = oku4(4 * u); break;
      case 23: yaz4(4 * u, R[A]); break;
      case 24: git(); break;
      case 25: if (R[A] === 0) git(); break;
      case 26: if (R[A] !== 0) git(); break;
      case 27: cagir(4 * u); break;
      case 28: cagir(4 * (x & 65535)); break;
      case 29: {
        R[f] = y;
        if (yigin.length === 0) durdu = true;
        else [pc, f] = yigin.pop();
        break;
      }
      case 30: {
        const uz = R[f + c];
        if (uz > 0) {
          const h = R[A] & MASKE, q = R[f + b] & MASKE, l = Math.min(uz, BOY - h, BOY - q);
          m.copyWithin(h, q, q + l);
        }
        break;
      }
      case 31: {
        const uz = R[f + c];
        if (uz > 0) { const h = R[A] & MASKE; m.fill(R[f + b] & 255, h, h + sigan(h, uz)); }
        break;
      }
    }
  }
  const yazmac = new Uint8Array(R.buffer);
  return `${durdu ? 'durdu' : 'doldu'} ${n} ${crc(m)} ${crc(yazmac)} ${pc} ${f}`;
}

const arg = process.argv.slice(2);
if (arg[0] !== '--uyum') { console.error('kullanım: --uyum <görüntü> <sınır> …'); process.exit(2); }
for (let i = 1; i + 1 < arg.length; i += 2) console.log(yurut(readFileSync(arg[i]), Number(arg[i + 1])));
