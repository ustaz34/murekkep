// Hezarfen'in uçuşu: tam sayılarla küçük bir planör modeli (kurallar motor.mjs'deki gibi).
//
// Hava hızı iki parçadır: yatay (hız) ve dikey (dik). Dümen burnun açısını buyurur; hücum açısı,
// burun ile uçuş yolunun arasındaki açıdır; taşıma ve sürükleme ondan ve hızdan doğar. Kulenin
// boşluğuna düşüp hız kazanmak, dalıştan çıkarken yükselmek, burnu fazla kaldırınca düşmek
// (hız kaybı) ayrıca yazılmadı: denklemlerden kendiliğinden çıkar. Kulenin tepesinden Doğancılar'a
// 3,3 km'dir; 1:14 süzülen kanatla dümdüz gidilirse varılmaz. Lodos arkadan iter, ocakların
// üstünde ve lodosa bakan yamaçlarda hava yükselir; martılar yerini gösterir.
import { mf, bol, seç, mutlak, sn, ks, karma, zemin, kara, S, H, SICAKLAR, SICAKLIK } from './motor.mjs';

export const VARIŞ = [3234, -749], MEYDAN_YARIÇAPI = 78;
export const U = {
  x: 0, y: 0, z: 0, yön: 0, hız: 0, dik: 0, yat: 0, burun: 0, yük: 0, // yer (m), yön (24.8), hızlar (m/s), yatış, burnun eğimi, kanadın yükü (g)
  hava: 0, yüksek: 0, süre: 0, hâl: 0,                   // havanın dikey hızı, yerden yükseklik, geçen süre (16.16 s), hâl
  sağa: 0, öne: 0,                                       // dümen: -1..1 (16.16); öne: burnu bastır
};
export const KORKULUKTA = 0, UÇUYOR = 1, SUDA = 2, KARADA = 3, MEYDANDA = 4;
const LODOS = 275000;                                    // rüzgârın doğuya ve kuzeye bileşeni: 4,2 m/s
const YERÇEKİMİ = 642908;                                // 9,81 m/s²

export function korkuluğaÇık() {
  U.x = 0; U.y = -20 << 16; U.z = 212 << 16; U.yön = 18500 << 8; U.hız = 5 << 16; U.dik = 0; U.yat = 0; U.burun = -9000;
  U.hava = 0; U.süre = 0; U.sağa = U.öne = 0; U.hâl = KORKULUKTA; U.yüksek = 100 << 16;
  H.burun = 46000; H.esneme = 2600; H.yat = 0;
}
export function atla() { U.hâl = UÇUYOR; }

