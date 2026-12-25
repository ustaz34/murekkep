import { derle, Okur, dolap } from './okur.mjs';
const d = derle();
let kötü = 0, top = 0;
for (let y = 60; y < 500; y += 22) for (const kay of [150, 300, 420]) {
  const o = new Okur(d, { klavyeBoyu: 300, saklanan: dolap({ p: 'yaz 1\n' }) });
  o.sürü(200, 480, 200, 480 - kay);
  o.değ(100, y); o.bekle(3); const ilk = o.açılan; if (!ilk) continue;
  o.değ(100, 200); o.bekle(3);
  o.değ(30, 10); o.bekle(10);
  top++; if (o.açılan) { kötü++; if (kötü < 6) console.log(`${ilk} dosyasından çıkarken ${o.açılan} açıldı`); }
}
console.log(kötü, '/', top);
