// Düşmanca programlar: her biri çalıştırılır, sonra düzenleyicinin sağlam olduğu denetlenir.
import { derle, Okur, dolap, yanyana, kare, kaynak, KÂTİP } from './okur.mjs';
const K = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/agac/kaynak/';
const d = derle({ ek: [KÂTİP, K + 'okuma.kalem', K + 'ornekler.kalem', K + 'mangala.kalem', K + 'hattat.kalem'] });
const işler = {
  'örnekler()': 'örnekler()\nyaz "döndü"\n',
  'mangala()': 'mangala()\nyaz "döndü"\n',
  'kâtip()': 'kâtip()\nyaz "döndü"\n',
  'düzenle': 'düzenle("q")\nyaz "döndü"\n',
  'çalıştır içinde çalıştır': 'yaz çalıştır("yaz 5\\n", 6)\nyaz "döndü"\n',
  'oku': 'oku("önsöz")\nyaz "döndü"\n',
  'içindekiler(0)': 'içindekiler(0)\n',
  'bellek': 'döngü: a = yer(10000)\n',
  'dosya siler': 'dosya_sil("p")\nyaz "döndü"\n',
  'yığını çok derin': 'iş f(n): eğer n: dön f(n - 1) + 1 yoksa: dön 0\nyaz f(3000)\n',
  'aygıt 0': 'aygıt(0)\n',
  'klavye açık': 'aygıt(9, 1)\nyaz "döndü"\n',
  'sayfasız': 'sil()\nBaşlıklı = 0\ndöngü kare(): geç\n',
  'kesme adresini bozar': '(4)[0] = 0\niş f(): f()\nf()\n',
  'Kesilince': 'Kesilince = 0\niş f(): f()\nf()\n',
};
const seç = process.argv[2];
for (const [ad, m] of Object.entries(işler)) {
  if (seç && ad !== seç) continue;
  const metin = '# dene\n' + m;
  const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: metin, q: 'yaz 1\n' }) });
  let s = '';
  try {
    o.değ(100, 66); o.bekle(2);
    o.bas('çalıştır'); o.bekle(20);
    // programın içinden çıkmaya çalış
    for (let i = 0; i < 8 && !(o.açılan === 'p' && o.metin === metin && o.değer('Kesilince') && !o.değer('Anı')); i++) { o.bas('çık'); o.bekle(30); }
    s += ` açılan=${o.açılan} metin=${o.metin === metin ? 'sağlam' : 'BOZUK ' + JSON.stringify(o.metin.slice(0, 40))} dipnot=${o.dipnot}`;
    // düzenleyici hâlâ iyi mi?
    o.yaz('#'); o.denetim('z');
    s += o.metin === metin ? ' geri alma sağlam' : ' GERİ ALMA BOZUK';
    o.bas('çık'); o.bekle(3);
    s += ` | dizin: ${o.açılan === ''}`;
    o.değ(100, 66 + 24); o.bekle(3); s += ` ${o.açılan}`;
  } catch (e) { s += ' HATA ' + e.message.slice(0, 100); }
  console.log(ad.padEnd(28), s);
}
{
  // bellek türlü yollardan biter
  const işler2 = {
    'büyük tek istek': 'a = yer(9000000)\nyaz "döndü"\n',
    'iş içinde': 'iş f(n): a = yer(100000); dön f(n + 1)\nf(0)\n',
    'karede azar azar': 'döngü kare(): a = yer(60000)\n',
    'Taban sonrası': 'Boş = Taban\ndöngü: a = yer(5000)\n',
  };
  for (const [ad, m] of Object.entries(işler2)) {
    const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: m, q: 'yaz 1\n' }) });
    o.değ(100, 66); o.bekle(2); o.yaz('#\n'); o.bas('çalıştır'); o.bekle(80);
    const metin = '#\n' + m;
    console.log(ad.padEnd(20), 'metin', o.metin === metin ? 'sağlam' : 'BOZUK', '|', o.dipnot, '|', o.açılan);
    o.denetim('z'); console.log('   geri al:', o.metin === m || JSON.stringify(o.metin.slice(0, 30)));
    if (ad === 'büyük tek istek') { o.denetim('y'); o.bas('çalıştır'); o.bekle(10); o.çekilen('bellek'); }
  }
}
