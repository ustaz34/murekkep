// Gravür: kâğıttaki damlaların çapında saklı resim.
//
// Damlanın yeri veriyi, çapı resmi taşır. Resmi bir program çizer; o program makinenin içinde
// de vardır (gravur.kalem), bu dosya onun birebir karşılığıdır: aynı işler, aynı adlar, yalnızca
// 32 bitlik tam sayılar. İkisi aynı baytları üretir.
//
// Tek bir fırça vardır: bir eğri boyunca yürüyen, genişliği değişen bir şerit. Şeridin
// "malzemesi" (manto, kol, yaprak …) her noktanın tonunu ve taramasını söyler; ton, oyma
// kalemiyle kazınmış gibi kalınlaşıp incelen çizgilere döner. Şeritler çizim metnindedir
// (gravur.txt); onu eskiz.mjs üretir ve bu dosyanın sonuna da yazar.

// Tuval kâğıttaki dört yapraktır, aralarındaki boşlukla birlikte. Birim: göze.
export const EN = 703, BOY = 927;

// ---- makinede hazır bulunan işler (kaynak/cekirdek.kalem, kaynak/sayilar.kalem)

const kesir = (x, y) => Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536) | 0;   // x *. y
const böl = (x, y) => x / y | 0;
const büyüğü = (a, b) => a > b ? a : b;
const küçüğü = (a, b) => a < b ? a : b;

function karekök(n) {
  let r = 0, b = 1 << 30;
  while (b > n) b >>= 2;
  while (b) {
    if (n >= r + b) { n -= r + b; r = (r >> 1) + b; } else r >>= 1;
    b >>= 2;
  }
  return r;
}

const Sinüs = new Int32Array(4096);        // tam açı 4096, genlik 65536
for (let i = 0; i < 1025; i++) {
  const x = i << 6, k = kesir(x, x);
  const s = kesir(x, 102944 - kesir(k, 42336 - kesir(k, 5210 - kesir(k, 282))));
  Sinüs[i] = s; Sinüs[2048 - i] = s; Sinüs[2048 + i] = -s; Sinüs[4096 - i & 4095] = -s;
}
const sin = a => Sinüs[a & 4095];

// ---- çizer

// Malzemeler: 0 kâğıt, 1 mürekkep, 2 göz akı; ötekiler taranır. 4 ve 5: vantuzlu kol.
const KOL = 3, YÜZGEÇ = 6, TÜY = 7, MANTO = 8, KAPAK = 9, YAPRAK = 10, UÇ = 11;

let Tuval, Tuval_eni, Tuval_sonu, Ölçek;   // ölçek 256 iken bir göze bir noktadır
let Keskin;                                // oyma çizginin kenar yumuşaklığı
let Yol, Işık, Dip, Kıvrım, Kırışık;       // fırçanın adım başına değerleri

const dalga = a => sin(a << 4) >> 8;       // tam tur 256, genlik 256

// Oyma çizgi: ton 0 … 255; evre, çizginin neresinde olduğumuzdur (iki çizgi arası 256).
function oyma(ton, evre) {
  evre &= 255;
  if (evre > 127) evre = 255 - evre;
  ton = 128 + (ton - evre * 2) * Keskin;
  if (ton < 0) return 0;
  if (ton > 255) return 255;
  return ton;
}

// Şeridin bir noktasının koyuluğu, 0 … 255; eksiyse tuvale dokunulmaz.
// m: malzeme, t: enine yer (kenarlar ±256), w: yarı genişlik (1/256 göze).
function boyası(m, t, w) {
  const a = t < 0 ? -t : t, s = Yol;       // s: şeridin başından uzaklık (1/16 göze)
  let k = w * (256 - a) >> 8, f;           // k: kenara uzaklık; dışarıda eksi
  if (m < KOL) return k < 0 ? (m >> 1) * 256 - 1 : (m & 1) * 255;
  if (m === YÜZGEÇ) {
    k = 212 - (Kıvrım * 48 >> 8) - t;                         // dalgalı dış kenar
    if (k < 14) return (k >> 31) & -1;
    f = büyüğü(110 - t, 0) * Kıvrım >> 8;
    if (t > 0) f -= Kıvrım * t >> 9;
    return oyma(84 + f, (s * 9 >> 2) + (Kırışık * (t + 256) >> 10));
  }
  if (m === TÜY) {
    f = (s * 3 >> 1 & 255) - 128;
    return k < 0 || t > 250 - ((f < 0 ? -f : f) * 3 >> 1) ? -1 : 255;
  }
  const y = t * t >> 8, g = t * Işık >> 8;
  if (m === MANTO && s > 3600) {                              // yaka: dalgalı ön kenar
    f = 4040 + y + (dalga(64 + (t * 5 >> 2)) * 6 >> 3) - s;
    if (f < 0) return -1;
    if (f < 170) return f > 60 && f < 130 ? 0 : 255;
  }
  if (k < 640) return k >= 0 ? 255 : m < YÜZGEÇ && Dip > 242 ? -1 : 0;     // kontur, dışında ak bir hale
  if (m < YÜZGEÇ) {
    if (m > KOL && s > 1919 && s < 5280) {                    // vantuzlar
      f = s % 240 - 120; k = (t * w >> 12) * (m * 2 - 9) - (w >> 5);
      k = f * f + k * k;
      if (k < 12000) return k > 6800 || k < 900 ? 255 : 0;
    }
    return oyma(Dip + ((y >> 1) - g) * 230 / 256, (s * 7 >> 2) + y);
  }
  return 0;
}
