// İçinden başka uygulama açan program: Taban'dan başlayan bellek Kâtip'in kendisinindir.
import { derle, Okur, dolap, yanyana, kare, kaynak, KÂTİP } from './okur.mjs';
const K = '/home/user/murekkep/kaynak/';
const d = derle({ ek: [KÂTİP, K + 'okuma.kalem', K + 'ornekler.kalem', K + 'mangala.kalem', K + 'hattat.kalem'], uygulama: 'kâtip' });
const metin = 'iş gez()\n    döngü\n        Boş = Taban\n        a = yer(1000000)\n        doldur(a, 65, 1000000)\n        eğer değil kare(): dön\ngez()\nyaz "döndü"\n';
const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: metin, q: 'yaz 1\n' }) });
o.değ(100, 66); o.bekle(2); o.bas('çalıştır'); o.bekle(5);
try { o.dur(); o.bekle(5); console.log('açılan', JSON.stringify(o.açılan), 'metin sağlam', o.metin === metin, o.dipnot); } catch (e) { console.log('HATA', e.message.slice(0, 200)); }
