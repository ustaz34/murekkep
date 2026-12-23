// Uyum sınamalarının ilk bölümü: her komut öbeği için bütün köşe durumlarını yoklayan küçük
// programlar. Her biri sonuçlarını SONUÇ adresinden başlayarak belleğe dizer ve durur; bellek
// ve yazmaçlar özetlendiği için tek bir yanlış bit bile özeti değiştirir.
import { çevir } from './cevirici.mjs';

const SONUÇ = 0x10000;
const SON = 0x800000;            // belleğin boyu

// Sayıların bütün huylu ve huysuz hâlleri
const SAYILAR = [0, 1, 2, 3, 5, 7, 10, 31, 32, 33, 127, 128, 255, 256, 32767, 32768, 65535, 65536,
  65537, 98304, 0x12345678, 0x55555555, 0x7ffffffe, 0x7fffffff, -1, -2, -3, -7, -32, -33, -128,
  -129, -32768, -65535, -65536, -65537, -98304, -0x12345678, -0x7fffffff, -0x80000000, -0x55555556];
const KÜÇÜKLER = [-128, -127, -64, -33, -32, -31, -8, -3, -2, -1, 0, 1, 2, 3, 7, 8, 15, 16, 31, 32, 33, 63, 64, 100, 127];

// r60 sıradaki sonucun adresidir.
const BAŞ = `UZUN r60 ${SONUÇ}`;
const koy = (...r) => r.map((r) => `YAZ4 r${r} r60 0; TOPLA r60 r60 4`).join('; ');
const DUR = 'AYGIT r0 r0 0';
const her = (dizi, iş) => dizi.map(iş).join('\n');

// İki sayıyla çalışan komutlar: bütün sayı çiftleri, sonra her sayı bütün küçük sayılarla.
const ikili = (...komutlar) => `
    ${BAŞ}
    UZUN r9 sayılar*4
${her(komutlar, (k) => `
    AL r1 0
  ${k}_x: OKU4 r3 r9 r1
    AL r2 0
  ${k}_y: OKU4 r4 r9 r2
    ${k} r5 r3 r4
    ${koy(5)}
    TOPLA r2 r2 1
    KÜÇÜK r6 r2 ${SAYILAR.length}
    DOLUYSA r6 ${k}_y
    ${her(KÜÇÜKLER, (s) => `${k} r5 r3 ${s}; ${koy(5)}`)}
    ${k} r3 r3 r3                            # üç yazmaç da aynı
    ${koy(3)}
    TOPLA r1 r1 1
    KÜÇÜK r6 r1 ${SAYILAR.length}
    DOLUYSA r6 ${k}_x`)}
    ${DUR}
  sayılar: SÖZCÜK ${SAYILAR.join(' ')}`;

const özyineli = (a, vektör, geri) => `
    GİT baş
    SÖZCÜK ${vektör}
  baş: ${BAŞ}
    GENELE r60 3000
    AL r${a} 0
    ÇAĞIR ${a} in
    ${DUR}
  in: GENELDEN r1 3001                       # derinliği sayar
    TOPLA r1 r1 1
    GENELE r1 3001
    ${geri ? `AL r3 ${geri}; KÜÇÜK r2 r1 r3; SIFIRSA r2 dön` : ''}
    TOPLA r${a} r1 0
    ÇAĞIR ${a} in
    TOPLA r0 r0 r${a}
  dön: DÖN r1
  kesme: GENELDEN r60 3000                   # r0: neden
    ${koy(0, 1, 2)}
    GENELDEN r3 3001
    ${koy(3)}
    AL r4 0
    GENELE r4 3001
    GENELE r60 3000
    GENELDEN r5 3002
    TOPLA r5 r5 1
    GENELE r5 3002
    KÜÇÜK r6 r5 3
    DOLUYSA r6 yeniden
    ${DUR}
  yeniden: AL r1 0
    ÇAĞIR ${a} in`;

