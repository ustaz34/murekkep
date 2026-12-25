// Kâtibi rastgele kullanır, değişmezlerini denetler:  node sars.mjs tohum adım [katip]
import { readFileSync } from 'node:fs';
const R = '/home/user/murekkep/';
const { sistemiDerle, Başsız, dolapYap } = await import(R + 'araclar/ortak.mjs');
const { bayta, metne, harfKodu } = await import(R + 'js/harfler.js');
const [tohum = 1, adım = 1000, katip = '/tmp/claude-0/s/919849602988/scratchpad/katip/k5.kalem'] = process.argv.slice(2);
let t = +tohum * 7919 + 1; const r = (n) => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return (t >>> 1) % n; };
const o = (y) => bayta(readFileSync(R + 'kaynak/' + y, 'utf8'));
const d = sistemiDerle({ ek: [katip], uygulama: 'kâtip', sessiz: true });
const resim = new Uint8Array(5000); for (let i = 0; i < 5000; i++) resim[i] = r(256);
let b; const kur = (saklanan) => { b = new Başsız(d, { klavyeBoyu: r(2) ? 300 : 512, saklanan: saklanan ?? dolapYap({ kum: o('ornekler/kum.kalem'), kısa: bayta('yaz 1\ndöngü i = 0 .. 5: yaz i\n'), çöp: resim, yılan: o('ornekler/yilan.kalem'), boş: bayta(''), sonsuz: bayta('döngü: geç\n'), dal: bayta('iş f(n): dön f(n + 1) + 1\nyaz f(0)\n') }) }); };
kur();
const g = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer], W = () => b.makine.sözcük, Y = () => b.makine.bayt;
let yeniden = 0, sonsuz = 0, kırık = 0, sayım = {};
const kare = (n = 1) => { for (let i = 0; i < n; i++) { try { b.kareYürüt(3e7); } catch (e) { if (/sonsuz/.test(e.message)) { sonsuz++; b.makine.kes(); b.kareYürüt(3e7); } else throw e; } } };
kare(3);
const harf = 'abcçdefgğhıijklmnoöprsştuüvyz   ABCÇ0123456789(){}[]"\'#:;+-*/=<>.,_\\';
const son = [];
const yap = {
  dokun() { const x = r(360), y = r(512); b.dokun(3, x, y); kare(1 + r(3)); b.dokun(5, x, y); kare(2); return [x, y]; },
  çubuk() { const i = r(9), y = g('Açılan') !== undefined ? 500 : 500; const Y0 = g('Görünen') - 13; b.dokun(3, i * 40 + 20, Y0); kare(2); b.dokun(5, i * 40 + 20, Y0); kare(2); return i; },
  uzun() { const x = r(360), y = 24 + r(440); b.dokun(3, x, y); kare(28); const x1 = r(360), y1 = r(512); for (let i = 1; i <= 5; i++) { b.dokun(4, x + ((x1 - x) * i / 5 | 0), y + ((y1 - y) * i / 5 | 0)); kare(1 + r(4)); } b.dokun(5, x1, y1); kare(2); return [x, y, x1, y1]; },
  sürü() { const x = r(360), y = r(512), y1 = r(512); b.dokun(3, x, y); kare(); for (let i = 1; i <= 4; i++) { b.dokun(4, x, y + ((y1 - y) * i / 4 | 0)); kare(); } b.dokun(5, x, y1); kare(1 + r(30)); return [y, y1]; },
  yaz() { const n = 1 + r(12); let m = ''; for (let i = 0; i < n; i++) { const h = harf[r(harf.length)]; m += h; b.tuş(h); if (r(3)) kare(); } kare(); return m; },
  tuş() { const k = [1, 2, 3, 4, 8, 9, 10, 127][r(8)], n = 1 + r(10); for (let i = 0; i < n; i++) { b.tuş(k); if (r(4)) kare(); } kare(); return [k, n]; },
  denetim() { const h = 'zyxcvbfaek'[r(10)]; b.olaylar.push(7 << 24 | harfKodu(h)); kare(2); return h; },
  çalıştır() { b.tuş(5); kare(3 + r(20)); return ''; },
  çık() { b.tuş(27); kare(2); return ''; },
  dur() { b.makine.kes(); kare(2); return ''; },
  giriş() { b.tuş(10); kare(2); return ''; },
  yapıştır() { const m = 'iş a(b)\n    dön b\n'.repeat(1 + r(5)); for (const h of m) b.tuş(h === '\n' ? 10 : h); kare(3); return m.length; },
};
const seçenekler = ['dokun', 'dokun', 'dokun', 'çubuk', 'çubuk', 'uzun', 'uzun', 'sürü', 'sürü', 'yaz', 'yaz', 'yaz', 'yaz', 'tuş', 'tuş', 'tuş', 'denetim', 'denetim', 'denetim', 'çalıştır', 'çık', 'dur', 'giriş', 'yapıştır'];
const BOŞTA = +(process.env.BOSTA ?? -1); let tutuyor = 0;
const denetle = () => {
  const açık = Y()[g('Açılan')];
  if (!açık) return;
  const M = g('Metin'), S = g('Metin_sonu'), i = g('İmleç'), ç = g('Çapa');
  const hata = (m) => { throw new Error(m); };
  if (Y()[M - 1] !== 0 || Y()[S] !== 0 && Y()[S] !== 10) hata('sınır taşları bozuk');
  if (i < M || i > S || ç < M || ç > S) hata(`imleç/çapa dışarıda ${i - M} ${ç - M} ${S - M}`);
  const T = g('Satırlar') >> 2, n = g('Satır_sayısı');
  let p = M; for (let k = 0; k < n; k++) { const a = W()[T + k * 2], girinti = W()[T + k * 2 + 1]; if (a !== p) hata(`satır ${k} ${a - M} != ${p - M}`); const sıra = W()[T + k * 2 + 2]; if (sıra <= a) hata('satır ilerlemiyor'); if (sıra - a - 1 + girinti > 58) hata(`satır ${k} çok uzun ${sıra - a}`); if ((girinti === 0) !== (Y()[a - 1] === 0 || Y()[a - 1] === 10)) hata(`devam satırı yanlış: satır ${k} girinti ${girinti} önceki bayt ${Y()[a-1]} yer ${a-M}`); p = sıra; }
  if (p !== S + 1) hata('son satır eksik');
  // geçmişin kayıtları zincir gibi birbirine bağlı mı
  const G = g('Geçmiş'), geri = g('Geri'), ileri = g('İleri'), son2 = G + g('Sınır') * 2 + 28;
  if (geri < G || ileri < geri || ileri > son2) hata(`geçmiş taştı ${geri - G} ${ileri - G} ${son2 - G}`);
  let q = G, gördü = q === geri; while (q < ileri) { const boy = W()[q >> 2]; if (boy < 24 || boy & 3) hata('kayıt boyu bozuk ' + boy); if (W()[(q + boy >> 2) - 1] !== boy) hata('kaydın kuyruğu bozuk'); if (W()[(q >> 2) + 2] + W()[(q >> 2) + 3] + 24 > boy) hata('kayıt sığmamış'); q += boy; if (q === geri) gördü = true; }
  if (q !== ileri || !gördü) hata('geçmiş zinciri kopuk');
  if (g('Yanlış') && !Y()[g('Dipnot')]) hata('notsuz yanlış işareti');
  if (g('Kurulacak') && !Y()[g('Dipnot')]) hata('notsuz kurma sözü');
  if (g('Basılan') !== BOŞTA && !tutuyor) hata('düğme basılı kaldı');
  if (g('Kaydı') < 0) hata('sayfa yukarı kaçtı');
  if (g('Boş') > 0x340000) hata('bellek sızıyor ' + g('Boş').toString(16));
};
let ad, bilgi;
try {
  for (let k = 0; k < +adım; k++) {
    ad = seçenekler[r(seçenekler.length)];
    if (ad === 'çubuk' && !Y()[g('Açılan')]) ad = 'dokun';
    if (ad === 'çalıştır' && !Y()[g('Açılan')]) ad = 'giriş';
    const kurulacak = g('Kurulacak');
    bilgi = yap[ad]();
    if (kurulacak && !Y()[g('Açılan')]) { yeniden++; kur(b.saklanan); kare(3); }        // bilgisayar yeniden kuruldu: adresler değişmiş olabilir
    sayım[ad] = (sayım[ad] ?? 0) + 1;
    son.push([k, ad, JSON.stringify(bilgi), metne(Y().slice(g('Açılan'), g('Açılan') + 24)).replace(/\0.*/s, '')].join(' ')); if (son.length > 25) son.shift();
    denetle();
    if (r(400) === 0) { kur(b.saklanan); kare(3); }
  }
  console.log('tohum', tohum, 'tamam', adım, 'adım; sonsuz', sonsuz, 'yeniden kurma', yeniden, 'en çok komut', Math.max(...b.komutlar), JSON.stringify(sayım));
} catch (e) { console.log('tohum', tohum, 'HATA', e.message, '\n' + son.join('\n'), '\nşimdi', ad, JSON.stringify(bilgi)); b.çek('/tmp/claude-0/s/919849602988/scratchpad/katip/hata.png', 1); process.exit(1); }
