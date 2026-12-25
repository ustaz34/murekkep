// Röntgen işçisi: kâğıdı dizer, çizer, filmi çeker. Sorular ve yanıtlar oku-isci.js'dekiler gibidir.
//
//   { iş: 'diz', veri, biçim, üstlük } → { çap, adet }
//   { iş: 'çiz', görünüş }             → { resim }
//   { iş: 'film' }                     → { film }          js/rontgen.js
import { kâğıdıDiz, kâğıdıÇiz } from './kagit.js';
import { filmÇek } from '../js/rontgen.js';

let kâğıt = null, biçim = null, veri = null;
const işler = {
  diz(d) {
    ({ biçim, veri } = d);
    kâğıt = { ...kâğıdıDiz(veri, biçim), üstlük: d.üstlük };
    return { çap: kâğıt.çap, adet: kâğıt.adet };
  },
  çiz: ({ görünüş }) => ({ resim: kâğıdıÇiz(kâğıt, biçim, görünüş) }),
  film: () => ({ film: filmÇek(veri, biçim) }),
};

self.onmessage = ({ data: d }) => {
  let yanıt;
  try { yanıt = işler[d.iş](d); } catch (e) { yanıt = { hata: String(e?.stack ?? e) }; }
  self.postMessage({ no: d.no, ...yanıt }, yanıt.resim ? [yanıt.resim.data.buffer] : []);
};
