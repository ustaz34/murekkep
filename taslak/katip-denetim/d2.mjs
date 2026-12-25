import { derle, Okur, dolap, yanyana, kare, kaynak } from './okur.mjs';
const d = derle();
const p = `# Selam: ilk programım
iş selamla(ad, kaç)
    döngü i = 0 .. kaç
        yaz "{i + 1}. Merhaba {ad:metin}!"     # süslü ayraçların içi hesaplanır, sonra yazılır

Renk = 3; Uzaklık = 'a'
eğer Renk > 2 ve Uzaklık != '\\'' veya değil Renk: yaz "çok uzun bir metin, satıra sığmıyor ama olsun"
selamla("dünya", 3)
topla(3)
`;
const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ selam: p, sayfam: kaynak('sayfa') }) });
let k = [];
o.değ(100, 66); o.bekle(2); 
k.push(kare(o));
o.bas('çalıştır'); o.bekle(2); k.push(kare(o));
o.değ(100, 200); o.bekle(2); k.push(kare(o));
yanyana('d2', k);
k = [];
const [x, y] = o.yeri(2, 5);
o.uzun(x, y); k.push(kare(o));
o.çubuk(7); o.bekle(2); k.push(kare(o));
o.dokun(3, 20, 290); o.bekle(3); k.push(kare(o)); o.dokun(5, 20, 200); o.bekle(3);
yanyana('d2b', k);
