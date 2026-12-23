// Gravür: kâğıttaki damlaların çapında saklı resim.
//
// Damlanın yeri veriyi, çapı resmi taşır. Resmi bir program çizer; o program makinenin içinde
// de vardır (gravur.kalem). Bu dosya onun birebir karşılığıdır: aynı işler, aynı adlar, yalnızca
// 32 bitlik tam sayılar. İkisi aynı baytları üretir; bunu sina.mjs denetler.
//
// Tek bir fırça vardır: bir eğri boyunca yürüyen, genişliği değişen bir şerit. Şeridin
// "malzemesi" (manto, kol, yaprak …) her noktanın tonunu ve taramasını söyler; ton, oyma
// kalemiyle kazınmış gibi kalınlaşıp incelen çizgilere döner. Şeritler gravur.txt dosyasındadır;
// onu eskiz.mjs üretir, bu dosyanın sonuna da yazar.

// Tuval, kâğıttaki dört yapraktır, aralarındaki boşlukla birlikte. Birim: göze.
export const EN = 703, BOY = 927;

// ---- makinede hazır bulunan işler (kaynak/cekirdek.kalem, kaynak/sayilar.kalem)

const kesir = (x, y) => Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536) | 0;   // x *. y
const böl = (x, y) => x / y | 0;                                                           // x / y
const büyüğü = (a, b) => a > b ? a : b;
const küçüğü = (a, b) => a < b ? a : b;
const mutlak = x => x < 0 ? -x : x;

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
const sin = a => Sinüs[a & 4095], kos = a => Sinüs[a + 1024 & 4095];

// ==== çekirdek ====

// Malzemeler: 0 kâğıt, 1 mürekkep, 2 göz akı; ötekiler taranır. 4 ve 5, vantuzlu koldur.
const KOL = 3, YÜZGEÇ = 6, TÜY = 7, MANTO = 8, KAPAK = 9, YAPRAK = 10, UÇ = 11;

let Tuval, Tuval_eni, Tuval_sonu, Ölçek;   // ölçek 256 iken bir göze bir noktadır
let Enine_adım;
let Yol, Işık, Dip, Kıvrım, Kırışık;       // fırçanın her adımda değişen değerleri

const salınım = a => sin(a << 4) >> 8;       // tam tur 256, genlik 256

// Oyma çizgi: ton 0 … 255; evre, çizginin neresinde olduğumuzdur (iki çizginin arası 256).
function oyma(ton, evre) {
  evre &= 255;
  if (evre > 127) evre = 255 - evre;
  ton = 128 + ((ton - evre * 2) * Ölçek >> 6);
  if (ton < 0) return 0;
  if (ton > 255) return 255;
  return ton;
}

// Şeridin bir noktasının koyuluğu, 0 … 255; eksiyse tuvale dokunulmaz.
// m: malzeme; t: enine yer, kenarlar ±256; w: yarı genişlik (1/256 göze).
function boyası(m, t, w) {
  const a = t < 0 ? -t : t, s = Yol;       // s: şeridin başından uzaklık (1/16 göze)
  let k = w * (256 - a) >> 8, f;           // k: kenara uzaklık, dışarıda eksi
  if (m < KOL) {
    if (k < 0) return (m >> 1) * 256 - 1;
    return (m & 1) * 255;
  }
  if (m === YÜZGEÇ) {
    k = 212 - (Kıvrım * 3 >> 4) - t;      // dalgalı dış kenar
    if (k < 0) return -1;
    if (k < 14) return 0;
    f = Kıvrım * büyüğü(110 - t, 0) >> 8;
    if (t > 0) f -= Kıvrım * t >> 9;
    return oyma(84 + f, (s * 9 >> 2) + (Kırışık * (t + 256) >> 10));
  }
  if (m === TÜY) {
    f = mutlak((s * 3 >> 1 & 255) - 128);
    return 256 * (k >= 0 && t < 250 - (f * 3 >> 1)) - 1;
  }
  const y = t * t >> 9, g = t * Işık >> 8;
  if (m === MANTO && s > 3600) {           // yaka: dalgalı ön kenar
    f = 4040 + y * 2 + (salınım(64 + (t * 5 >> 2)) * 3 >> 2) - s;
    if (f < 0) return -1;
    if (f < 170) return f > 60 && f < 130 ? 0 : 255;
  }
  if (k < 640) {                           // kontur, dışında ak bir hale
    if (k >= 0) return 255;
    return m < YÜZGEÇ && Dip > 242 ? -1 : 0;
  }
  if (m < YÜZGEÇ) {
    if (m > KOL && s > 1919 && s < 5280) {                      // vantuzlar
      f = s % 240 - 120; k = (t * w >> 12) * (m * 2 - 9) - (w >> 5);
      k = f * f + k * k;
      if (k < 12000) return k > 6800 || k < 900 ? 255 : 0;
    }
    return oyma(Dip + ((y - g) * 230 >> 8), (s * 7 >> 2) + y * 2);
  }
  if (m === MANTO) {
    f = (s * 13 >> 5) + (salınım((t >> 1) + (s >> 4)) >> 2) + (salınım(t + 60) >> 4);
    f = salınım(f) + (salınım(f * 2 + (t >> 1) + 20) >> 1);
    return oyma(92 + (f * (256 - y) >> 9) + ((y - g) * 150 >> 8), t * 15);
  }
  if (m === KAPAK) return oyma(120 - (g >> 1), t * 5 >> 1);
  k = a * w >> 8;                          // orta çizgiye uzaklık
  if (m === YAPRAK) {
    if (k < 390) return 255;
    return oyma(130 - 90 * (t > 0), (s * 3 >> 1) + (k >> 4));
  }
  f = (s >> 4) - 66;                       // yazı ucu: delik, yarık, mürekkepli burun
  if (f * f + (k * k >> 16) < 60 || s > 1060 && k < 430 || s > 2180) return 255;
  return oyma(20 - (g >> 1), s * 7 >> 2);
}

