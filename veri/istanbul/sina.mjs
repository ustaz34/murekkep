#!/usr/bin/env node
// Şehir ile uçuşun sınaması.
//
// İkisi de iki kez yazıldı: önce JavaScript'te (motor.mjs, ucus.mjs), sonra kâğıda basılan Kalem
// kaynağında (istanbul.kalem, hezarfen.kalem). Aynı tam sayılarla çalıştıklarından sonuçları da
// aynı olmalıdır. Bu betik Kalem'dekini gerçek makinede yürütür; karelerin nokta nokta, rastgele
// dümenle yapılan uçuşların sayı sayı tuttuğuna bakar, kare başına komutları yazar. Sonra oyunu
// açar; tuşla, parmakla, eğerek uçulduğuna, çıkınca sesin sustuğuna bakar.
//
//   node veri/istanbul/sina.mjs              sınar
//   node veri/istanbul/sina.mjs --resim      kareler/ dizinini de yeniler: seçme kareler, ucus.gif
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sistemiDerle, Başsız, renkliPng, ekranBit } from '../../araclar/ortak.mjs';
import { Gif } from '../../araclar/gif.mjs';
import * as m from './motor.mjs';
import * as u from './ucus.mjs';

const BURASI = fileURLToPath(new URL('.', import.meta.url));
const KAYNAK = ['istanbul', 'hezarfen'].map((ad) =>      // sisteme taşındıysa oradaki sınanır
  [`${BURASI}../../kaynak/${ad}.kalem`, `${BURASI}${ad}.kalem`].find(existsSync));

// Kamera: x, y, z (m), yön (°), bakışın eğimi, odak, ufkun satırı, kanat (-1 yok, 0 gözünden,
// 1 arkadan), kameranın yatışı (°), kanadınki (°), an (ms), burun, esneme
const KARELER = {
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
};
// Yalnız sınama: kırpma, dik yatış, yere yakınlık, uzak dağlar
const ZOR = {
  a: [20, -20, 212, 101, -0.1, 420, 220, 1, 20, 22, 60, 0, 2600],
  b: [-2500, 900, 300, 120, -0.2, 420, 200, 0, -10, 10, 900, 0, 2600],
  c: [450, 290, 260, 20, 0, 420, 220, 1, 24, 28, 2100, 0, 2600],
  d: [4100, -700, 140, 260, 0.03, 420, 230, 1, -8, -8, 5000, 0, 2600],
  e: [2480, -560, 30, 60, 0.05, 420, 250, 0, 0, 3, 77, 0, 2600],
  f: [3180, -690, 76, 140, 0, 420, 215, 1, 0, 4, 500, 0, 2600],
};
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 65536 / 360);
const kameralar = Object.entries({ ...KARELER, ...ZOR }).map(([ad, [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun, esneme]]) =>
  ({ ad, sayılar: [kesir(x), kesir(y), kesir(z), açı(yön), kesir(eğim), açı(yatış), odak, orta, an, açı(kanadın), kanat, kesir(burun), esneme] }));

const ADIM = 20000, UÇUŞ = 6;                            // uçuş sayısı; adım sınırı inmeye yeter
const dümen = (t, i, k) => (m.karma(t * 7919 + (i / k | 0)) & 255) - 128;

const deneme = `
iş deneme_dümeni(t, i, k): dön (karma(t * 7919 + i / k) & 255) - 128
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü p = Deneme_kameraları .. Deneme_kameraları + ${kameralar.length * 52} adım 52
        Kuş_x = p[0]; Kuş_y = p[1]; Kuş_z = p[2]; Kuş_yönü = p[3]; Kuş_eğimi = p[4]; Kuş_yatışı = p[5]
        Odak = p[6]; Orta = p[7]; An = p[8]
        Kanat_yatışı = p[9]; Dışarıdan = p[10]; Kanat_burnu = p[11]; Esneme = p[12]
        sahne()
        eğer Dışarıdan >= 0: uçanı_çiz()
        eğer p == Deneme_kameraları: korkuluk(466)
        aygıt(1, EKRAN)
    döngü t = 0 .. ${UÇUŞ}
        korkuluğa_çık()
        Hâl = UÇUYOR
        i = 0
        döngü i < ${ADIM} ve Hâl == UÇUYOR
            Dümen_sağa = deneme_dümeni(t, i, 97) * 400
            Dümen_öne = deneme_dümeni(t + 50, i, 61) * 200
            uçuş_adımı(1024 + (karma(i) & 1023))
            i += 1
        q = Deneme_sonuçları + t * 32
        q[0] = Hâl; q[1] = i; q[2] = Uçan_x; q[3] = Uçan_y; q[4] = Uçan_z
        q[5] = Uçan_yönü; q[6] = iniş_puanı(); q[7] = kalan_yol()
    aygıt(1, EKRAN)
    döngü kare(): geç
Deneme_sonuçları = yer(${UÇUŞ * 32})
Deneme_kameraları = [${kameralar.flatMap((k) => k.sayılar).join(', ')}]
`;
const d = sistemiDerle({ ek: KAYNAK, ekMetin: deneme, uygulama: 'sına' });
const makine = new Başsız(d);
const genel = (ad, b = makine, t = d) => b.makine.sözcük[t.derleyici.simgeler.get(ad).değer];
let komut = makine.kareYürüt(), kötü = 0, toplam = 0;
while (makine.adres === 0) komut = makine.kareYürüt();
console.log(`dünyanın kurulması: ${(komut / 1e6).toFixed(0)} M komut`);

