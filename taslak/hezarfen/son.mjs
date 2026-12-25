// Oyunu gerçekten oynatır, uçanı istenen yere koyar: node son.mjs [dizin] ad…  → is/s_<ad>_<n>.png
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const dizin = process.argv[2] ?? 'yeni', seç = process.argv.slice(3);
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `${dizin}/${a}.kalem`), uygulama: 'hezarfen' });
const yeri = (ad) => d.derleyici.simgeler.get(ad).değer, R = 65536;
const YERLER = { suda: [2400, -560, 12, 1100], damda: [2900, -300, 90, 1200], meydanda: [3190, -760, 130, 1000], sur: [900, -1000, 10, 2300], ortada: [3215, -745, 30, 1230], burun: [1500, -1100, 8, 2800] };
for (const ad of seç.length ? seç : ['suda', 'damda', 'meydanda']) {
  const b = new Başsız(d, { kareMs: 33.4 }), M = b.makine.sözcük, V = new Proxy({}, { get: (_, a) => M[yeri(a)], set: (_, a, x) => { M[yeri(a)] = Math.round(x); return true; } });
  b.senaryo('bekle 5; dokun 180 300; bekle 30; dokun 180 300; bekle 20');
  const [x, y, z, yön] = YERLER[ad];
  if (ad === 'meydanda') V['Uçan_x'] = 3234 * R, V['Uçan_y'] = -749 * R, b.kareYürüt(), V['Uçan_z'] -= V['Yükseklik'] - 16 * R; else V['Uçan_z'] = z * R;
  V['Uçan_x'] = x * R; V['Uçan_y'] = y * R; V['Uçan_yönü'] = yön * R;
  let n = 0; while (V.Hâl === 1 && n < 900) { b.kareYürüt(); n++; }
  let k = 0; for (const kaç of [30, 60, 150]) { b.senaryo(`bekle ${kaç}`); b.çek(`is/s_${ad}_${k++}.png`, 1); }
  console.log((V['Uçan_x']/R).toFixed(1),(V['Uçan_y']/R).toFixed(1),(V['Uçan_z']/R).toFixed(1),V['Kuş_yönü'],(V['Kuş_z']/R).toFixed(1),V['Kuş_eğimi']/R,V['Kuş_yatışı']); console.log(ad, 'hâl', V.Hâl, 'kalan', V.Kalan, 'kare', n, 'komut', (b.komutlar.slice(-20).reduce((a, c) => a + c) / 20 / 1e6).toFixed(2));
}
