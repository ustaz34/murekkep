// Başvuru makinesi: js/makine.js, uyum aygıtlarıyla (testler/uyum/OKU.md).
import { crc32 } from 'node:zlib';
import { Makine, EKRAN, DURDU } from '../../js/makine.js';

// Bir makineye uyum aygıtlarını takar. "kur", aygıtları alıp makineyi döndürür.
export function donat(kur) {
  let kare, saklanan;
  const m = kur({
    saat: (soru) => [20 * kare, 19659, 43200000 + 20 * kare][soru] ?? 0,
    sakla: (yer, boy) => { if (boy > 0) saklanan = m.bayt.slice(yer, yer + boy); },
    getir: (yer, boy) => {
      const konan = saklanan.subarray(0, Math.max(0, Math.min(boy, m.bayt.length - yer)));
      m.bayt.set(konan, yer);
      return konan.length;
    },
  });
  m.ilerle = (sınır) => {
    while (m.sayaç < sınır && m.yürüt(sınır - m.sayaç) !== DURDU) if (m.durum === EKRAN) m.yanıtla(20 * ++kare);
    return m;
  };
  m.baştan = (veri) => { kare = 0; saklanan = new Uint8Array(0); m.aç(veri); return m; };
  return m;
}

export const uyumMakinesi = (veri) => donat((aygıtlar) => new Makine(aygıtlar)).baştan(veri);

export const özet = (dizi) => crc32(new Uint8Array(dizi.buffer, dizi.byteOffset, dizi.byteLength)).toString(16).padStart(8, '0');

export function künye(m) {
  return [m.durum === DURDU ? 'durdu' : 'doldu', m.sayaç, özet(m.bayt), özet(m.yazmaç), m.pc * 4, m.f].join(' ');
}

export function uyum(veri, sınır) { return künye(uyumMakinesi(veri).ilerle(sınır)); }

// Rastgele bir program sınamaya değer mi? Adım adım yürütüp bakar: en az "uğrak" ayrı komuta
// uğramalı, yavaş makineleri boş yere bekletecek büyük kopyalamalar yapmamalıdır.
let deneme;
export function ayakta(veri, sınır, uğrak, sayım) {
  deneme ??= uyumMakinesi(veri);
  const m = deneme.baştan(veri);
  const uğranan = new Set(), sayfalar = new Set(), komutlar = new Float64Array(32);
  let yük = 0;
  for (let n = 1; n <= sınır; n++) {
    const w = m.sözcük[m.pc], k = w & 31, r = (i) => m.yazmaç[m.f + (w >>> i & 255)];
    uğranan.add(m.pc); komutlar[k]++;
    if (k >= 30) yük += Math.max(0, Math.min(r(24), 1 << 23));
    if (k === 0 && (w >>> 24 === 7 || w >>> 24 === 8)) yük += Math.max(0, Math.min(m.yazmaç[m.f + (w >>> 16 & 255) + 1], 1 << 23));
    if (k >= 18 && k <= 21) sayfalar.add((r(16) + (w & 128 ? w >> 24 : r(24)) * (k < 20 ? 1 : 4) & 0x7fffff) >> 12);
    if (yük > 20000 || sayfalar.size > 256 || (k === 0 && w >>> 24 === 10)) return false;
    m.ilerle(n);
    if (m.durum === DURDU) break;
  }
  if (uğranan.size < uğrak) return false;
  if (sayım) komutlar.forEach((n, i) => { sayım[i] += n; });
  return true;
}
