const A = process.env.AGAC;
const { sistemiDerle, Başsız, dolapYap, sıra } = await import(A + '/araclar/ortak.mjs');
const { bayta, metne, harfKodu } = await import(A + '/js/harfler.js');
const { readFileSync } = await import('node:fs');
const d = sistemiDerle({ sessiz: true }), s = d.derleyici.simgeler;
const dosyaMetni = (ad) => readFileSync(sıra().sistem.concat(sıra().dolap).find((x) => x.ad === ad).yol, 'utf8').replace(/\n*$/, '\n');
const değer = (o, ad) => o.makine.sözcük[s.get(ad).değer];
const sözü = (o, a) => metne(o.makine.bayt.slice(a, a + 250)).replace(/\0.*/s, '').replace(/\n/g, ' ');
const kare = (o, n) => { for (let i = 0; i < n; i++) o.kareYürüt(2e9); };
function aç(o, ad) {
  o.bölümeGit(1);
  const W = o.makine.sözcük, D = değer(o, 'Dizin') >> 2;
  let i = 0; for (; i < değer(o, 'Dizin_n'); i++) { const p = W[D + i]; if (p > 4 && sözü(o, W[p >> 2]) === ad) break; }
  for (let k = değer(o, 'Dizin_n') && 1; k < i; k++) { o.tuş(4); kare(o, 1); }
  o.tuş(10); kare(o, 3);
  return sözü(o, değer(o, 'Açılan'));
}
const çalıştır = (o) => { const a = o.komutlar.length; o.tuş(5); kare(o, 5); return Math.max(...o.komutlar.slice(a)); };
console.log('Taban', değer((() => { const o = new Başsız(d); o.bölümeGit(1); return o; })(), 'Taban').toString(16));
// 1. en büyük sistem dosyaları: dokunmadan dene
for (const ad of ['derleyici', 'kâtip', 'meddah', 'hurufat', 'içindekiler']) {
  if (!sıra().sistem.some((x) => x.ad === ad)) continue;
  const o = new Başsız(d); const a = aç(o, ad);
  const n = çalıştır(o);
  console.log(a, '|', sözü(o, değer(o, 'Dipnot')), '|', (n / 1e6).toFixed(0), 'M komut', '| Boş', değer(o, 'Boş').toString(16));
}
// 2. bozuk sistem: meddah'ta yanlış, içindekiler'den çalıştır
{
  const m = dosyaMetni('mangala').replace('iş mangala()', 'iş mangala(');
  const o = new Başsız(d, { saklanan: dolapYap({ mangala: bayta(m) }) });
  aç(o, 'içindekiler'); çalıştır(o);
  console.log('bozuk mangala →', sözü(o, değer(o, 'Açılan')), '|', sözü(o, değer(o, 'Dipnot')));
}
// 3. değişen sistem: yeniden kur
{
  const m = dosyaMetni('içindekiler').replace('"yazı, program ve sistemin kendisi"', '"yeniden kuruldu"');
  const o = new Başsız(d, { saklanan: dolapYap({ içindekiler: bayta(m) }) });
  aç(o, 'içindekiler'); çalıştır(o);
  console.log('değişik →', sözü(o, değer(o, 'Dipnot')));
  const a = o.komutlar.length; o.tuş(5); let t = 0; for (; t < 40; t++) kare(o, 1);
  console.log('kurulurken en uzun kare', (Math.max(...o.komutlar.slice(a)) / 1e6).toFixed(0), 'M komut');
  o.bölümeGit(0); kare(o, 60);
  o.çek('/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/c/yeniden.png', 1);
}
