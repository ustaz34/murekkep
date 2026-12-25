#!/usr/bin/env node
// Kâğıda basılacak veriyi üretir.
//
//   node araclar/yap.mjs           yapim/murekkep.img: kâğıttaki üç veri yaprağının taşıdığı baytlar
//   node araclar/yap.mjs --ham     yapim/ham.img: sıkıştırılmamış açılış belleği (geliştirme için)
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, tohumuDerle, derleYaDaHata, birleştir, arşiv, TOHUM_YERİ, DOLAP } from './ortak.mjs';
import { sıkıştır, KOD, FİLİZ } from '../js/sikistir.js';
import { kapasite } from '../js/yaprak-yaz.js';

mkdirSync(join(KÖK, 'yapim'), { recursive: true });

// Belleğin açılıştaki hâli, olduğu gibi: tohumdaki derleyici ve kaynak metin yerlerinde durur,
// ilk komut derleyiciyi çağırır.
export function hamGörüntü({ metin }) {
  const { derleyici: d } = tohumuDerle(), a = arşiv(metin);
  const b = Buffer.alloc(DOLAP + a.length);
  b.writeInt32LE(27 | TOHUM_YERİ.kod >> 2 << 16, 0);   // ÇAĞIR
  b.writeInt32LE(DOLAP, 8);
  b.set(d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), TOHUM_YERİ.kod);
  b.set(d.bellek.subarray(TOHUM_YERİ.veri, d.Veri), TOHUM_YERİ.veri);
  b.set(a, DOLAP);
  return b;
}

// Kâğıttan uyanan programın iki parçası. Tohum (filiz ile birlikte) görüntünün başındaki sözcüklerin
// ardında olduğu gibi durur; model sıkışıktır, tohum onu MODEL adresine açar. Verileri kodlarının
// hemen arkasına konur; bunun için kodun boyu bir kez derlenerek öğrenilir.
const BAŞ = 44, MODEL = 0x30000, YAZI = 0x200000;
export function açıcıyıDerle() {
  const parça = (adlar, kod) => {
    const metin = birleştir(adlar.map((a) => ({ yol: join(KÖK, 'kaynak', a + '.kalem'), ad: a })));
    const derle = (veri) => derleYaDaHata(metin, { kod, veri, genel: BAŞ / 4 - 3 }), son = derle(derle(kod + 0x4000).derleyici.Kod * 4);
    return { ...son, bayt: son.derleyici.bellek.subarray(kod, son.derleyici.Veri) };
  };
  return { tohum: parça(['filiz', 'tohum'], BAŞ), model: parça(['model'], MODEL) };
}

// Kâğıda basılan açılış belleği. Sıkışmış sayının içinde sırayla modelin kodu, derleyicinin kodu,
// derleyicinin verisi ile arşiv durur. Baştaki sözcükleri ve gerisini kaynak/tohum.kalem anlatır;
// makinenin içinde aynı işi matbaa yapar ve bayt bayt aynı görüntüyü çıkarır.
export function görüntü({ metin }) {
  const { derleyici: d } = tohumuDerle(), { tohum, model } = açıcıyıDerle();
  const kod = d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), veri = d.bellek.subarray(TOHUM_YERİ.veri, d.Veri);
  const yazı = Buffer.concat([veri, arşiv(metin)]), akışın_yeri = BAŞ + tohum.bayt.length;
  const akış = sıkıştır([{ bayt: model.bayt, tür: FİLİZ }, { bayt: kod, tür: KOD }, { bayt: yazı }]);
  const b = Buffer.alloc(akışın_yeri + akış.length + 3 & -4);
  b.set(tohum.bayt, BAŞ);
  b.set(akış, akışın_yeri);
  [27 | tohum.giriş << 16, 0, 0, b.length, YAZI - veri.length, YAZI - veri.length + yazı.length, TOHUM_YERİ.kod + kod.length,
    MODEL + model.bayt.length, 1, 0, akışın_yeri].forEach((x, i) => b.writeInt32LE(x, i * 4));
  if (b.length > MODEL) throw new Error(`görüntü çok büyük: ${b.length} bayt`);
  return b;
}

// Üç veri yaprağına kaç bayt sığdığı, matbaanın ölçülerinden
function yaprakların_yükü() {
  const matbaa = readFileSync(join(KÖK, 'kaynak/matbaa.kalem'), 'utf8');
  const [m, n, p] = ['PUL_ENİ', 'PUL_BOYU', 'ONARIM'].map((ad) => +matbaa.match(new RegExp(`${ad} = (\\d+)`))[1]);
  return kapasite(m, n, p).yuk * 3;
}

function anlat(b, { metin }) {
  const { derleyici: d } = tohumuDerle(), { tohum, model } = açıcıyıDerle(), a = arşiv(metin).length, sığar = yaprakların_yükü();
  const kod = d.Kod * 4 - TOHUM_YERİ.kod, veri = d.Veri - TOHUM_YERİ.veri, boy = (bayt, tür) => sıkıştır([{ bayt, tür }]).length;
  const tohumu = BAŞ + tohum.bayt.length, modeli = boy(model.bayt, FİLİZ), kodu = boy(d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), KOD);
  const satır = (ad, n, not) => console.log(`  ${ad.padEnd(12)}${String(n).padStart(8)}   ${not}`);
  console.log('yapim/murekkep.img');
  satır('tohum', tohumu, 'olduğu gibi: baştaki sözcükler, filiz, tohum');
  satır('model', modeli, `${model.bayt.length} bayt makine kodu`);
  satır('derleyici', kodu, `${kod} bayt makine kodu`);
  satır('arşiv', b.length - tohumu - modeli - kodu, `${a} harf kaynak, ${veri} bayt derleyici verisi`);
  satır('toplam', b.length, `üç yaprağa ${sığar} bayt sığar: ${b.length > sığar ? `${b.length - sığar} bayt FAZLA` : `${sığar - b.length} bayt yer var`}`);
}

if (process.argv[1]?.endsWith('yap.mjs')) {
  const ham = process.argv.includes('--ham'), sistem = sistemiDerle(), b = (ham ? hamGörüntü : görüntü)(sistem);
  writeFileSync(join(KÖK, `yapim/${ham ? 'ham' : 'murekkep'}.img`), b);
  if (ham) console.log(`yapim/ham.img: ${b.length} bayt`); else anlat(b, sistem);
}
