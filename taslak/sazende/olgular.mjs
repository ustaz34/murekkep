import { Saz } from '/home/user/murekkep/veri/saz/makinede.mjs';
const s = new Saz();
const k = (x) => (x / 256).toString().replace('.', ',');
s.makamlar.forEach((ad, m) => {
  s.çağır('makam_kur', s.oku('Makamlar') + m * 40);
  const [ç, i, g] = ['Çıkan', 'İnen', 'Geçki'].map((d) => [...s.dizi(d, 16, -4)]);
  const M = s.dizi('Makam', 10), metin = [...M].map((a) => s.metin(a));
  const adı = (x) => s.metin(s.çağır('perde_adı', x));
  console.log(`\n${ad}: ${metin[1]}  nağme: ${metin.slice(6).map((t) => t.split(' ').length).join('+')}`);
  console.log('  çıkan ', ç.map(k).join(' ')); console.log('  inen  ', i.map(k).join(' ')); console.log('  geçki ', g.map(k).join(' '));
  console.log('  adlar ', i.map(adı).join(' | '));
  const G = +metin[1][1], T = +metin[1][2];
  console.log('  güçlü', adı(i[4 + G]), '; meyan perdesi', adı(i[4 + T]), '; yeden', adı(i[3]), '; asma', [...new Set(metin[1].slice(5))].map((c) => adı(i[4 + (c > '9' ? c.charCodeAt(0) - 123 : +c)])).join(', '), '; plan', metin[1][4], '; 3. dem', (i[4] / 256 - 53 + metin[1].charCodeAt(3) - 48 ), adı(((i[4] / 256) - 53 + metin[1].charCodeAt(3) - 48) * 256));
});
// yankının sönmesi: bir darbe, sonra enerji
const n = 22050 * 2; s.çağır('saz_kur', 0, 1, 0);
const e = []; const öbek = () => s.dizi('Öbek', 18), kar = () => s.dizi('Karışım', 18);
kar().fill(0); for (let j = 0; j < 400; j++) s.çağır('yankıla');
kar()[0] = 1 << 24; s.çağır('yankıla'); kar().fill(0);
const x = []; for (let j = 0; j < n / 18; j++) { s.çağır('yankıla'); x.push(...öbek()); }
let top = 0; const E = new Float64Array(x.length); for (let i = x.length - 1; i >= 0; i--) { top += x[i] * x[i]; E[i] = 10 * Math.log10(top + 1e-9); }
const an = (dB) => { let i = 0; while (E[i] > E[0] + dB) i++; return i / 22050; };
console.log('\nyankı: -5 dB', an(-5).toFixed(3), '-25 dB', an(-25).toFixed(3), '-35', an(-35).toFixed(3), 'T60 ≈', (3 * (an(-25) - an(-5))).toFixed(2), 'sn');
