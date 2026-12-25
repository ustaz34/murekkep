// Aynı kameralardan kareler: node kare.mjs <dizin> <çıktı ön adı> [--profil] [ad,ad…]
// dizin: istanbul.kalem ile hezarfen.kalem'in durduğu yer
import { writeFileSync } from 'node:fs';
import { sistemiDerle, Başsız, renkliPng, ekranBit } from '/home/user/murekkep/araclar/ortak.mjs';
const YENİ = process.argv.includes("--yeni");
const [dizin, ön, ...kalan] = process.argv.slice(2), profil = kalan.includes('--profil'), seç = kalan.find((a) => !a.startsWith('--'))?.split(',');
export const KARELER = {
  kule: [0, -20, 217.2, 172, 0, 420, 232, 1, 0, 0, 500, 0.7, 2600],
  goz: [15, -25, 214, 172, -0.05, 420, 235, 0, 0, 0, 300, 0, 2600],
  halic: [-60, -430, 90, 209, 0, 420, 250, -1, 0, 0, 0, 0, 0],
  suleymaniye: [-300, -520, 60, 225, 0, 420, 250, -1, 0, 0, 0, 0, 0],
  saray: [350, -420, 75, 172, 0, 420, 240, -1, 0, 0, 300, 0, 0],
  sarayburnu: [1240, -426, 17, 205, 0, 420, 210, 1, -5, 8, 2200, 0, 2600],
  kizkulesi: [2050, -330, 60, 120, 0, 420, 230, 1, 0, 0, 400, 0, 2600],
  uskudar: [2800, -250, 75, 48, 0, 420, 235, 1, -3, 6, 1200, 0, 2600],
  meydan: [3110, -700, 82, 106, -0.03, 420, 215, 1, -4, 7, 900, 0, 2600],
  galata: [600, -330, 70, 302, 0, 420, 240, 1, -5, 7, 300, 0, 2600],
  donus: [250, 70, 170, 246, 0, 420, 250, 0, 15, 22, 10200, 0, 2600],
  kemer: [-600, -460, 95, 236, 0, 420, 235, 1, 3, -5, 900, 0, 2600],
  a: [20, -20, 212, 101, -0.1, 420, 220, 1, 20, 22, 60, 0, 2600],
  b: [-2500, 900, 300, 120, -0.2, 420, 200, 0, -10, 10, 900, 0, 2600],
  c: [450, 290, 260, 20, 0, 420, 220, 1, 24, 28, 2100, 0, 2600],
  d: [4100, -700, 140, 260, 0.03, 420, 230, 1, -8, -8, 5000, 0, 2600],
  e: [2480, -560, 30, 60, 0.05, 420, 250, 0, 0, 3, 77, 0, 2600],
  ayasofya: [560, -1300, 130, 186, -0.05, 420, 235, -1, 0, 0, 700, 0, 0],
  sultan: [500, -2700, 150, 325, -0.08, 420, 235, -1, 0, 0, 900, 0, 0],
  sule: [-560, -900, 150, 240, -0.1, 420, 235, -1, 0, 0, 900, 0, 0],
  kiz: [2400, -330, 50, 145, -0.03, 420, 235, -1, 0, 0, 500, 0, 0],
  kadirga: [420, -480, 30, 215, 0, 420, 235, -1, 0, 0, 700, 0, 0],
  kasim: [-200, 300, 170, 300, 0, 420, 235, -1, 0, 0, 700, 0, 0],
  agir: [3329,-767,99, 253.8, -0.122, 420, 232, 1, 12.4, 20.3, 42000, 0, 2600],
  kulem: [190, 170, 150, 228, -0.05, 420, 260, -1, 0, 0, 700, 0, 0],
  kosk: [1500, -1650, 45, 254, 0, 420, 235, -1, 0, 0, 700, 0, 0],
  kosk2: [640, -650, 40, 193, 0, 420, 235, -1, 0, 0, 700, 0, 0],
  adalet: [500, -1200, 120, 135, -0.03, 420, 235, -1, 0, 0, 700, 0, 0],
  agir2: [3315,-690,115, 279.4, -0.088, 420, 232, 1, 14.4, 23.6, 42000, 0, 2600],
  f: [3180, -690, 76, 140, 0, 420, 215, 1, 0, 4, 500, 0, 2600],
};
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * (YENİ ? 4096 : 65536) / 360);
const adlar = Object.keys(KARELER).filter((a) => !seç || seç.includes(a));
const sayılar = adlar.map((ad) => { const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun, esneme] = KARELER[ad];
  return [kesir(x), kesir(y), kesir(z), açı(yön), kesir(eğim), açı(yatış), odak, orta, an, açı(kanadın), kanat, kesir(burun), esneme]; });
const deneme = `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü p = Deneme_kameraları .. Deneme_kameraları + ${adlar.length * 52} adım 52
        Kuş_x = p[0]; Kuş_y = p[1]; Kuş_z = p[2]; Kuş_yönü = p[3]; Kuş_eğimi = p[4]; Kuş_yatışı = p[5]
        Odak = p[6]; Orta = p[7]; An = p[8]
        Kanat_yatışı = p[9]; Dışarıdan = p[10]; Kanat_burnu = p[11]; Esneme = p[12]
        sahne()
        eğer Dışarıdan >= 0: uçanı_çiz()
        eğer p == Deneme_kameraları: korkuluk(466)
        aygıt(1, EKRAN)
    döngü kare(): geç
Deneme_kameraları = [${sayılar.flat().join(', ')}]
`;
const d = sistemiDerle({ ek: ['istanbul', 'hezarfen'].map((a) => `${dizin}/${a}.kalem`), ekMetin: deneme, uygulama: 'sına' });
const b = new Başsız(d, { profil });
let k = b.kareYürüt(); while (b.adres === 0) k = b.kareYürüt();
console.log(`kuruluş ${(k / 1e6).toFixed(1)} M`);
let top = 0, en = 0;
for (const ad of adlar) {
  if (profil) b.örnekler = new Map();
  k = b.kareYürüt(); top += k; en = Math.max(en, k);
  writeFileSync(`${ön}${ad}.png`, renkliPng(ekranBit(b.makine.bayt, b.adres), 360, 512, 1));
  console.log(ad.padEnd(12), (k / 1e6).toFixed(2));
  if (profil) { b.profiliYaz(); }
}
console.log(`ortalama ${(top / adlar.length / 1e6).toFixed(2)} en çok ${(en / 1e6).toFixed(2)}`);