export const ÖBEKLER = {
  // --------------------------------------------------------------- durmak
  boş: '',                                   // sıfır dolu bellek: ilk komut DUR aygıtıdır
  dur: `AL r7 77; ${DUR}; AL r7 0`,
  dön_boş: 'AL r3 -5; AL r0 9; DÖN r3',      // yığın boşken DÖN: r0 yazılır, makine durur
  dön_boş_sayı: 'AL r0 9; DÖN -128',

  sonsuz: ['GİT -1', 12345],
  hiç: ['AL r1 1; GİT -1', 0],               // tek komut bile yürütülmez
  tam: [`AL r1 1; AL r2 2; ${DUR}`, 3],      // sınır tam dolarken durur
  eksik: [`AL r1 1; AL r2 2; ${DUR}`, 2],

  // --------------------------------------------------------------- yüklemek
  yükle: `
    AL r1 0; AL r2 1; AL r3 -1; AL r4 32767; AL r5 -32768; AL r6 255; AL r7 256; AL r255 -129
    SÖZCÜK 0x80ff0881                        # AL'da sayı işaretinin anlamı yok
    UZUN r10 0x80000000; UZUN r11 0xffffffff; UZUN r12 0x12345678
    UZUN r13 0x00000818                      # komuta benzeyen sayı yürütülmez
    UZUN r254 0
    TOPLA r14 r13 0
    ${DUR}`,

  // Belleğin son sözcüğüne konan UZUN, sayısını baştan (0 adresinden) alır; pc de başa sarar.
  yükle_sarar: `
    DOLUYSA r9 ikinci
    DOLUYSA r9 ikinci                        # başa saran UZUN'un ardından buradan sürer
    UZUN r1 0x0a02                           # UZUN r10
    UZUN r2 ${SON - 4}
    YAZ4 r1 r2 0
    AL r9 1
    GİT -10                                  # 0'ın gerisine: belleğin son sözcüğüne
  ikinci: AL r11 5; ${DUR}`,

  // --------------------------------------------------------------- iki sayıyla
  topla: ikili('TOPLA', 'ÇIKAR'),
  çarp: ikili('ÇARP'),
  böl: ikili('BÖL', 'KALAN'),
  kesir: ikili('KESİR'),
  bit: ikili('VE', 'VEYA', 'AYRI'),
  kaydır: ikili('SOLA', 'SAĞA', 'İNDİR'),
  karşılaştır: ikili('EŞİT', 'KÜÇÜK', 'ENÇOK'),

  // --------------------------------------------------------------- bellek
  bayt: `
    ${BAŞ}
    UZUN r20 ${SONUÇ}
    UZUN r1 0x8182ff7f; ${koy(1)}
    ${her([0, 1, 2, 3, 4], (i) => `OKU r2 r20 ${i}; ${koy(2)}`)}
    TOPLA r21 r20 3
    ${her([0, -1, -2, -3], (i) => `OKU r2 r21 ${i}; ${koy(2)}`)}
    AL r22 2; OKU r2 r20 r22; ${koy(2)}
    UZUN r3 0x12345678                       # yalnız düşük bayt yazılır
    ${her([0, 1, 2, 3], (i) => `YAZ r3 r60 ${i}; SAĞA r3 r3 4`)}
    TOPLA r60 r60 4
    AL r4 -1; YAZ r4 r60 1; YAZ r4 r60 -9    # komşu baytlara dokunmaz
    TOPLA r60 r60 4
    # adres 2^23'ten sonra başa sarar
    AL r5 -1; AL r6 171; YAZ r6 r5 0         # -1: son bayt
    UZUN r7 ${SON - 1}; OKU r8 r7 0; ${koy(8)}
    OKU r8 r7 1; ${koy(8)}                   # son baytın ötesi: 0 adresi
    UZUN r7 ${SON}; OKU r8 r7 0; ${koy(8)}
    UZUN r7 0x7fffffff; OKU r8 r7 0; ${koy(8)}
    OKU r8 r7 r7; ${koy(8)}
    UZUN r7 0x80000000; OKU r8 r7 -1; ${koy(8)}
    OKU r8 r7 r7; ${koy(8)}
    UZUN r7 ${SON - 2}; AL r6 17; YAZ r6 r7 0
    UZUN r7 -${SON + 3}; AL r6 34; YAZ r6 r7 0
    ${DUR}`,

  sözcük: `
    ${BAŞ}
    UZUN r20 ${SONUÇ}
    UZUN r1 0x11223344; UZUN r2 0x55667788; UZUN r3 0x99aabbcc
    ${koy(1, 2, 3)}
    # adresin son iki biti yok sayılır
    ${her([0, 1, 2, 3, 4, 7, 8, 11], (i) => `TOPLA r4 r20 ${i}; OKU4 r5 r4 0; ${koy(5)}`)}
    ${her([1, 2, 3], (i) => `TOPLA r4 r20 ${i}; OKU4 r5 r4 1; ${koy(5)}; TOPLA r4 r4 8; OKU4 r5 r4 -1; ${koy(5)}`)}
    AL r6 2; OKU4 r5 r20 r6; ${koy(5)}
    ${her([1, 2, 3], (i) => `TOPLA r4 r60 ${i}; YAZ4 r2 r4 0; TOPLA r60 r60 4`)}
    ${her([1, 2, 3], (i) => `TOPLA r4 r60 ${8 + i}; AL r6 -2; YAZ4 r3 r4 r6; TOPLA r60 r60 4`)}
    # x + 4y taşarsa taşan bitler atılır
    ${her([0x40000000, 0x40000001, 0x20000000, 0x200000, 0x1fffff, -1, -0x80000000, -0x3fffffff], (y) =>
      `UZUN r7 ${y}; OKU4 r5 r20 r7; ${koy(5)}; UZUN r4 ${SONUÇ + 0x8000}; YAZ4 r60 r4 r7`)}
    # belleğin iki ucu
    AL r4 -1; UZUN r5 0xcafe0001; YAZ4 r5 r4 0
    UZUN r4 ${SON - 4}; OKU4 r5 r4 0; ${koy(5)}
    OKU4 r5 r4 1; ${koy(5)}                  # sonun ötesi: 0 adresindeki sözcük
    UZUN r4 ${SON + 6}; YAZ4 r4 r4 127; OKU4 r5 r4 127; ${koy(5)}
    UZUN r4 0x7ffffffd; UZUN r5 0xcafe0002; YAZ4 r5 r4 3
    ${DUR}`,

  // u işaretsizdir: 65.535. sözcüğe kadar uzanır.
  genel: `
    ${BAŞ}
    ${her([2, 3, 255, 256, 32767, 32768, 40000, 65535], (u) => `UZUN r1 ${u * 0x01010101}; GENELE r1 ${u + (u < 4 ? 500 : 0)}; GENELDEN r2 ${u + (u < 4 ? 500 : 0)}; ${koy(2)}`)}
    GENELDEN r3 0; ${koy(3)}
    UZUN r4 ${65535 * 4}; OKU4 r5 r4 0; ${koy(5)}
    UZUN r4 ${32768 * 4}; OKU4 r5 r4 0; ${koy(5)}
    ${DUR}`,

  // --------------------------------------------------------------- atlamak
  atla: `
    ${BAŞ}
    GİT ileri
  geri: AL r2 2; ${koy(2)}; GİT uzağa
  ileri: AL r1 1; ${koy(1)}; GİT geri
    ${her([0, 1, -1, 256, 65536, -0x80000000], (v) => `
  k${v >>> 0}: UZUN r3 ${v}; AL r4 0
    SIFIRSA r3 s${v >>> 0}; AL r4 1
  s${v >>> 0}: DOLUYSA r3 d${v >>> 0}; TOPLA r4 r4 2
  d${v >>> 0}: ${koy(4)}`)}
    ${DUR}
  uzağa: UZUN r3 0x18; GİT öteye             # 0x18: GİT 0
    YER 32000
  öteye: AL r5 5; ${koy(5)}; GİT 0; GİT k0`,

  // Belleğin başından geriye, sonundan ileriye gidilir: pc 2^23'te başa sarar.
  atla_sarar: `
    TOPLA r9 r9 1                            # kaçıncı kez başa dönüldü
    EŞİT r8 r9 3; DOLUYSA r8 bitti
    UZUN r1 0x00000018; UZUN r2 0x00010018   # GİT 0, GİT 1
    UZUN r3 ${SON - 8}
    EŞİT r8 r9 1; SIFIRSA r8 ikinci
    YAZ4 r2 r3 0                             # sondan ikinci sözcükteki GİT 1, 0'a atlar
    GİT sondan
  ikinci: YAZ4 r1 r3 0; YAZ4 r1 r3 1         # iki GİT 0: bu kez yürüyerek başa döner
    GİT sondan
  bitti: ${DUR}
    YER 40
  sondan: GİT -43`,

  // --------------------------------------------------------------- işler
  çağır: `
    ${BAŞ}
    AL r5 10; AL r6 20; ÇAĞIR 5 topla; ${koy(5)}
    AL r0 3; AL r1 4; ÇAĞIR 0 topla; ${koy(0)}            # pencere kaymadan
    AL r255 6; AL r254 1; ÇAĞIR 254 topla; ${koy(254)}
    ÇAĞIR 255 yedi; ${koy(255)}
    AL r10 16; ÇAĞIR 10 fib; ${koy(10)}
    AL r10 2; AL r11 3; ÇAĞIR 10 ack; ${koy(10)}
    AL r1 11; AL r2 22; ÇAĞIR 3 döndür; ${koy(3)}
    ${DUR}
  topla: TOPLA r0 r0 r1; DÖN r0
  yedi: AL r9 1; DÖN 7
  döndür: AL r200 99; DÖN r200
  fib: KÜÇÜK r1 r0 2; SIFIRSA r1 fib2; DÖN r0
  fib2: TOPLA r2 r0 -1; ÇAĞIR 2 fib; TOPLA r3 r0 -2; ÇAĞIR 3 fib; TOPLA r0 r2 r3; DÖN r0
  ack: DOLUYSA r0 ack1; TOPLA r0 r1 1; DÖN r0
  ack1: DOLUYSA r1 ack2; TOPLA r2 r0 -1; AL r3 1; ÇAĞIR 2 ack; DÖN r2
  ack2: TOPLA r3 r0 0; TOPLA r4 r1 -1; ÇAĞIR 3 ack; TOPLA r2 r0 -1; ÇAĞIR 2 ack; DÖN r2`,

  // DÖN'ün değeri, r0 yazılmadan önce, dönen işin penceresinden okunur.
  dön: `
    ${BAŞ}
    ${her([-128, -1, 0, 1, 127], (v, i) => `ÇAĞIR 4 d${i}; ${koy(4)}`)}
    AL r4 40; AL r5 50; ÇAĞIR 4 kendi; ${koy(4)}
    AL r4 40; AL r5 50; ÇAĞIR 4 öbürü; ${koy(4)}
    AL r0 1; AL r4 40; ÇAĞIR 4 uzak; ${koy(4, 0)}
    ${DUR}
  ${her([-128, -1, 0, 1, 127], (v, i) => `d${i}: DÖN ${v}`)}
  kendi: DÖN r0
  öbürü: DÖN r1
  uzak: AL r255 1234; DÖN r255`,

  // ÇAĞIRT: hedefin yalnız düşük 16 biti sayılır; b, eski pencereden okunur.
  çağırt: `
    ${BAŞ}
    ${her([0, 0x10000, 0x7fff0000, -0x80000000, -0x10000], (v) => `UZUN r3 iş+${v}; AL r8 yanlış; AL r5 7; ÇAĞIRT 5 r3; ${koy(5)}`)}
    AL r3 yanlış; AL r6 iş; AL r9 yanlış; ÇAĞIRT 3 r6; ${koy(3)}
    AL r0 iş; ÇAĞIRT 0 r0; ${koy(0)}
    AL r255 iş; ÇAĞIRT 255 r255; ${koy(255)}
    UZUN r4 uzak; ÇAĞIRT 4 r4; ${koy(4)}
    ${DUR}
  iş: TOPLA r0 r0 100; DÖN r0
  yanlış: AL r0 -1; DÖN r0
    YER 40000
  uzak: AL r0 4; DÖN r0`,

  // --------------------------------------------------------------- kesme
  yığın_tam: özyineli(1, 'kesme', 4096),               // tam 4096 çift: kesme yok
  yığın_taşar: özyineli(1, 'kesme'),
  yığın_taşar_dur: özyineli(1, 0),                     // kesme adresi yoksa makine durur
  yazmaç_taşar: özyineli(200, 'kesme'),
  yazmaç_taşar_dur: özyineli(251, 0),
  kesme_uzak: özyineli(16, 'kesme+0x7ab40000'),        // düşük 16 bit sayılır

  // f tam 65.024 olabilir: r255 dizinin 65.279., AYGIT'ın son sorusu 65.281. öğesidir.
  pencere_sonu: `
    GİT baş; SÖZCÜK kesme
  baş: ${BAŞ}
    GENELE r60 3000
    AL r255 254
    ÇAĞIR 255 in
    ${koy(255)}
    ${DUR}
  in: SIFIRSA r0 dip
    TOPLA r255 r0 -1
    ÇAĞIR 255 in
    TOPLA r0 r255 1
    DÖN r0
  dip: DÖN 1                                 # varılmaz: f = 255 · 255 = 65.025 olurdu
  kesme: GENELDEN r60 3000
    ${koy(0, 1)}
    AL r254 255
    ÇAĞIR 254 in2
    ${koy(254)}
    ${DUR}
  in2: SIFIRSA r0 dip2
    TOPLA r254 r0 -1
    ÇAĞIR 254 in2
    TOPLA r0 r254 1
    DÖN r0
  dip2: AL r255 -7                           # f = 254 · 256 = 65.024
    AYGIT r254 r255 2; AYGIT r253 r255 200
    DÖN r255`,

  // Kesme adresinin düşük 16 biti 0 ise (ama sözcük 0 değilse) makine 0 adresinden sürer.
  kesme_başa: `
    GİT 1
    SÖZCÜK 0x00050000
    GENELDEN r1 3001; TOPLA r1 r1 1; GENELE r1 3001
    KÜÇÜK r2 r1 3; SIFIRSA r2 bitti
  sonsuz: ÇAĞIR 3 sonsuz
  bitti: ${DUR}`,

  // --------------------------------------------------------------- öbek komutları
  kopyala: `
    ${BAŞ}
    # her hizada, her kısa boyda
    UZUN r20 kaynak*4
    AL r1 0
  a: AL r2 0
  b: AL r3 0
  c: TOPLA r4 r60 r1; TOPLA r5 r20 r2
    KOPYALA r4 r5 r3
    TOPLA r60 r60 16
    TOPLA r3 r3 1; KÜÇÜK r6 r3 10; DOLUYSA r6 c
    TOPLA r2 r2 1; KÜÇÜK r6 r2 4; DOLUYSA r6 b
    TOPLA r1 r1 1; KÜÇÜK r6 r1 4; DOLUYSA r6 a
    # çakışan bölgeler: ileriye, geriye, kendine
    ${her([1, 3, 4, 13, -1, -2, -4, -9, 0], (fark) => `
    AL r7 48; KOPYALA r60 r20 r7
    TOPLA r5 r60 16; TOPLA r4 r5 ${fark}; AL r7 29; KOPYALA r4 r5 r7
    TOPLA r60 r60 64`)}
    # boyu 0 ya da eksi
    AL r7 0; KOPYALA r60 r20 r7; AL r7 -1; KOPYALA r60 r20 r7
    UZUN r7 0x80000000; KOPYALA r60 r20 r7
    # belleğin sonunu aşan kısım yapılmaz
    UZUN r4 ${SON - 7}; UZUN r7 1000; KOPYALA r4 r20 r7
    UZUN r7 0x7fffffff; UZUN r5 ${SON - 5}; KOPYALA r60 r5 r7; TOPLA r60 r60 8
    UZUN r4 ${SON - 20}; UZUN r5 ${SON - 18}; KOPYALA r4 r5 r7
    UZUN r4 ${SON - 30}; UZUN r5 ${SON - 34}; KOPYALA r4 r5 r7
    # adresler başa sarar
    UZUN r5 ${SON}+kaynak*4+1; AL r7 9; KOPYALA r60 r5 r7; TOPLA r60 r60 12
    UZUN r4 ${SON}*3; TOPLA r4 r4 r60; KOPYALA r4 r20 r7; TOPLA r60 r60 12
    AL r5 -11; KOPYALA r60 r5 r7; TOPLA r60 r60 12
    SÖZCÜK 0x07053c9e                        # sayı işareti: KOPYALA'da anlamı yok (r7 yine yazmaç)
    # uzun ve çakışan
    UZUN r7 40000; UZUN r5 ${SONUÇ}; UZUN r4 ${SONUÇ + 1235}; KOPYALA r4 r5 r7
    KOPYALA r5 r4 r7
    KOPYALA r7 r7 r7
    ${DUR}
  kaynak: ${her([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], (i) => `SÖZCÜK ${0x04030201 + i * 0x04040404}`)}`,

  doldur: `
    ${BAŞ}
    AL r1 0
  a: AL r3 0
  c: TOPLA r4 r60 r1
    AL r2 0x1234; TOPLA r2 r2 r3
    DOLDUR r4 r2 r3
    TOPLA r60 r60 16
    TOPLA r3 r3 1; KÜÇÜK r6 r3 12; DOLUYSA r6 c
    TOPLA r1 r1 1; KÜÇÜK r6 r1 4; DOLUYSA r6 a
    AL r2 -1; AL r3 5; DOLDUR r60 r2 r3; TOPLA r60 r60 8
    AL r3 0; DOLDUR r60 r2 r3; AL r3 -7; DOLDUR r60 r2 r3; UZUN r3 0x80000000; DOLDUR r60 r2 r3
    UZUN r4 ${SON - 9}; UZUN r3 0x7fffffff; DOLDUR r4 r2 r3
    AL r4 -4; AL r2 0x5a; AL r3 2; DOLDUR r4 r2 r3
    UZUN r4 ${SON}*5; TOPLA r4 r4 r60; AL r3 3; DOLDUR r4 r2 r3; TOPLA r60 r60 4
    SÖZCÜK 0x03023c9f                        # sayı işaretinin anlamı yok
    TOPLA r60 r60 4; DOLDUR r60 r60 r3
    UZUN r3 33333; UZUN r4 ${SONUÇ + 5000}; DOLDUR r4 r3 r3
    ${DUR}`,

  // --------------------------------------------------------------- aygıtlar
  aygıt: `
    ${BAŞ}
    AL r1 0; AYGIT r2 r1 2; ${koy(2)}                  # saat, ilk kareden önce
    ${her([1, 2, 3, 4, 5], () => `AYGIT r2 r60 1; ${koy(2)}; AYGIT r2 r1 2; ${koy(2)}`)}
    AL r1 1; AYGIT r2 r1 2; ${koy(2)}                  # gün
    AL r1 2; AYGIT r2 r1 2; ${koy(2)}                  # günün milisaniyesi
    ${her([3, -1, 256], (s) => `AL r1 ${s}; AL r2 5; AYGIT r2 r1 2; ${koy(2)}`)}
    AL r2 5; AYGIT r2 r1 3; ${koy(2)}                  # olay yok
    AL r1 0; AYGIT r2 r1 9; ${koy(2)}                  # klavye kapalıyken de açıkken de 512 satır
    AL r1 1; AYGIT r2 r1 9; ${koy(2)}
    ${her([117, 121, 117, 109, 10], (h) => `AL r1 ${h}; AL r2 5; AYGIT r2 r1 10; ${koy(2)}`)}   # yan çıktıya "uyum"
    AL r1 1
    ${her([11, 12, 31, 32, 100, 127, 128, 129, 200, 255], (n) => `AL r2 5; AYGIT r2 r1 ${n}; ${koy(2)}`)}
    SÖZCÜK 0x02010580; ${koy(5)}                       # sayı işareti: aygıt no yine 2
    AL r1 0; AL r7 1; AYGIT r1 r1 1; ${koy(1)}         # soru ile yanıt aynı yazmaçta
    ${DUR}`,

  // s1 = r[b+1], s2 = r[b+2]: b = 255 ise r256 ve r257, yani bir sonraki pencerenin yazmaçları
  sorular: `
    ${BAŞ}
    UZUN r1 0x03020100; UZUN r2 0x07060504; ${koy(1, 2)}
    AL r10 6; AL r11 5; ÇAĞIR 5 kur                    # r254 r255 r256 r257
    AYGIT r3 r254 7                                    # sakla: r254 adresinden r255 bayt
    AL r9 77; TOPLA r254 r60 0; AYGIT r9 r254 8; TOPLA r60 r60 8; ${koy(9)}
    ÇAĞIR 5 kur; TOPLA r255 r254 1; AYGIT r3 r255 7    # r255 adresinden r256 bayt
    ÇAĞIR 5 kur; TOPLA r255 r60 0; AYGIT r9 r255 8; TOPLA r60 r60 8; ${koy(9)}
    ${DUR}
  kur: UZUN r249 ${SONUÇ}; AL r250 5; AL r251 7; AL r252 3; DÖN r0`,

  // SAKLA son saklananın yerine geçer; GETİR en çok istenen kadarını koyar, koyduğunu söyler.
  sakla: `
    ${BAŞ}
    UZUN r1 0x64636261; UZUN r2 0x68676665; UZUN r3 0x6c6b6a69; ${koy(1, 2, 3)}
    UZUN r10 ${SONUÇ + 0x1000}; AL r11 100
    AYGIT r12 r10 8; ${koy(12)}                        # daha bir şey saklanmadı
    UZUN r20 ${SONUÇ + 1}; AL r21 10; AL r22 5; AYGIT r22 r20 7; ${koy(22)}
    AYGIT r12 r10 8; ${koy(12)}
    TOPLA r10 r10 65; AL r11 4; AYGIT r12 r10 8; ${koy(12)}
    TOPLA r10 r10 64; AL r11 10; AYGIT r12 r10 8; ${koy(12)}
    TOPLA r10 r10 64; AL r11 0; AYGIT r12 r10 8; ${koy(12)}
    AL r21 3; AYGIT r22 r20 7
    AL r11 100; AYGIT r12 r10 8; ${koy(12)}
    ${DUR}`,

  // --------------------------------------------------------------- ötekiler
  // k'nin 5. ve 6. bitleri yok sayılır; y'si olmayan komutlarda sayı işareti de.
  boş_bitler: `
    ${BAŞ}
    AL r1 5; AL r2 3
    ${her([0x20, 0x40, 0x60], (b) => `
    SÖZCÜK ${b}+0x02010303; ${koy(3)}                  # TOPLA r3 r1 r2
    SÖZCÜK ${b}+0xfe010384; ${koy(3)}                  # ÇIKAR r3 r1 -2
    SÖZCÜK ${b}+0xfffe0301; ${koy(3)}                  # AL r3 -2
    SÖZCÜK ${b}+0xfffd0381; ${koy(3)}                  # AL r3 -3, sayı işaretiyle
    SÖZCÜK ${b}+0x02580397 ${b}+0x02580496; ${koy(4)}  # GENELE r3 600, GENELDEN r4 600
    SÖZCÜK ${b}+0x00015598; AL r5 111; ${koy(5)}       # GİT 1
    SÖZCÜK ${b}+0x77660382 0x00010018; ${koy(3)}       # UZUN r3
    SÖZCÜK ${b}+0x00010199; AL r5 1; ${koy(5)}         # SIFIRSA r1 1: atlamaz
    SÖZCÜK ${b}+0x0001019a; AL r5 2; ${koy(5)}         # DOLUYSA r1 1: atlar
    SÖZCÜK ${b}+0x0000079b+iş*0x10000; ${koy(7)}       # ÇAĞIR 7 iş
    AL r8 iş; SÖZCÜK ${b}+0x9908079c; ${koy(7)}`)}      # ÇAĞIRT 7 r8
    ${DUR}
  iş: TOPLA r1 r1 1; SÖZCÜK 0xf7aa55fd`,       // DÖN -9

  // Kendi komutlarını değiştiren program: yeni hâli hemen geçerlidir.
  değiştir: `
    ${BAŞ}
    AL r1 0; UZUN r9 yama*4; UZUN r8 sonra*4; AL r7 256
  tur: YAZ r1 r9 3                           # bir sonraki komutun sayısı
  yama: TOPLA r2 r1 0
    ${koy(2)}
    OKU4 r3 r8 0; TOPLA r3 r3 r7; YAZ4 r3 r8 0
  sonra: AL r10 1234                         # her turda bir sonraki yazmaca
    TOPLA r1 r1 1; KÜÇÜK r4 r1 20; DOLUYSA r4 tur
    UZUN r5 0x00630001; GENELE r5 işte       # AL r0 99
    ÇAĞIR 40 işte; ${koy(40)}
    UZUN r6 örnek*4; UZUN r7 işte*4; AL r4 8; KOPYALA r7 r6 r4
    ÇAĞIR 40 işte; ${koy(40)}
    ${DUR}
  işte: AL r0 1; DÖN r0
  örnek: AL r0 -300; DÖN 55`,
};

// Bir öbeğin en çok kaç komut yürütüleceği ve açılış belleği
export function öbekProgramı(ad) {
  const m = ÖBEKLER[ad], [metin, sınır] = Array.isArray(m) ? m : [m, 1000000];
  return { sınır, metin, veri: çevir(metin) };
}
