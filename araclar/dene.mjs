#!/usr/bin/env node
// Sistemi ya da tek bir uygulamayı derleyip başsız çalıştırır.
//
//   node araclar/dene.mjs "senaryo"                                    bütün sistem
//   node araclar/dene.mjs -u hattat kaynak/hattat.kalem "senaryo"      çekirdek + verilen dosyalar;
//                                                                      açılışta hattat() çağrılır
//   seçenekler:  --klavye 330   ekran klavyesi açıkken görünen satır sayısı
//                --profil       hangi iş ne kadar komut yürütüyor (son "ölç" için)
//
// Senaryo, ";" ile ayrılmış komutlardır:
//   bekle N            N kare yürüt          çek a.png [ölçek]    ekranı PNG'ye yaz
//   dokun x y          dokun ve kaldır       bas x y / sürükle x y [kare] / kaldır
//   tuş a              bas ve bırak          tut sol / bırak sol  (sol sağ yukarı aşağı giriş çık …)
//   yaz metin          harfleri tek tek yaz (\\n satır sonu)
//   eğ x y             aygıtı eğ             kes                  DUR tuşu
//   ölç N              N karede komut/kare ölç
//   ses a.wav başla … ses a.wav bitir        çıkan sesi kaydet
import { sistemiDerle, Başsız } from './ortak.mjs';

const ek = [], seçenek = {}; let uygulama = null, senaryo = null;
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === '-u') uygulama = process.argv[++i];
  else if (a === '--klavye') seçenek.klavyeBoyu = +process.argv[++i];
  else if (a === '--profil') seçenek.profil = true;
  else if (a.endsWith('.kalem')) ek.push(a);
  else senaryo = a;
}
try {
  const d = sistemiDerle({ ek, uygulama });
  const b = new Başsız(d, { sesliGünlük: true, ...seçenek });
  b.senaryo(senaryo ?? 'bekle 3; çek ekran.png 2');
} catch (e) {
  console.error(e.kalemHatası || e.durdu ? e.message : e);
  process.exit(1);
}
