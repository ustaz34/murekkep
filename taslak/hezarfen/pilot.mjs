// Pilotlar: uçuşun Kalem'deki kodunu makinenin içinde, resim çizmeden uçurur. node pilot.mjs [dizin] [--iz]
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const ÇİZ = +(process.argv.find((a) => a.startsWith('--ciz='))?.slice(6) ?? 0); const kom = []; let enK = 0, enY = '';
const dizin = process.argv[2] ?? 'yeni', iz = process.argv.includes('--iz');
const d = sistemiDerle({ sessiz: true, ek: ['istanbul', 'hezarfen'].map((a) => `${dizin}/${a}.kalem`), uygulama: 'pilot', ekMetin: `
iş pilot()
    dünya_kur()
    döngü
        aygıt(1, EKRAN)
        eğer Pilotun_isteği: kuleye_çık(); Hâl = UÇUYOR; Pilotun_isteği = 0; Çiz = 0
        döngü i = 0 .. 25: eğer Hâl == UÇUYOR: uçuş_adımı()
        Kuş_eğimi = Süzülüş
        eğer Çiz: An += 100; Odak = 420; Orta = 232; Dışarıdan = Çiz - 1; resmi_çiz(9000)
` });
const b = new Başsız(d), M = b.makine.sözcük, yeri = (ad) => d.derleyici.simgeler.get(ad).değer;
const V = new Proxy({}, { get: (_, ad) => M[yeri(ad)], set: (_, ad, x) => { M[yeri(ad)] = Math.round(x); return true; } });
while (!b.adres) b.kareYürüt();
const R = 65536, LODOS = 6, MEYDAN = [3234, -749], kırp = (x, a = 1) => Math.max(-a, Math.min(a, x));
const açıya = (istenen) => { const e = istenen - V.Uçan_yönü / R / 4096 * 2 * Math.PI; return Math.atan2(Math.sin(e), Math.cos(e)); };
const hedefe = (dx, dy, hız) => { const u = Math.hypot(dx, dy) || 1, yan = (dx - dy) / u * LODOS; return kırp(açıya(Math.atan2(dx, dy) + Math.asin(kırp(yan / hız, 0.95))) * 2.5); };
const çemberde = (dx, dy, r, hız) => { const u = Math.hypot(dx, dy) || 1, s = (u - r) / r * 1.2, x = (dy - dx * s) / u, y = (-dx - dy * s) / u, n = Math.hypot(x, y); return kırp(açıya(Math.atan2(x / n * hız - LODOS, y / n * hız - LODOS)) * 2 + 0.4); };
export function uç(yol) {
  V.Dümen_sağa = 0; V['Dümen_öne'] = 0; V['Pilotun_isteği'] = 1; b.kareYürüt();
  let n = 0, t = 0, enAz = 99, enÇok = 0; const izi = [];
  for (; t < 6000 && V.Hâl === 1; t++) {
    const p = yol[n], hız = V.Hız / R, [hx, hy] = p.x === undefined ? MEYDAN : [p.x, p.y];
    const dx = hx - V['Uçan_x'] / R, dy = hy - V['Uçan_y'] / R, u = Math.hypot(dx, dy), h = V['Yükseklik'] / R, z = V['Uçan_z'] / R;
    enAz = Math.min(enAz, hız); enÇok = Math.max(enÇok, hız);
    if (iz && t % 40 === 0) izi.push(`${(t / 10).toFixed(0)}s x${(V['Uçan_x'] / R).toFixed(0)} y${(V['Uçan_y'] / R).toFixed(0)} z${z.toFixed(0)} v${hız.toFixed(1)} d${(V.Dikey / R).toFixed(1)}`);
    let sağa, öne = p.öne ?? 0;
    if (p.çık) { sağa = çemberde(-dx, -dy, p.r ?? 60, hız); if (z > p.çık) n++; }
    else if (p.x !== undefined) { sağa = hedefe(dx, dy, hız); if (u < p.r) n++; }
    else {
      const yeter = 6 + u / 14;
      sağa = p.serbest ? 0 : h > yeter + 25 && u < 230 ? çemberde(-dx, -dy, 110, hız) : hedefe(dx, dy, hız);
      if (u < 230 && h > yeter + 30) öne = 0.4;
    }
    V.Dümen_sağa = sağa * R; V['Dümen_öne'] = öne * R; const çiz = ÇİZ && t % ÇİZ === 0; V['Çiz'] = çiz ? (process.argv.includes('--gozunden') ? 1 : 2) : 0; const k = b.kareYürüt(); if (çiz) { kom.push(k); if (k > enK) { enK = k; b.çek('is/en_agir.png', 1); enY = `[${['Kuş_x','Kuş_y','Kuş_z'].map((a) => (V[a] / R).toFixed(0))}, ${(V['Kuş_yönü'] * 360 / 4096).toFixed(1)}, ${(V['Kuş_eğimi'] / R).toFixed(3)}, 420, 232, 1, ${(V['Kuş_yatışı'] * 360 / 4096).toFixed(1)}, ${(V['Kanat_yatışı'] * 360 / 4096).toFixed(1)}, ${V.An}, ${(V.Kanat_burnu / R).toFixed(2)}, 2600]`; } }
  }
  return { hâl: V.Hâl, süre: t / 10, kalan: V.Kalan, x: V['Uçan_x'] / R, y: V['Uçan_y'] / R, enAz, enÇok, izi };
}
const T = { x: 480, y: 320 };
const YOLLAR = [
  ['dokunmadan', [{ serbest: 1 }]], ['dümdüz hedefe', [{}]], ['dümdüz, hafif çekerek', [{ öne: -0.07 }]], ['dümdüz, dalarak', [{ öne: 0.2 }]],
  ['Tophane üstünden, dönmeden', [{ ...T, r: 60 }, {}]], ["Tophane'de 200 m", [{ ...T, r: 80 }, { ...T, çık: 200 }, {}]],
  ["Tophane'de 250 m", [{ ...T, r: 80 }, { ...T, çık: 250 }, {}]], ["Tophane'de 300 m", [{ ...T, r: 80 }, { ...T, çık: 300 }, {}]],
  ["Tophane'de 340 m", [{ ...T, r: 80 }, { ...T, çık: 340 }, {}]],
];
for (const [ad, yol] of YOLLAR) {
  const s = uç(yol);
  console.log(`${ad.padEnd(30)} ${['', 'havada', 'suda', 'damda', 'MEYDANDA'][s.hâl].padEnd(9)} ${String(s.kalan).padStart(5)} m  ${s.süre.toFixed(0).padStart(4)} s  (${s.x.toFixed(0)}, ${s.y.toFixed(0)})  hız ${s.enAz.toFixed(1)}–${s.enÇok.toFixed(1)}`);
  if (iz) console.log('   ' + s.izi.join('\n   '));
}
if (ÇİZ) console.log(`resim ${kom.length}: ortalama ${(kom.reduce((a, c) => a + c) / kom.length / 1e6).toFixed(2)} M, %95 ${(kom.sort((a, c) => a - c)[kom.length * 0.95 | 0] / 1e6).toFixed(2)} M, en çok ${(enK / 1e6).toFixed(2)} M ${enY}`);
