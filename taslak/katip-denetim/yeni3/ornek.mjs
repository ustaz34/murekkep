import { sistemiDerle, Okur, dolap, yanyana, kare, KÂTİP } from './okur.mjs';
const K = new URL('../kopya3/kaynak/', import.meta.url).pathname;
const d = sistemiDerle({ sessiz: true, uygulama: 'örnekler', ek: ['katip', 'okuma', 'ornekler'].map((a) => K + a + '.kalem') });
const o = new Okur(d), g = [];
const ses = () => o.makine.durdu;
g.push(kare(o));
const çek = () => g.push(kare(o));
// 1. ilk örnek çalışır, okla çıkılır
o.değ(120, 112); o.bekle(40); çek();
o.değ(30, 10); o.bekle(3); çek();
// 2. yılan çalışır, DUR'a basılır
o.değ(120, 148); o.bekle(30); çek();
o.dur(); o.bekle(3); çek();
console.log('durdu mu', !!o.makine.durdu, 'Açılan', JSON.stringify(o.açılan));
yanyana('yeni-ornek1', g);
