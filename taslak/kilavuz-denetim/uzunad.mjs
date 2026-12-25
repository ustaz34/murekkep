import { pathToFileURL } from 'node:url';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta } = await import(pathToFileURL(kok + '/js/harfler.js'));
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: 'iş dene(): oku("deneme")\n' });
const d = O.derleYaDaHata(metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + 'döngü: Boş = Taban; dene()\n');
for (const n of [1, 2, 4, 8, 20]) {
  const b = new O.Başsız(d, { saklanan: O.dolapYap({ deneme: bayta('= ' + 'Pek Uzun Bir Bölüm Adı '.repeat(n) + '\n\nMetin.\n') }) });
  const t = Date.now(); let k = 0;
  while (k < 60 && Date.now() - t < 15000) { b.kareYürüt(); k++; }
  console.log(n * 23, 'harf', k, 'kare', ((Date.now() - t) / k).toFixed(1), 'ms/kare; en ağır', Math.round(Math.max(...b.komutlar.slice(1)) / 1000), 'bin');
}
