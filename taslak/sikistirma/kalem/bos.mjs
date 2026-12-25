import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const s = sistemiDerle({ sessiz: true }); const b = new Başsız(s);
for (let i = 0; i < 5; i++) b.kareYürüt();
const ad = s.derleyici.simgeler.get('Boş'); console.log('Boş', '0x' + (b.makine.sözcük[ad.değer] >>> 0).toString(16), 'Kayıtlar', '0x' + (b.makine.sözcük[s.derleyici.simgeler.get('Kayıtlar').değer]>>>0).toString(16), 'açılış komutu', b.komutlar.slice(0,5));