const Noktalar = new Int32Array(300);      // şeridin noktaları: x, y, yarı genişlik (1/256 göze)
const Katsayı = new Int32Array(12);

// Eğri parçasının u'daki yeri ve gidişi (0 <= u < 1.0); k: 0 x, 1 y, 2 genişlik.
const eğri = (k, u) => kesir(kesir(kesir(Katsayı[k + 9], u) + Katsayı[k + 6], u) + Katsayı[k + 3], u) + Katsayı[k] >> 1;
const eğim = (k, u) => kesir(kesir(Katsayı[k + 9] * 3, u) + Katsayı[k + 6] * 2, u) + Katsayı[k + 3] >> 5;

// Şeridi (x, y) noktasında boydan boya keser, kesiti boyar; (nx, ny) enine doğrultudur.
function kesit(m, x, y, nx, ny, w) {
  Işık = -(nx * 5 + ny * 7 >> 11);         // ışık sol üstten gelir
  const en = Tuval_eni, son = Tuval_sonu, k = w + 640;
  x = (x - kesir(nx, k)) * Ölçek;          // 1/65536 nokta
  y = (y - kesir(ny, k)) * Ölçek;
  nx = nx * 23 >> 5;                       // adım: 23/32 nokta
  ny = ny * 23 >> 5;
  let q = -k;
  while (q <= k) {
    const v = boyası(m, böl(q << 8, w), w);
    if (v >= 0) {
      const p = (y >> 16) * en + (x >> 16);
      if (p < son) Tuval[p] = v;
    }
    q += Enine_adım; x += nx; y += ny;
  }
}

// n noktadan geçen bir eğri boyunca m malzemesinden bir şerit çeker, istenirse aynadaki eşini de.
function şerit(m, n, ayna) {
  let s = 0;
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < 3; k++) {          // Catmull–Rom: her noktanın üstünden geçer
      const p = i * 3 + k, a = Noktalar[p], b = Noktalar[p + 3], c = Noktalar[p + 6], d = Noktalar[p + 9];
      Katsayı[k] = b * 2;
      Katsayı[k + 3] = c - a;
      Katsayı[k + 6] = a * 2 - b * 5 + c * 4 - d;
      Katsayı[k + 9] = (b - c) * 3 - a + d;
    }
    let u = 0;
    while (u < 65536) {
      const dx = eğim(0, u), dy = eğim(1, u), l = karekök(dx * dx + dy * dy) + 1, w = eğri(2, u);
      if (w > 0) {
        const x = eğri(0, u), y = eğri(1, u), nx = böl(-dy << 16, l), ny = böl(dx << 16, l);
        Yol = s >> 4;
        Dip = 46 + (büyüğü(y - 480 * 256, 0) * 85 >> 14) + büyüğü(330 - (Yol >> 1), 0);
        Kıvrım = salınım(Yol * 9 >> 5);
        Kırışık = salınım((Yol * 9 >> 5) + 64);
        kesit(m, x, y, nx, ny, w);
        if (ayna) kesit(m, EN * 256 - 1 - x, y, -nx, ny, w);
      }
      let h = böl(32768, Ölçek);           // boyuna adım: yarım nokta
      if (w < 2560) h >>= 1;               // ince şerit keskin döner
      s += h;
      u += küçüğü(böl(h << 12, l), 8192);
    }
  }
}

