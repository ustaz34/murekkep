import { sistemiDerle, Okur, dolap, yanyana, kare, KÂTİP, ÇALIŞTIR, GERİ_AL } from './okur.mjs';
const K = new URL('../kopya3/kaynak/', import.meta.url).pathname;
const d = sistemiDerle({ sessiz: true, uygulama: 'örnekler', ek: ['katip', 'okuma', 'ornekler'].map((a) => K + a + '.kalem') });
const o = new Okur(d), g = [], çek = () => g.push(kare(o));
o.değ(320, 150); o.bekle(5); çek();                       // yılanın kalemi
console.log('açılan', o.açılan, o.değer('Satır_sayısı'));
o.denetim('f'); o.yaz('Kuyruk'); o.bas(10); o.bekle(3);
console.log('bulunan', o.seçili, o.imleç);
o.yaz('şey'); o.çubuk(ÇALIŞTIR); o.bekle(60); çek();
console.log('dipnot', o.dipnot);
o.denetim('z'); o.bekle(3); o.çubuk(ÇALIŞTIR); o.bekle(30); çek();
o.değ(30, 10); o.bekle(5); çek();
console.log('dipnot2', JSON.stringify(o.dipnot), o.açılan);
o.değ(30, 10); o.bekle(5); çek();
console.log('durdu mu', !!o.makine.durdu, JSON.stringify(o.açılan));
yanyana('yeni-ornek2', g);
