// Sayfanın başlangıcı: kapak, okuma ve makine arasındaki yollar.
import { sayfayıÇevir } from './diller.js';
import { ölçüleriKur } from './olcu.js';
import { İşçi } from './isci.js';
import { Kapak } from './kapak.js';
import { MakineSayfası } from './makine-sayfasi.js';
import { Dolap } from './saklama.js';
import { Ses } from './ses.js';

const bul = (s) => document.querySelector(s);
const baytlar = (b64) => Uint8Array.from(atob(b64), (h) => h.charCodeAt(0));
const açılmış = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

const gömülü = JSON.parse(bul('#gömülü').textContent);
let görüntü = null;
// Gömülü bilgisayar. Yalnız geliştirirken: büyük, ham görüntüler sıkıştırılıp gömülür.
async function gömülüGörüntü() {
  görüntü ??= (async () => { const b = baytlar(gömülü.görüntü); return gömülü.sıkı ? açılmış(b) : b; })();
  return görüntü;
}

// Matbaanın kâğıda yazdığı üst yazının damlaları (okuyucu/araclar/bas.mjs)
async function üstlük() {
  const b = await açılmış(baytlar(gömülü.üstlük)), d = [];
  let v = 0, kay = 0;
  for (const x of b) {
    v |= (x & 127) << kay;
    kay += 7;
    if (x < 128) { d.push((v & 1 ? -(v + 1) / 2 : v / 2) + (d.length > 2 ? d[d.length - 3] : 0)); v = kay = 0; }
  }
  return Int32Array.from(d);
}

async function başla() {
  sayfayıÇevir();
  ölçüleriKur();
  const dolap = new Dolap(), ses = new Ses(bul('#hoparlör-işçisi').textContent), işçi = new İşçi(bul('#okuma-işçisi').textContent);
  const makine = new MakineSayfası(bul('#makine'), {
    wasm: baytlar(gömülü.wasm), ses, dolap,
    durunca: (günlük) => console.log('durdu', günlük),
  });
  gömülü.üstlük = await üstlük();
  const kapak = new Kapak(bul('#kapak'), {
    gömülü, veri: gömülüGörüntü, işçi,
    işler: {
      oku() {},
      async dene() {
        ses.başlat();
        await dolap.aç();
        await makine.bilgisayar.kur(await gömülüGörüntü());
        await makine.bilgisayar.ilkResim();
        kapak.gizle();
        makine.göster();
        makine.bilgisayar.başlat();
      },
      sonuncu() {},
    },
  });
  await document.fonts.ready;
  kapak.göster(true);
  window.mürekkep = { makine, ses, dolap, kapak };
}
başla();