// (x, y) metrede, z yüksekliğinde havanın dikey hızı (16.16 m/s)
export function yükselen(x, y, z) {
  let a = zemin(x + 42, y + 42) - zemin(x - 42, y - 42), b = z - zemin(x, y), w = seç(kara(), 0, -10000);
  b = 65536 - bol(b, 200);                               // yamaç rüzgârı yerden yükseldikçe zayıflar
  if (b > 65536) b = 65536;
  if (b > 0) w += mf(a, b) * seç(a > 0, 5, 2) >> 6;      // lodosun önündeki yamaç kaldırır, ardındaki bastırır
  for (let i = 0; i < SICAKLIK; i += 4) {         // ocakların, çarşıların üstündeki sıcak hava
    const dx = x - SICAKLAR[i], dy = y - SICAKLAR[i + 1], r = SICAKLAR[i + 2];
    if (mutlak(dx) > r || mutlak(dy) > r) continue;
    a = r * r - dx * dx - dy * dy;
    if (a > 0) w += bol(a << 10, r * r) * SICAKLAR[i + 3] * seç(z < 300 << 16, 16, seç(z < 380 << 16, 7, 0));
  }
  return w;
}
export function adım(d) {                                // d saniye (16.16, en çok 1/32) ilerlet
  if (U.hâl !== UÇUYOR) return;
  let ca, cs, v, k, a, b;
  U.burun += mf(-4680 - mf(U.öne, seç(U.öne > 0, 26000, 7500)) - U.burun, d * 4);
  ca = 62000 + (U.burun - bol(U.dik << 8, U.hız >> 8)) * 5; // hücum açısı = burun - yolun eğimi
  if (ca < -16000) ca = -16000;
  if (ca > 150000) ca = 150000;
  cs = 2228 + mf(mf(ca, ca), 2458);                      // sürükleme = asalak + taşımadan doğan
  if (ca > 88000) {                                      // hücum açısı fazla: akış kopar, burun kendiliğinden düşer
    a = ca - 88000; cs += a >> 1; ca -= a + (a >> 1); U.burun -= mf(a, d * 8);
  }
  v = U.hız + bol(mf(U.dik, U.dik) << 7, U.hız >> 8);    // |hava hızı|
  k = mf(v, 388);                                        // v / 13²; 13 m/s'de taşıma katsayısı 1 ağırlığı taşır
  a = mf(k, U.hız); b = mf(k, U.dik);
  U.yük = mf(ca, k);
  U.yön += mf(mf(U.yük, sn(U.yat)), d * 399);
  ca = mf(ca, ks(U.yat)); v = mf(YERÇEKİMİ, d);
  U.hız -= mf(v, mf(cs, a) + mf(ca, b));
  U.dik += mf(v, mf(ca, a) - mf(cs, b) - 65536);
  if (U.hız < 4 << 16) U.hız = 4 << 16;
  if (U.dik < -15 << 16) U.dik = -15 << 16;
  U.yat += mf(mf(U.sağa, 8000) - U.yat, d * 2) + 1;      // +1: aşağı kesmenin yana çekmesini dengeler
  U.hava += mf(yükselen(U.x >> 16, U.y >> 16, U.z) - U.hava, d * 2);
  a = U.yön >> 8;
  U.x += mf(mf(U.hız, sn(a)) + LODOS, d); U.y += mf(mf(U.hız, ks(a)) + LODOS, d); U.z += mf(U.dik + U.hava, d);
  U.süre += d;
  a = zemin(U.x >> 16, U.y >> 16); b = kara();
  if (!b) a = 0;
  U.yüksek = U.z - a;
  if (U.yüksek > 2 << 16) return;
  U.z = a + (2 << 16);
  U.hâl = seç(b, seç(uzaklık() < MEYDAN_YARIÇAPI, MEYDANDA, KARADA), SUDA);
}
export function uzaklık() {                              // Doğancılar'a kuş uçuşu (m)
  const x = mutlak(VARIŞ[0] - (U.x >> 16)), y = mutlak(VARIŞ[1] - (U.y >> 16));
  let a = seç(x > y, x, y), b = seç(x > y, y, x);
  a += bol(b * b, a * 2 + 1);                            // |(a, b)| yaklaşığı: b < a için hata < %2
  return a - bol(bol(b * b, a + 1) * b, a * 8 + 1);
}
// İnişin puanı (0..1000). Meydanda: 600 + ortaya yakınlık (234), yumuşaklık (100), düzgünlük (66).
// Karada: yakınlığa göre en çok 400. Suda: 0.
export function puan() {
  if (U.hâl < KARADA) return 0;
  const d = uzaklık(), a = 100 - (mutlak(U.dik + U.hava) >> 13) * 5, b = 66 - (mutlak(U.yat) >> 6);
  if (U.hâl === KARADA) return seç(d < 1600, 400 - (d >> 2), 0);
  return 600 + (MEYDAN_YARIÇAPI - d) * 3 + seç(a > 0, a, 0) + seç(b > 0, b, 0);
}
export function kamerayaKoy(d) {                         // motorun kamerasını ve kanatları uçuşa göre kur
  const e = bol(U.dik << 8, U.hız >> 8);                 // uçuş yolunun eğimi
  S.x = U.x; S.y = U.y; S.z = U.z + 340000; S.yön = U.yön >> 8 & 65535; S.yat = U.yat * 3 >> 3;
  S.eğim += mf((e >> 1) - S.eğim, d * 2);
  H.yat = U.yat - S.yat;
  if (U.hâl === KORKULUKTA) return;
  H.burun += mf(U.burun - H.burun, d * 2);
  H.esneme += mf(700 + mf(U.yük, 1900) - H.esneme, d * 8); // kanat yük altında esner
}