// Mürekkep bulutu: yatık çizgiler ebru gibi burulur. Girdaplar x, y, yarıçap, dönüş dörtlüleridir;
// x resmin düşey ekseninden ölçülür, girdaplar iki yanda birbirinin aynadaki eşidir.
const Girdaplar = [-291, 74, 116, 215, -337, 262, 92, -215, -279, 502, 126, 215, -141, 4, 76, -215,
  -351, 392, 72, 215];

function bulut() {
  const g = (Tuval_eni >> 2) + 2, n = (böl(Tuval_sonu, Tuval_eni) >> 2) * g + g * 2;
  const d = new Int32Array(n * 2);         // her dört noktada bir ton ve evre
  for (let i = 0; i < n; i++) {
    let x = böl(i % g << 16, Ölçek) - 351 * 64, y = böl(böl(i, g) << 16, Ölçek);       // 1/64 göze
    const yan = 1 - 2 * (x > 0);
    x *= yan;
    let alt = 0;                                                // kolların altı ak kalsın
    if (x > -261 * 64) alt = büyüğü(y + (x * 5 >> 4) - 428 * 64, 0) * 9 >> 6;
    for (let j = 0; j < 20; j += 4) {
      const r = Girdaplar[j + 2] << 6, dx = x - (Girdaplar[j] << 6), dy = y - (Girdaplar[j + 1] << 6);
      if (mutlak(dx) < r && mutlak(dy) < r) {
        const f = 4096 - böl(karekök(dx * dx + dy * dy) << 12, r);
        if (f > 0) {
          const a = (f * f >> 12) * Girdaplar[j + 3] >> 8;
          x += kesir(dx, kos(a)) - kesir(dy, sin(a)) - dx;
          y += kesir(dx, sin(a)) + kesir(dy, kos(a)) - dy;
        }
      }
    }
    const p = böl(x, 384), q = böl(y - 276 * 64, 352);
    const t = 590 - (p * p + q * q >> 3);                       // koyuda da kıl gibi ak çizgiler kalsın
    d[i] = küçüğü(t, (t >> 4) + 222 + 33 * (Ölçek < 200)) - alt;
    d[n + i] = (y * 5 >> 4) + (salınım((x * yan >> 6) + (y >> 7) + 95) >> 1);
  }
  const ara = (i, v) => d[i] * (4 - v) + d[i + g] * v;
  for (let p = 0, y = 0; p < Tuval_sonu; y++) {
    let i = (y >> 2) * g, a = ara(i, y & 3) * 4, b = ara(i + n, y & 3) * 4, da, db;
    for (let x = 0; x < Tuval_eni; x++) {
      if (!(x & 3)) {
        i++;
        da = ara(i, y & 3) - (a >> 2); db = ara(i + n, y & 3) - (b >> 2);
      }
      Tuval[p++] = oyma(a >> 4, b >> 4);
      a += da; b += db;
    }
  }
}

const adımı = h => (h - 80) * (mutlak(h - 80) + 14) * 10;

// Gravürü çizer. Tuval, en × boy bayttır ve resmin sol üst köşesinden başlar; en = 703 · ölçek / 256
// olmalıdır, boy küçük olursa resmin altı kesilir. "sonra" verilirse her şeritten sonra çağrılır:
// resmin çizilişi seyredilebilsin diye.
//
// Çizimin her satırı bir şerittir: malzemesi ("0" … ";" ya da aynadaki eşiyle birlikte "@" … "K"),
// ilk noktanın x ve y'si (ikişer harf, yarım göze), genişliği; sonra her nokta için dx, dy, genişlik.
// Her harf bir sayıdır: "#" 0, "}" 90. Adımlar küçükken ince, büyürken kabadır.
export function gravür(tuval, en, boy, ölçek, çizim = ÇİZİM, sonra = null) {
  Tuval = tuval; Tuval_eni = en; Tuval_sonu = en * boy; Ölçek = ölçek;
  Enine_adım = böl(47104, ölçek);
  bulut();
  const harf = k => çizim.charCodeAt(k) || 0;
  let c = 0;
  while (harf(c)) {
    const m = harf(c);
    let n = 0, x = harf(c + 1) * 91 + harf(c + 2) - 3220 << 7, y = harf(c + 3) * 91 + harf(c + 4) - 3220 << 7;
    c += 5;
    for (;;) {
      const w = harf(c) - 35;
      n++;
      Noktalar[n * 3] = x; Noktalar[n * 3 + 1] = y; Noktalar[n * 3 + 2] = w * w * 4;
      c++;
      if (harf(c) < 35) break;
      x += adımı(harf(c)); y += adımı(harf(c + 1));
      c += 2;
    }
    if (harf(c)) c++;                      // satır sonu
    for (let k = 0; k < 3; k++) { Noktalar[k] = Noktalar[k + 3]; Noktalar[n * 3 + 3 + k] = Noktalar[n * 3 + k]; }
    şerit(m & 15, n, m >> 6);
    if (sonra) sonra();
  }
}

