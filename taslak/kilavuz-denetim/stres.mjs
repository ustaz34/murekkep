// Okuma'yı hoyratça kullanan okur: node stres.mjs [kok]
import { pathToFileURL } from 'node:url';
const kok = process.argv[2] ?? '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta, metne } = await import(pathToFileURL(kok + '/js/harfler.js'));
const d = O.sistemiDerle({ sessiz: true });
const EN = 360;
const git = 'bekle 200; dokun 180 400; bekle 190; dokun 150 ' + (104 + 8 * 34 + 17) + '; bekle 200';
const yeni = (o = {}) => { const b = new O.Başsız(d, o); b.senaryo(git); return b; };
const ekran = (b) => Buffer.from(O.ekranBit(b.makine.bayt, b.adres).subarray(24 * EN));
// başvuru: bütün sayfalar, sabırlı bir okurla
const b0 = yeni(); const sayfalar = [ekran(b0)];
for (let i = 1; i < 14; i++) { b0.senaryo('tuş sağ; bekle 260'); sayfalar.push(ekran(b0)); }
const hangi = (b) => sayfalar.findIndex((s) => Buffer.compare(s, ekran(b)) === 0) + 1;
console.log('sayfa sayısı (tekrarsız)', new Set(sayfalar.map((s) => s.toString('base64'))).size);
const dene = (ad, senaryo, beklenen, o) => {
  const b = yeni(o); let son;
  try { b.senaryo(senaryo); son = hangi(b); } catch (e) { son = 'DURDU: ' + e.message; }
  console.log(son === beklenen ? 'iyi  ' : 'KÖTÜ ', ad, '→', son, son === beklenen ? '' : `(beklenen ${beklenen})`, 'en ağır kare', Math.round(Math.max(...b.komutlar.slice(-400)) / 1000), 'bin');
  return b;
};
const S = 'tuş sağ', L = 'tuş sol';
dene('5 hızlı sağ', Array(5).fill(S).join(';') + ';bekle 260', 6);
dene('20 hızlı sağ', Array(20).fill(S).join(';') + ';bekle 260', 12);
dene('5 sağ 3 sol', [...Array(5).fill(S), ...Array(3).fill(L)].join(';') + ';bekle 260', 3);
dene('ilk sayfada sol', L + ';bekle 60', 1);
dene('6 hızlı dokunuş sağ alt', Array(6).fill('dokun 330 480').join(';') + ';bekle 260', 7);
dene('dokun sağ, sonra hemen sol', 'dokun 330 480; dokun 20 480; bekle 260', 1);
dene('yukarı kaydır', 'bas 200 470; sürükle 200 250 8; kaldır; bekle 260', 2);
dene('aşağı kaydır (ilk sayfa)', 'bas 200 200; sürükle 200 400 8; kaldır; bekle 260', 1);
dene('sola kaydır', 'bas 320 470; sürükle 60 470 8; kaldır; bekle 260', 2);
dene('az çek vazgeç', 'bas 320 470; sürükle 300 470 6; kaldır; bekle 260', 1);
dene('çek geri getir', 'bas 320 470; sürükle 100 470 6; sürükle 318 470 6; kaldır; bekle 260', 1);
dene('3 hızlı fiske', Array(3).fill('bas 320 470; sürükle 120 470 3; kaldır').join(';') + ';bekle 260', 4);
dene('sonda 3 fiske', Array(13).fill(S).join(';') + ';' + Array(3).fill('bas 320 470; sürükle 120 470 3; kaldır').join(';') + ';bekle 260', 12);
dene('sondan bir önce iki fiske', Array(10).fill(S).join(';') + ';' + Array(2).fill('bas 320 470; sürükle 120 470 3; kaldır').join(';') + ';bekle 260', 12);
dene('fiske sırasında ters fiske', 'bas 320 470; sürükle 120 470 3; kaldır; bas 60 470; sürükle 300 470 3; kaldır; bekle 260', 1);
dene('tutarken tuş', 'bas 320 470; sürükle 200 470 4; tuş sağ; tuş sağ; kaldır; bekle 260', 4);
dene('dizinde VII', 'dokun 120 358; bekle 260', 8);
dene('dizinde ok tuşları', 'tuş aşağı; tuş aşağı; tuş aşağı; tuş giriş; bekle 260', 4);
dene('elle sayfa sonu', Array(12).fill('tuş aşağı').join(';') + ';bekle 260', 2);
dene('boşluk', 'tuş boşluk; bekle 260', 2);
// dönerken çıkış
for (const [ad, s] of [['dönerken ESC', 'tuş sağ; tuş çık'], ['dönerken içindekiler oku', 'tuş sağ; dokun 40 10'], ['tutarken ESC', 'bas 320 470; sürükle 200 470 4; tuş çık']]) {
  const b = yeni(); try { b.senaryo(s + ';bekle 100'); b.çek(`g/st-${ad.replace(/ /g, '_').replace(/[^\w]/g, '')}.png`, 1); console.log(ad, 'sayfa', hangi(b)); } catch (e) { console.log(ad, 'DURDU', e.message); }
}
