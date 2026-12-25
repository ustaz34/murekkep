import { rastgele, baytlar, kagit, boya, karala, fotograf, oku } from './testbenz.mjs'; import { yaprakla } from '/home/user/murekkep/js/yaprak-yaz.js'; import { png } from './benzetim.mjs';
const kucukler = yaprakla(baytlar(3519 * 3, 21), { m: 6, n: 8, p: 48, eslik: 1 });
const durum = (ad, foto, sec) => { const { sonuc, tam, ms } = oku(foto, { ...sec, izle: (k, s) => { if (k === 'kunyesiz') console.log('   künyesiz', s.m, s.n, s.bulunan, s.toplam); if (k === 'aile') console.log('   kor', s[0].d.toFixed(3)); } }); console.log(ad, 'tam', tam, ms.toFixed(0), 'ms', sonuc.map((y) => `${y.kunye?.no}:${y.cozulen}/${y.B} ${y.m}x${y.n} px ${y.istatistik.piksel?.toFixed(2)}`).join(' ')); png(`son/${ad}.png`, foto.en, foto.boy, foto.gri); };
{ const k = kagit([kucukler[0]]); const r = rastgele(5); const { S, T } = kucukler[0];
  karala(k, 20, 20, 20 + S, 20 + T, 900, 3, r); boya(k, 20 + 0.7 * S, 20 + 0.3 * T, 22, (v) => 0.55 * v); boya(k, 20 + 7.5, 20 + T - 7.5, 9, () => 255);
  durum('karala', fotograf(k, { en: 1150, boy: 1050, olcek: 3.4, donme: 75, yatma: 18, tohum: 4 })); }
{ const k = kagit([kucukler[3]]); durum('dusuk', fotograf(k, { en: 880, boy: 900, olcek: 2.4, donme: 41, yatma: 10, bulanik: 0.7, kum: 0.015, isik: [0.35, 0.2, 0.2, 0], tohum: 6 })); }
