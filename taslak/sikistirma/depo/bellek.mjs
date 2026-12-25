// matbaada görüntüyü_kur çağrılınca elde ne kadar bellek var
const [, , ağaç] = process.argv, A = (y) => import(`${ağaç}/${y}`);
const { Başsız, sistemiDerle } = await A('araclar/ortak.mjs'), { bölümler } = await A('okuyucu/araclar/bas.mjs');
const d = sistemiDerle({ sessiz: true }), b = new Başsız(d), W = b.makine.sözcük, S = (ad) => W[d.derleyici.simgeler.get(ad).değer];
b.senaryo('bekle 5'); console.log('açılışta Boş', S('Boş').toString(16), 'Taban', S('Taban').toString(16));
b.bölümeGit(bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1); console.log('Matbaa sayfasında Boş', S('Boş').toString(16));
const kur = d.derleyici.simgeler.get('görüntüyü_kur').değer, sık = d.derleyici.simgeler.get('sıkıştır').değer, m = b.makine;
b.senaryo('tuş sekme'); b.tuş('giriş'); let n = 0; m.yanıtla(0);
while (n < 3e9) { if (m.pc === kur) { console.log('görüntüyü_kur girişinde Boş', S('Boş').toString(16)); } if (m.pc === sık) { console.log('sıkıştır girişinde Boş', S('Boş').toString(16), 'dolap boyu', (S('Kayıtlar') + W[(S('Kayıtlar') >> 2) + 1] - 0x400000).toString(16)); break; } const s = m.yürüt(1); if (s === 1) { m.yanıtla(b.olaylar.length ? 0 : 0); } n++; }