// ==== çekirdek sonu ====

let hazır = null;
// Kâğıttaki (x, y) gözesinin koyuluğu, 0 … 255. Yaprak aralarındaki boşluk da tuvalin parçasıdır.
export function koyuluk(x, y) {
  if (!hazır) { hazır = new Uint8Array(EN * BOY); gravür(hazır, EN, BOY, 256); }
  return hazır[y * EN + x];
}

//<ÇİZİM
export const ÇİZİM = "F*V$Z?7JQ2eU8mVBrXMqV^oQdf@\n;%I(t;R>BL:IG8IC7@E>5G@#\n:/}(t5R@:S@FY8O\\7K\\8?X<#\nC(h-1;0k>+I?14>@.<`/<e7?V;AQE>PI#\n0%x#g#^Y2X]8M]9G[8BW2BJ#\n4)9,l</fL(eM.pI=uC_q<gX8_=5B>1<^.@l.Jg.\\e-La9Hj9PV#UC-Z;-^@3\\X9Nc9Jc9OV#UC-Z;-^A3\\W9Nd9M_9X[5^E-\n5,4,l<qfLxeMspIbuCAo<9Y8A>5_>1c^.Xk.>i.Dc1Jf9Gk9Hk9OV#Z6-\\4-`<3_X9Tc9Ec7AX3CH-\n3)Y,(<8uM8xJ?wBNo8Ke1Ef.?`1Nb9Kb9V^7]P1_?-]7-Ka9Jd9X]5_D-\n3+o,(<huMhxJ`wBMo8bi.`f-Me-W\\-_I-[C1JE3BX7Dc9Tb9]X5`D-\n3**+C;=rK?{KEzEZr;Tj1;l1Nc9Ih9OV#UA-[<-^@3[U8RY5\n3+C+C;crKa{K^zE[p;[t9Ik9Ij9OT#VA-];-`B3XZ7D^3AV-[X5W_9ZY5^E-\n3*X*J3FsGD|JI}GYw;In1Ag-Me-W]-_H-[C1JE3BX7Dc9Tb9]X5aD-\n3*p*J3ZsG\\|JW}GOw;Yt9Hk9Ii9PW#V@-];-`C3WY7D^3AW-\\X5V_9ZY5^E-\n1&r3E#MY5NX8OW#\n1'k3E#MY5NX8OW#\n1&6/A+P[+\n1&6/P#PfBPTD\n1&608?P[?\n1&60ODPUD\n1&60V@P^@\n1&60tCPUC\n1&60{APfAP_C\n0&'0<+PS.PW.\n0&'0\\+PS/PY/\n0&60<+PS.PW.\n0&60\\+PS/PY/\n0&E0<+PS.PW.\n0&E0\\+PS/PY/\n0&-17+PW+\n0&A1Q+PW+\n1/'1A+P\\+\n1/'1U#PU3PV5PX3\n1/'1s;PS;\n1/'1w7P^7\n1/'28FPSDPZD\n0.j2B,PU,\n0.z2B,PU,\n0//2B,PU,\n0/?2B,PU,\n1%M2.#gS1hM#\n1%e2B#dS1cM#\n1%k2T#^S1^M#\n1.F2X#fS1eM#\n1.T2h#aS1`M#\n1.r2x#ZS1[M#\n7/B0,/XJ6[G=\\L=^V-\n7.70K-[D=\\L=\\Q6ZQ/\n1/?0N1PZ1UY/P[-\n1/I0K1WX1VY/PY-\n1/80$/RT6QV6SX2RV5RU4\n1/3/j*QS2QT4QT1RT/\nI&D+k#`e?i`FjNEh><_;#\nI&<+w#^9?h<HkKIj`Abi#\nB&\\+k#[LEeLRfOTfPM_SA\\S#\nA''*|;Sc;Za;^T;_=:^c;_M;Z?;T>;\nA&T+o+^;8eC<gL<f[:eg+\n@'-+O#TZ1WY+\n8*d$S.PXSP`cPgpPozPr|Po{PnuPes\n";
//ÇİZİM>
