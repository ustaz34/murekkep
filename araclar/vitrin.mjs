#!/usr/bin/env node
// README'deki ekran resimlerini yapar: bilgisayarı açar, her bölümde küçük bir sahne kurar, çeker.
//
//   node araclar/vitrin.mjs              hepsi → belgeler/resim/
//   node araclar/vitrin.mjs hattat gif   yalnızca adı verilenler (gif: kapaktan içeri, baski: matbaa)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sistemiDerle, Başsız, dolapYap, meddahınAklı, ekranBit, renkliPng } from './ortak.mjs';
import { Gif } from './gif.mjs';

const dizin = join(KÖK, 'belgeler/resim');
const sistem = sistemiDerle({ sessiz: true });
const akıl = { akıl: meddahınAklı() };

const aç = (i, dolap = {}) => new Başsız(sistem, { saklanan: dolapYap(dolap), gün: 20820 }).bölümeGit(i);

// Parmağı verilen noktalardan geçirir.
function çiz(b, noktalar) {
  const [ilk, ...gerisi] = noktalar.map((p) => p.map(Math.round));
  b.dokun(3, ...ilk); b.kareYürüt();
  for (const p of gerisi) { b.dokun(4, ...p); b.kareYürüt(); }
  b.dokun(5, ...(gerisi.at(-1) ?? ilk)); b.kareYürüt(); b.kareYürüt();
}
const yol = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const kutup = (r, a) => [180 + r * Math.cos(a), 256 + r * Math.sin(a)];

const sahneler = {
  icindekiler: () => aç(0),
  katip: () => { const b = aç(1); b.senaryo('bekle 20'); return b; },
  hattat: () => {
    const b = aç(2), dilim = Math.PI / 12;
    for (let i = 0; i < 7; i++) b.senaryo('dokun 256 472');               // ×12
    b.senaryo('dokun 96 498');                                            // orta uç
    çiz(b, yol(16, (t) => kutup(98 + 62 * t, dilim * Math.sin(Math.PI * t) * 0.92)));
    çiz(b, yol(16, (t) => kutup(112 + 36 * t, dilim * Math.sin(Math.PI * t) * 0.42)));
    b.senaryo('dokun 44 498');
    çiz(b, yol(14, (t) => kutup(160 - 40 * t, dilim * (1 - 0.72 * Math.sin(Math.PI * t / 2)))));
    çiz(b, yol(10, (t) => kutup(90, dilim * t)));
    çiz(b, yol(10, (t) => kutup(168, dilim * t)));
    b.senaryo('dokun 96 472; dokun 96 498');                              // fırça
    çiz(b, [kutup(154, dilim)]);
    b.senaryo('dokun 256 472; dokun 148 498; dokun 212 472; bekle 4; yaz hiç; tuş giriş; bekle 4; dokun 180 254; bekle 240');
    return b;
  },
  sazende: () => { const b = aç(3); b.senaryo('bekle 620'); return b; },
  hezarfen: () => { const b = aç(4); b.senaryo('bekle 100; dokun 180 480; bekle 80; dokun 180 300; bekle 40'); return b; },
  mangala: () => { const b = aç(5); b.senaryo('bekle 180'); return b; },
  meddah: () => { const b = aç(6, akıl); b.senaryo("bekle 200; yaz Ayşe Ali'yi seviyor; tuş giriş; bekle 90; yaz Ayşe neden uyumaz?; tuş giriş; bekle 90; yaz sen ağlar mısın?; tuş giriş; bekle 90; yaz masal anlat; tuş giriş; bekle 500"); return b; },
  matbaa: () => { const b = aç(7); b.senaryo('tuş sekme; tuş giriş'); for (let i = 0; i < 105; i++) b.kareYürüt(); return b; },
  ornekler: () => { const b = aç(8); b.senaryo('bekle 30'); return b; },
  kilavuz: () => { const b = aç(9); b.senaryo('tuş sağ; bekle 90; tuş sağ; bekle 160'); return b; },
};

// Kapak, içindekiler, bir bölüm, geri dönüş: saniyede 25 kare.
function gif() {
  const b = new Başsız(sistem, { kareMs: 20, gün: 20820 }), g = new Gif(360, 512);
  const sür = (n) => { while (n--) { b.kareYürüt(); b.kareYürüt(); g.kare(ekranBit(b.makine.bayt, b.adres), 4); } };
  sür(95); b.tuş('giriş'); sür(75);
  b.tuş('aşağı'); sür(5); b.tuş('aşağı'); sür(5); b.tuş('aşağı'); sür(5); b.tuş('aşağı'); sür(8);
  b.tuş('giriş'); sür(80); b.tuş('çık'); sür(40);
  writeFileSync(join(dizin, 'murekkep.gif'), g.bitir());
}

// Matbaa bu bilgisayarın iki yüzünü basarken: işin tamamı, on iki saniyeye sıkıştırılmış.
function baskı() {
  const b = aç(7, akıl), g = new Gif(360, 512), kareler = [];
  const al = () => kareler.push(ekranBit(b.makine.bayt, b.adres));
  b.senaryo('tuş sekme; tuş giriş');
  for (let n = 0; b.kâğıtlar.length < 2 && n < 4000; n++) { b.kareYürüt(); al(); }
  for (let i = 0; i < 3; i++) { b.kareYürüt(); al(); }
  const adım = Math.max(1, kareler.length / 240);
  for (let i = 0; i < kareler.length; i += adım) g.kare(kareler[i | 0], 5);
  g.kare(kareler.at(-1), 300);
  writeFileSync(join(dizin, 'matbaa.gif'), g.bitir());
}

mkdirSync(dizin, { recursive: true });
const seçilen = process.argv.slice(2);
for (const [ad, sahne] of Object.entries(sahneler)) {
  if (seçilen.length && !seçilen.includes(ad)) continue;
  const b = sahne(), veri = renkliPng(ekranBit(b.makine.bayt, b.adres), 360, 512, 2);
  writeFileSync(join(dizin, `${ad}.png`), veri);
  console.log(`${ad}.png  ${(veri.length / 1024).toFixed(1)} KB`);
}
if (!seçilen.length || seçilen.includes('gif')) gif();
if (!seçilen.length || seçilen.includes('baski')) baskı();
