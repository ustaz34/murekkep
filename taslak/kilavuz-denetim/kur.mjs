import { pathToFileURL } from 'node:url';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const d = O.sistemiDerle({ sessiz: true });
const b = new O.Başsız(d, { sesliGünlük: true });
const ctrl = (h) => { b.olaylar.push(7 << 24 | h.charCodeAt(0)); b.kareYürüt(); b.kareYürüt(); };
b.senaryo('bekle 200; dokun 180 400; bekle 190; dokun 150 ' + (104 + 17) + '; bekle 60; bas 180 400; sürükle 180 100 6; kaldır; bekle 30; bas 180 400; sürükle 180 60 6; kaldır; bekle 60; bas 180 400; sürükle 180 60 6; kaldır; bekle 90; dokun 100 471; bekle 30; çek g/q0.png 1');
ctrl('f');
b.senaryo('yaz kamış kalem; tuş giriş; bekle 5; çek g/q1.png 1; yaz tüy kalem; bekle 5; çek g/q2.png 1; dokun 20 500; bekle 5; çek g/q3.png 1; dokun 20 500; bekle 300; çek g/q4.png 1; dokun 180 400; bekle 200; çek g/q5.png 1');
