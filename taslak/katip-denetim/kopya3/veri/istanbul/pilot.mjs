#!/usr/bin/env node
// Benzetimli pilotlar: uçuş modelinde (ucus.mjs) değişik yolları dener, sonuçlarını yazar. Oyunun
// dengesini tutar: dümdüz giden Doğancılar'a yetişmemeli, sıcak havada yükselen inebilmelidir.
//
//   node veri/istanbul/pilot.mjs
//
// Yalnız geliştirirken kullanılır; bu yüzden kesirli sayılarla yazılmıştır.
import { dünyaKur } from './motor.mjs';
import { U, UÇUYOR, MEYDANDA, VARIŞ, korkuluğaÇık, atla, adım, uzaklık, puan } from './ucus.mjs';

const R = 65536, LODOS = 4.2, ADIM = 2048;               // lodosun doğuya ve kuzeye hızı (m/s); 1/32 s
const kırp = (x, a = 1) => Math.max(-a, Math.min(a, x));
const hata = (yön) => {                                  // istenen yönden ne kadar sapık? (radyan)
  const e = yön - (U.yön >> 8 & 65535) / R * 2 * Math.PI;
  return Math.atan2(Math.sin(e), Math.cos(e));
};
// Yer üstündeki yolu hedefe baksın diye burnu rüzgâra çevirir.
const hedefe = (dx, dy, hız) => {
  const u = Math.hypot(dx, dy) || 1, yan = (dx - dy) / u * LODOS;
  return kırp(hata(Math.atan2(dx, dy) + Math.asin(kırp(yan / hız, 0.95))) * 2.5);
};
// Ortası (-dx, -dy) kadar ötede olan r yarıçaplı çemberde sağa döner; "yatış" sürekli eklenen dümendir.
const çemberde = (dx, dy, r, hız, yatış) => {
  const u = Math.hypot(dx, dy) || 1, sapma = (u - r) / r * 1.2;
  const x = (dy - dx * sapma) / u, y = (-dx - dy * sapma) / u, n = Math.hypot(x, y);
  return kırp(hata(Math.atan2(x / n * hız - LODOS, y / n * hız - LODOS)) * 2 + yatış);
};

// yol: { x, y, r } yanından geç; { x, y, çık } üstünde dönerek "çık" metreye yüksel; { hız } meydana in
function uç(yol) {
  korkuluğaÇık(); atla();
  let n = 0;
  for (let t = 0; t < 32 * 600 && U.hâl === UÇUYOR; t++) {
    const p = yol[n], hız = U.hız / R, [hx, hy] = p.x === undefined ? VARIŞ : [p.x, p.y];
    const dx = hx - U.x / R, dy = hy - U.y / R, d = Math.hypot(dx, dy);
    let istenen = p.hız ?? 13.3;                         // en iyi süzülüş hızı
    if (p.çık) {
      U.sağa = çemberde(-dx, -dy, 55, hız, 0.45) * R;
      if (U.z / R > p.çık) n++;
    } else if (p.x !== undefined) {
      U.sağa = hedefe(dx, dy, hız) * R;
      if (d < p.r) n++;
    } else {
      const h = U.yüksek / R, yeter = 8 + d / 10;        // meydana varmaya yetecek yükseklik
      U.sağa = (h > yeter + 22 && d < 230 ? çemberde(-dx, -dy, 120, hız, 0.3) : hedefe(dx, dy, hız)) * R;
      if (d < 230 && h > yeter + 30) istenen = 16;       // fazlası varsa dönerek, hızlanarak harcar
      if (h < 7) { istenen = 9; U.sağa /= 2; }           // yere değerken burnu kaldırır
    }
    U.sağa = Math.round(U.sağa);
    U.öne = Math.round(kırp((istenen - hız) * 0.12) * R);
    adım(ADIM);
  }
  return { hâl: U.hâl, süre: U.süre >> 16, uzak: uzaklık(), puan: puan() };
}

const TOPHANE = { x: 450, y: 290 };
const YOLLAR = [                                         // adı, yolu, meydana inmeli mi?
  ['dümdüz, 13 m/s', [{}], false],
  ['dümdüz, 17 m/s', [{ hız: 17 }], false],
  ["Tophane'nin üstünden, dönmeden", [{ ...TOPHANE, r: 60 }, {}], false],
  ["Tophane'de 235 metreye", [{ ...TOPHANE, r: 90 }, { ...TOPHANE, çık: 235 }, {}], true],
  ["Tophane'de 300 metreye", [{ ...TOPHANE, r: 90 }, { ...TOPHANE, çık: 300 }, {}], true],
  ["Tophane'de 280 metreye, sonra Fındıklı", [{ ...TOPHANE, r: 90 }, { ...TOPHANE, çık: 280 }, { x: 1480, y: 760, r: 90 }, {}], true],
];

dünyaKur();
let kötü = 0;
for (const [ad, yol, inmeli] of YOLLAR) {
  const s = uç(yol), tamam = (s.hâl === MEYDANDA) === inmeli;
  if (!tamam) kötü++;
  console.log(`${ad.padEnd(40)} ${['', 'havada kaldı', 'denize düştü', 'karaya indi', 'meydana indi'][s.hâl].padEnd(13)}`
    + `${String(s.uzak).padStart(5)} m uzakta  ${String(s.puan).padStart(4)} puan  ${s.süre} s  ${tamam ? '' : 'DENGE BOZUK'}`);
}
process.exit(kötü ? 1 : 0);
