import { Saz } from '/home/user/murekkep/veri/saz/makinede.mjs';
let t = performance.now(); const s = new Saz(); console.log('kuruluş', (performance.now() - t).toFixed(0), 'ms', s.makamlar.join(' '));
console.log(s.adlar.get('saz_kur'), s.adlar.get('TEL_BOYU'), s.adlar.get('Taksim'));
t = performance.now(); s.çağır('saz_kur', 3, 1, 0); console.log('saz_kur', s.komut, (performance.now() - t).toFixed(0), 'ms');
t = performance.now(); const x = s.çal(22050 * 5); console.log('5 sn', s.komut / x.length, (performance.now() - t).toFixed(0), 'ms', Math.max(...x), s.oku('Taksim'), s.tel('T_CAN', 0), s.metin(s.çağır('perde_adı', s.oku('Duyulan'))));
console.log([...s.dizi('İnen', 16, -4)].map((a) => a / 256).join(' '));
