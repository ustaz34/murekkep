// Şerit, damlanın en alttaki hâli, düz yazı, yeni dosya
import { derle, Okur, dolap, yanyana, kare, kes, altalta, kaynak } from './okur.mjs';
const d = derle();
let o = new Okur(d, { klavyeBoyu: 340, saklanan: dolap({
  p: 'döngü i = 1 .. 101: yaz "{i}. satır"\nyaz "Toplam: 5050"\n',
  k: 'yaz "üç"\nyaz "satır"\nyaz "bu"\n', r: 'daire(180, 256, 150)\nkonum(150, 470); yaz "Güneş"\n',
  mektup: 'Sevgili torunum,\n\nBugün hava güzel ve bahçe yemyeşil. Yaz geldi, iş çok; ağaçları suladım ve \"bir gün\" senin de geleceğini düşündüm. Baban nasıl? Okul bitti mi?\n\nGözlerinden öperim.\nDeden\n' }) });
const k = [];
o.değ(100, 66); o.bekle(2); o.bas('çalıştır'); o.bekle(5); k.push(kare(o)); o.bas('giriş'); o.bas('çık'); o.bekle(2);
o.değ(100, 90); o.bekle(2); o.bas('çalıştır'); o.bekle(5); k.push(kare(o)); o.bas('giriş'); o.bas('çık'); o.bekle(2);
o.değ(100, 114); o.bekle(2); o.bas('çalıştır'); o.bekle(5); k.push(kare(o)); o.bas('giriş'); o.bas('çık'); o.bekle(2);
o.değ(100, 138); o.bekle(2); k.push(kare(o));
yanyana('g2a', k);
const l = [];
o.bas('çık'); o.bekle(2);
o.değ(100, 162); o.bekle(2); o.yaz('ilk'); o.bas('giriş'); o.bekle(3); l.push(kare(o));
o.yaz('Merhaba ve hoş geldin'); l.push(kare(o));
o.bas('çık'); o.bekle(3);
// en alttaki satırda damla
o = new Okur(d, { klavyeBoyu: 340, saklanan: dolap({ s: kaynak('sayilar') }) });
o.değ(100, 66); o.bekle(3); o.değ(120, 475); o.bekle(2); l.push(kare(o)); const p = [kes(o, 60, 270, 200, 70, 5)];
o.çubuk(8); o.bekle(2); o.değ(120, 475); o.çubuk(8); o.bekle(2); l.push(kare(o)); p.push(kes(o, 60, 440, 200, 70, 5));
yanyana('g2b', l); altalta('g2c', p);
