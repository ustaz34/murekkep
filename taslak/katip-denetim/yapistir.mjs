// Dışarıdan yapıştırma: okuyucu 40 ms'de 60 harf verir (her harf: bastı + bıraktı).
import { derle, Okur, dolap, kaynak, harfKodu, bayta } from './okur.mjs';
const d = derle();
for (const [ad, ilk, m] of [['boş dosyaya 10 KB', '', kaynak('okuma')], ['30 KB dosyaya 9 KB', kaynak('derleyici'), kaynak('okuma')], ['boş dosyaya 30 KB', '', kaynak('derleyici')]]) {
  const o = new Okur(d, { saklanan: dolap({ p: ilk }) });
  o.değ(100, 66); o.bekle(2);
  // hız: saniyede V komut; kare süresi = max(16.7, komut/V)
  for (const V of [60e6]) {
    const k = bayta(m); let i = 0, t = 0, kalan = 0, enUzun = 0, topKomut = 0, sıradaki = 0, enKuyruk = 0;
    while (i < k.length || o.olaylar.length) {
      while (i < k.length && sıradaki <= t) { for (let j = 0; j < 60 && i < k.length; j++, i++) { o.olaylar.push(1 << 24 | k[i], 2 << 24 | k[i]); } sıradaki += 40; }
      const n = o.kareYürüt(4e9); topKomut += n;
      const ms = Math.max(1000 / 60, n / V * 1000); t += ms; enUzun = Math.max(enUzun, ms);
      o.ms += ms - 1000 / 60;
      enKuyruk = Math.max(enKuyruk, o.değer('Kuyruk_n'));
    }
    o.bekle(3);
    const son = o.metin, beklenen = ilk === '' ? m : m + ilk;
    console.log(ad, `| ${V / 1e6} MIPS: ${(t / 1000).toFixed(1)} sn, en uzun kare ${enUzun.toFixed(0)} ms, ${(topKomut / 1e6).toFixed(0)} M komut,`, son === beklenen ? 'metin tam' : `METİN BOZUK: ${son.length} / ${beklenen.length} harf`);
  }
}
