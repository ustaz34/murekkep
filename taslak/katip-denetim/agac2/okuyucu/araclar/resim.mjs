// Sayfanın küçük resimleri: uygulama simgesi ve sekme simgesi. İkisi de gravürden kesilir:
// mürekkepbalığının W biçimli gözbebeği. Uygulama simgesi, kâğıttaki gibi noktalardan oluşur.
import { deflateSync } from 'node:zlib';
import { crc32 } from '../../araclar/ortak.mjs';
import { gravür } from '../../veri/gravur/gravur.mjs';

const KÂĞIT = [0xf7, 0xf2, 0xe7], MÜREKKEP = [0x16, 0x13, 0x0f], TON = 16;

// Koyulukları (0 … 1) kâğıttan mürekkebe 16 tonlu bir PNG yapar.
export function tonluPng(koyu, en, boy) {
  const parça = (tür, veri) => {
    const b = Buffer.alloc(12 + veri.length);
    b.writeUInt32BE(veri.length, 0);
    b.write(tür, 4, 'latin1');
    b.set(veri, 8);
    b.writeInt32BE(~crc32(b.subarray(4, 8 + veri.length)), 8 + veri.length);
    return b;
  };
  const satır = (en + 1 >> 1) + 1, ham = Buffer.alloc(satır * boy), baş = Buffer.alloc(13);
  koyu.forEach((k, i) => { const x = i % en; ham[(i / en | 0) * satır + 1 + (x >> 1)] |= Math.round(Math.max(0, Math.min(1, k)) * (TON - 1)) << (x & 1 ? 0 : 4); });
  baş.writeUInt32BE(en, 0);
  baş.writeUInt32BE(boy, 4);
  baş.set([4, 3], 8);                       // nokta başına 4 bit, paletli
  const palet = Buffer.from(Array.from({ length: TON }, (_, i) => KÂĞIT.map((k, c) => Math.round(k + (MÜREKKEP[c] - k) * i / (TON - 1)))).flat());
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parça('IHDR', baş), parça('PLTE', palet), parça('IDAT', deflateSync(ham, { level: 9 })), parça('IEND', [])]);
}

// Gravürün gözü: n × n eşit parçanın ortalama koyuluğu
const EN = 1406, GÖZ = { x: 0.703, y: 0.548 };
let resim = null;
function göz(n, en) {
  if (!resim) { resim = new Uint8Array(EN * EN); gravür(resim, EN, EN, 512); }
  const S = 8, ortalama = new Float32Array(n * n);
  for (let i = 0; i < n * n * S * S; i++) {
    const a = i % (n * S), b = i / (n * S) | 0, yer = (orta, v) => Math.round((orta + ((v + 0.5) / (n * S) - 0.5) * en) * EN);
    ortalama[(b / S | 0) * n + (a / S | 0)] += resim[yer(GÖZ.y, b) * EN + yer(GÖZ.x, a)] / (255 * S * S);
  }
  return ortalama;
}

export const sekmeSimgesi = (n = 64) => tonluPng(göz(n, 0.235), n, n);

export function uygulamaSimgesi(n) {
  const D = 32, adım = n / D, koyu = göz(D, 0.27), v = new Float32Array(n * n), S = 4;
  for (let i = 0; i < v.length; i++) for (let k = 0; k < S * S; k++) {
    const x = (i % n + (k % S + 0.5) / S) / adım, y = ((i / n | 0) + ((k / S | 0) + 0.5) / S) / adım;
    let içinde = false;
    for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {        // iri damlalar komşuya taşar
      const X = Math.floor(x) + a, Y = Math.floor(y) + b;
      if (X >= 0 && Y >= 0 && X < D && Y < D) içinde ||= Math.hypot(x - X - 0.5, y - Y - 0.5) < 0.12 + 0.44 * Math.sqrt(koyu[Y * D + X]);
    }
    v[i] += içinde / (S * S);
  }
  return tonluPng(v, n, n);
}
