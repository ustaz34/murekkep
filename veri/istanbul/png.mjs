// 1 bitlik ekranı (satır başına 12 sözcük, en düşük bit solda) PNG dosyasına yazar.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const TABLO = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc(b) {
  let c = 0xffffffff;
  for (const x of b) c = TABLO[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function parca(ad, veri) {
  const b = Buffer.alloc(12 + veri.length);
  b.writeUInt32BE(veri.length, 0);
  b.write(ad, 4, 'latin1');
  Buffer.from(veri).copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, 8 + veri.length)), 8 + veri.length);
  return b;
}
// ekran: Int32Array; en, boy: nokta; satir: satır başına sözcük; kat: büyütme
export function pngYaz(yol, ekran, en, boy, satir, kat = 1, kagit = [0xf6, 0xf1, 0xe4], murekkep = [0x1c, 0x17, 0x14]) {
  const G = en * kat, Y = boy * kat, sb = (G + 7) >> 3;
  const ham = Buffer.alloc((sb + 1) * Y);
  for (let y = 0; y < Y; y++) {
    const s = ((y / kat) | 0) * satir, o = y * (sb + 1) + 1;
    for (let x = 0; x < G; x++) {
      const k = (x / kat) | 0;
      if ((ekran[s + (k >> 5)] >>> (k & 31)) & 1) ham[o + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(G, 0); ih.writeUInt32BE(Y, 4);
  ih[8] = 1; ih[9] = 3; // 1 bit, paletli
  writeFileSync(yol, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), parca('IHDR', ih),
    parca('PLTE', Buffer.from([...kagit, ...murekkep])),
    parca('IDAT', deflateSync(ham, { level: 9 })), parca('IEND', Buffer.alloc(0)),
  ]));
}