m.dünyaKur();
const resim = process.argv.includes('--resim');
if (resim) mkdirSync(BURASI + 'kareler', { recursive: true });
const resimle = (ad, b) => writeFileSync(`${BURASI}kareler/${ad}.png`, renkliPng(ekranBit(b.makine.bayt, b.adres), 360, 512, 2));
for (const [n, { ad, sayılar: p }] of kameralar.entries()) {
  Object.assign(m.S, { x: p[0], y: p[1], z: p[2], yön: p[3], eğim: p[4], yat: p[5], odak: p[6], cy: p[7], zaman: p[8] });
  Object.assign(m.H, { yat: p[9], kip: p[10], burun: p[11], esneme: p[12] });
  m.sahne();
  if (p[10] >= 0) m.hezarfen();
  if (!n) m.korkuluk(466);
  komut = makine.kareYürüt(); toplam += komut;
  const bayt = makine.makine.bayt, ekran = new Int32Array(bayt.buffer, bayt.byteOffset + 0xC0000, m.E.length);
  let fark = 0;
  for (let i = 0; i < ekran.length; i++) for (let w = ekran[i] ^ m.E[i]; w; w &= w - 1) fark++;
  if (fark) kötü++;
  console.log(`${ad.padEnd(12)} ${(komut / 1e6).toFixed(2)} M komut  ${fark ? fark + ' nokta FARKLI' : 'aynı'}`);
  if (resim && KARELER[ad]) resimle(ad, makine);
}
console.log(`ortalama ${(toplam / kameralar.length / 1e6).toFixed(2)} M komut`);

makine.kareYürüt();
for (let t = 0; t < UÇUŞ; t++) {
  u.korkuluğaÇık(); u.atla();
  let i = 0;
  for (; i < ADIM && u.U.hâl === u.UÇUYOR; i++) {
    u.U.sağa = dümen(t, i, 97) * 400; u.U.öne = dümen(t + 50, i, 61) * 200;
    u.adım(1024 + (m.karma(i) & 1023));
  }
  const beklenen = [u.U.hâl, i, u.U.x, u.U.y, u.U.z, u.U.yön, u.puan(), u.uzaklık()];
  const q = genel('Deneme_sonuçları') >> 2, bulunan = [...makine.makine.sözcük.slice(q + t * 8, q + t * 8 + 8)];
  const aynı = beklenen.every((v, k) => v === bulunan[k]);
  if (!aynı) { kötü++; console.log(beklenen, bulunan); }
  const nerede = ['korkulukta', 'havada', 'suda', 'karada', 'meydanda'][u.U.hâl];
  console.log(`uçuş ${t + 1}: ${i} adım, ${nerede}, ${bulunan[2] >> 16} ${bulunan[3] >> 16}  ${aynı ? 'aynı' : 'FARKLI'}`);
}

const t = sistemiDerle({ ek: KAYNAK, uygulama: 'hezarfen', sessiz: true }), oyun = new Başsız(t, { kareMs: 50 });
const çek = (ad) => { if (resim) resimle(ad, oyun); };
const bak = (ne, senaryo, koşul) => {
  oyun.senaryo(senaryo);
  const oldu = koşul((ad) => genel(ad, oyun, t));
  if (!oldu) kötü++;
  console.log(`oyun: ${ne}  ${oldu ? 'tamam' : 'OLMADI'}`);
};
oyun.senaryo('bekle 90'); çek('sayfa');
bak('sayfadan kuleye', 'dokun 180 300; bekle 12', (g) => g('Hâl') === 0 && g('Çalan') !== 0); çek('oyun');
bak('dokununca atlar', 'dokun 180 300; bekle 10', (g) => g('Hâl') === 1); çek('atlayis');
bak('sol tuş sola yatırır', 'tut sol; bekle 20', (g) => g('Yatış') < -4000);
bak('sağ tuş sağa yatırır', 'bırak sol; tut sağ; bekle 30', (g) => g('Yatış') > 4000);
bak('bırakınca doğrulur', 'bırak sağ; bekle 30', (g) => Math.abs(g('Yatış')) < 700);
bak('parmak sola sürükler', 'bas 180 300; sürükle 110 300 5; bekle 20', (g) => g('Yatış') < -4000);
bak('parmak aşağı çekince yavaşlar', 'sürükle 180 370 5; bekle 60', (g) => g('Uçuş_hızı') < 12 * 65536);
bak('parmak yukarı itince hızlanır', 'sürükle 180 230 5; bekle 30; kaldır', (g) => g('Uçuş_hızı') > 14 * 65536);
bak('kısa dokunuş göz değiştirir', 'bekle 10; dokun 200 300; bekle 2', (g) => g('Dışarıdan') === 0);
bak('çıkınca ses susar', 'tuş çık; bekle 5', (g) => g('Çalan') === 0);
bak('yeniden açılır, girişle atlanır', 'dokun 180 300; bekle 12; tuş giriş; bekle 5', (g) => g('Hâl') === 1);
bak('eğince yatar', 'eğ 200 0; bekle 25', (g) => g('Yatış') > 4000);

if (resim) {                                              // atlayış, limanın üstünde dönüş, kulenin yanından geçiş
  const film = new Başsız(t, { kareMs: 100 }), gif = new Gif(360, 512);
  film.senaryo('bekle 5; dokun 180 300; bekle 55');
  for (const [senaryo, kare] of [['bekle 1', 9], ['bas 180 300; kaldır', 21], ['bas 180 256; sürükle 236 262 4', 28],
    ['kaldır; bas 180 300; kaldır; bas 180 256; sürükle 230 258 2', 30]]) {
    film.senaryo(senaryo);
    for (let i = 0; i < kare; i++) { film.kareYürüt(); gif.kare(ekranBit(film.makine.bayt, film.adres), 10); }
  }
  writeFileSync(BURASI + 'kareler/ucus.gif', gif.bitir());
}

console.log(kötü ? `${kötü} fark var` : 'hepsi tuttu');
process.exit(kötü ? 1 : 0);
