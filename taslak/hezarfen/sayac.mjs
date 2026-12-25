import { readFileSync } from 'node:fs'; import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const src = readFileSync('kare.mjs', 'utf8');
const KARELER = eval('(' + src.match(/export const KARELER = (\{[\s\S]*?\n\});/)[1] + ')');
const kesir = (x) => Math.round(x * 65536), açı = (x) => Math.round(x * 65536 / 360);
const adlar = Object.keys(KARELER);
const sayılar = adlar.map((ad) => { const [x, y, z, yön, eğim, odak, orta, kanat, yatış, kanadın, an, burun, esneme] = KARELER[ad];
  return [kesir(x), kesir(y), kesir(z), açı(yön), kesir(eğim), açı(yatış), odak, orta, an, açı(kanadın), kanat, kesir(burun), esneme]; });
const deneme = `
iş sına()
    dünya_kur()
    aygıt(1, EKRAN)
    döngü p = Deneme_kameraları .. Deneme_kameraları + ${adlar.length * 52} adım 52
        Kuş_x = p[0]; Kuş_y = p[1]; Kuş_z = p[2]; Kuş_yönü = p[3]; Kuş_eğimi = p[4]; Kuş_yatışı = p[5]
        Odak = p[6]; Orta = p[7]; An = p[8]
        Kanat_yatışı = p[9]; Dışarıdan = p[10]; Kanat_burnu = p[11]; Esneme = p[12]
        doldur(Say, 0, 4096)
        sahne()
        eğer Dışarıdan >= 0: uçanı_çiz()
        eğer p == Deneme_kameraları: korkuluk(466)
        aygıt(1, EKRAN)
    döngü kare(): geç
Deneme_kameraları = [${sayılar.flat().join(', ')}]
`;
const d = sistemiDerle({ ek: ['istanbul', 'hezarfen'].map((a) => `sayac/${a}.kalem`), ekMetin: deneme, uygulama: 'sına', sessiz: true });
const b = new Başsız(d); const g = (ad) => b.makine.sözcük[d.derleyici.simgeler.get(ad).değer];
while (b.adres === 0) b.kareYürüt();
console.log('nesne', g('Nesne_n'), 'yapı', g('Yapı_n'));
const top = new Array(300).fill(0);
for (const ad of adlar) {
  b.kareYürüt(); const q = g('Say') >> 2, s = [...b.makine.sözcük.slice(q, q + 300)];
  s.forEach((v, i) => top[i] += v);
  const ev = (a, e) => s.slice(50 + a, 50 + e).reduce((x, y) => x + y, 0), ağ = (a, e) => s.slice(150 + a, 150 + e).reduce((x, y) => x + y, 0);
  console.log(ad.padEnd(11), 'çokgen', s[0], 'satır', s[1], 'çoksöz satır', s[2], 'söz', s[3], '| kip', s.slice(10, 15).join('/'), '| hücre', s[6], 'yüz', s[8], 'su', s[9], 'küçük', s[7], 'mühür', s[5],
    '| çizik yatay', s[24], 'yatık', s[20], s[22], 'dik', s[21], s[23], '| ev 0-2:', ev(0, 3), '3-5:', ev(3, 6), '6-9:', ev(6, 10), '10-22:', ev(10, 23), '23+:', ev(23, 61), '| ağaç 0-2:', ağ(0, 3), '3-9:', ağ(3, 10), '10-22', ağ(10, 23), '23+', ağ(23, 61));
}
