import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/sazende/son/';
const d = sistemiDerle({ ek: [S + 'saz.kalem', S + 'sazende.kalem'], uygulama: 'sazende' });
const b = new Başsız(d, { sesliGünlük: true });
const W = b.makine.sözcük, G = (ad) => W[d.derleyici.simgeler.get(ad).değer];
const dök = (ne) => { const e = G('Ezgi') >> 2, u = G('Ezgi_ucu') >> 2; const s = []; for (let n = e; n < u; n += 4) s.push(`${W[n]}:${W[n + 1]}`); console.log(ne, 'Bölüm', G('Bölüm'), 'Taksim', G('Taksim'), s.join(' ')); };
b.senaryo('bekle 200'); dök('başta');
b.senaryo('dokun 200 300; bekle 40'); dök('1');
b.senaryo('dokun 220 270; bekle 30'); dök('2');
b.senaryo('bas 230 250; bekle 10'); dök('3');
b.senaryo('sürükle 230 200 30; kaldır; bekle 20'); dök('4');
let önce = G('Taksim'); for (let i = 0; i < 100; i++) { b.kareYürüt(); if (G('Taksim') && !önce) { dök('karşılık ' + i); break; } }
