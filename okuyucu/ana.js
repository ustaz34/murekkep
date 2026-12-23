// Sayfanın başlangıcı: kapak, okuma ve makine arasındaki yollar.
import { sayfayıÇevir } from './diller.js';
import { MakineSayfası } from './makine-sayfasi.js';
import { Dolap } from './saklama.js';
import { Ses } from './ses.js';

const bul = (s) => document.querySelector(s);
const baytlar = (b64) => Uint8Array.from(atob(b64), (h) => h.charCodeAt(0));

const gömülü = JSON.parse(bul('#gömülü').textContent);

async function gömülüGörüntü() {
  const b = baytlar(gömülü.görüntü);
  if (!gömülü.sıkı) return b;
  // Yalnız geliştirirken: büyük, ham görüntüler sıkıştırılıp gömülür.
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

sayfayıÇevir();
const dolap = new Dolap(), ses = new Ses(bul('#hoparlör-işçisi').textContent);
const makine = new MakineSayfası(bul('#makine'), {
  wasm: baytlar(gömülü.wasm), ses, dolap,
  durunca: (günlük) => console.log('durdu', günlük),
});

bul('#kâğıtsız').addEventListener('click', async () => {
  ses.başlat();
  await dolap.aç();
  await makine.bilgisayar.kur(await gömülüGörüntü());
  await makine.bilgisayar.ilkResim();
  bul('#kapak').hidden = true;
  makine.göster();
  makine.bilgisayar.başlat();
});
window.mürekkep = { makine, ses, dolap };
