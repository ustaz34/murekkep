// Uyum sınamalarının ikinci bölümü: rastgele programlar.
//
// Mürekkep'te tanımsız davranış yoktur; her 32 bitlik sayı geçerli bir komuttur. Bu yüzden
// belleğe ne konursa konsun iki makine aynı yerden geçmek zorundadır. "Çorba" programları
// düpedüz rastgele sözcüklerdir. "Dokuma" programları ise çabuk ölmesin diye öbeklerden kurulur:
// atlamalar ve çağrılar öbek başlarına gider, uzunluklar küçük tutulur. İkisinde de kendini
// bozan, yığını taşıran, belleğin ucundan dolanan programlara rastlanır; istenen de budur.
import { çevir } from './cevirici.mjs';
import { ayakta } from './basvuru.mjs';

export const SINIR = 4000;

// Tohumu belli rastgele sayılar (xorshift32)
function kaynak(tohum) {
  let t = Math.imul(tohum + 1, 0x9e3779b1) | 1;
  const sıradaki = () => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return t >>> 0; };
  for (let i = 0; i < 8; i++) sıradaki();
  const r = (n) => Math.floor(sıradaki() / 2 ** 32 * n);      // 0 .. n-1
  r.sayı = () => sıradaki() | 0;
  r.biri = (dizi) => dizi[r(dizi.length)];
  return r;
}

const HESAP = ['TOPLA', 'ÇIKAR', 'ÇARP', 'BÖL', 'KALAN', 'KESİR', 'VE', 'VEYA', 'AYRI', 'SOLA', 'SAĞA', 'İNDİR', 'EŞİT', 'KÜÇÜK', 'ENÇOK'];
const UÇLAR = [0, 1, -1, 2, 0x7fffffff, -0x80000000, 65536, -65536, 0x7fffff, 0x800000, 255, -256];

function dokuma(r) {
  const öbekSayısı = 20 + r(30);
  const yazmaç = () => r(12) ? `r${r(14)}` : `r${r.biri([20, 40, 254, 255])}`;
  const küçük = () => r(3) ? r(17) - 8 : r(256) - 128;
  const y = () => r(2) ? yazmaç() : küçük();
  const sayı = () => r(3) ? r.sayı() >> r(32) : r.biri(UÇLAR);
  const öbek = () => `b${r(öbekSayısı)}`;
  const adres = () => r.biri([0x20000, 0x20000, 0x20000, 0x7fffe0, -0x40, 0x7fffffe0]) + r(64);
  const genel = () => r(12) ? 1000 + r(40) : r(65536);

  const parça = () => {
    const n = r(100);
    if (n < 48) return `${r.biri(HESAP)} ${yazmaç()} ${yazmaç()} ${y()}`;
    if (n < 53) return `AL ${yazmaç()} ${r(65536) - 32768}`;
    if (n < 58) return `UZUN ${yazmaç()} ${sayı()}`;
    if (n < 78) return `UZUN r15 ${adres()}; ${r.biri(['OKU', 'OKU4', 'YAZ', 'YAZ4'])} ${yazmaç()} r15 ${r(16) - 8}`;
    if (n < 81) return `${r.biri(['OKU', 'OKU4', 'YAZ', 'YAZ4'])} ${yazmaç()} ${yazmaç()} ${y()}`;
    if (n < 90) return `${r.biri(['GENELDEN', 'GENELE'])} ${yazmaç()} ${genel()}`;
    if (n < 96) return `UZUN r15 ${adres()}; UZUN r16 ${adres()}; AL r17 ${r(120) - 10}; ${r(2) ? 'KOPYALA r15 r16 r17' : `DOLDUR r15 ${yazmaç()} r17`}`;
    if (n < 98) return `UZUN r15 ${adres()}; AL r16 ${r(80) - 8}; AYGIT ${yazmaç()} r15 ${r.biri([7, 8])}`;
    return `AYGIT ${yazmaç()} ${yazmaç()} ${r.biri([1, 1, 2, 2, 3, 9, 11 + r(245)])}`;
  };
  const son = () => {
    const n = r(100);
    if (n < 15) return '';
    if (n < 25) return `GİT ${öbek()}`;
    if (n < 60) return `${r.biri(['SIFIRSA', 'DOLUYSA'])} ${yazmaç()} ${öbek()}`;
    if (n < 78) return `ÇAĞIR ${r(20) ? r(24) : r(256)} ${öbek()}`;
    if (n < 85) return `UZUN r18 ${öbek()}+${r(65536)}*65536; ÇAĞIRT ${r(24)} r18`;
    return `DÖN ${y()}`;
  };

  const s = [`GİT giriş`, `SÖZCÜK ${r.biri(['0', `${öbek()}`, `${öbek()}`, `${öbek()}+${r(65536)}*65536`])}`];
  s.push(`giriş: GENELDEN r1 999; TOPLA r1 r1 1; GENELE r1 999; KÜÇÜK r2 r1 60; SIFIRSA r2 dolu`);
  for (let i = 0; i < 14; i++) s.push(`UZUN r${i} ${sayı()}`);
  s.push(`ÇAĞIR ${r(8)} giriş`, `dolu: GİT ${öbek()}`);
  for (let i = 0; i < öbekSayısı; i++) {
    s.push(`b${i}:`);
    for (let n = 1 + r(9); n > 0; n--) s.push(parça());
    s.push(son());
  }
  s.push('GİT b0');
  const veri = çevir(s.join('\n'));
  for (const yer of veri.komutlar) if (!r(4)) veri[yer * 4] |= r(4) << 5;      // boş bitler
  return { veri, metin: s.join('\n') };
}

function çorba(r) {
  const n = 256 + r(2048), veri = new Uint8Array(n * 4);
  const bayt = () => r(4) ? r(16) : r(256);
  for (let i = 0; i < n; i++) {
    let k = r(256);
    while (r(8) && [0, 29, 30, 31].includes(k & 31)) k = r(256);              // çabuk ölmesin
    veri.set([k, bayt(), bayt(), (k & 31) >= 22 && (k & 31) <= 26 && r(8) ? r.biri([0, 0, 255]) : bayt()], i * 4);
  }
  return { veri };
}

// Adı "dokuma_12" ya da "çorba_7" olan program: sayı, rastgele sayıların tohumudur.
export function rastgeleProgram(ad) {
  const [tür, tohum] = ad.split('_');
  return (tür === 'çorba' ? çorba : dokuma)(kaynak(tohum * 2 + (tür === 'çorba')));
}

// Sınamaya değer programların adlarını arar. Tohumlar sırayla denenir; çabuk biten, yerinde sayan
// ya da belleğin çoğunu ellediği için yavaş makineleri boş yere bekletecek olanlar atılır.
export function seç(tür, kaç, sayım) {
  const adlar = [];
  for (let tohum = 0; adlar.length < kaç; tohum++) {
    const ad = `${tür}_${tohum}`;
    if (ayakta(rastgeleProgram(ad).veri, SINIR, tür === 'çorba' ? 60 : 100, sayım)) adlar.push(ad);
  }
  return adlar;
}
