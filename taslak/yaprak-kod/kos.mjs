// Kütük üzerinde koştur: node kos.mjs [-v] ad ad...
import { oku, yapraklar, DIZ } from './korpus.mjs'; import { yapraklariBul, _ic } from '/home/user/murekkep/js/yaprak-oku.js'; import { izgara } from '/home/user/murekkep/js/yaprak-yaz.js'; import { readdirSync } from 'node:fs';
let adlar = process.argv.slice(2); const v = adlar.includes('-v'); adlar = adlar.filter((a) => a !== '-v'); if (!adlar.length) adlar = readdirSync(DIZ).filter((a) => a.endsWith('.bin')).map((a) => a.slice(0, -4));
let topB = 0, topC = 0;
for (const ad of adlar) {
  const f = oku(ad); const iz = [];
  const izle = (adim, s) => { if (adim === 'gozler') { iz.push(`goz ${s.length}`); return; } if (adim === 'aile') { iz.push(`\n    kor ${s[0].d.toFixed(3)}`); return; } if (adim === 'kunyesiz') { iz.push(`KUNYESIZ ${s.m}x${s.n} pul ${s.bulunan}/${s.toplam}`); return; } if (!s.kestirim) return;
    const Y = yapraklar[s.bulgu.kunye.no], g = izgara(s.m, s.n); if (!s.dogru) { s.dogru = Int8Array.from(s.yer, (_, i) => (Y.gozeler[g.govdeYeri[i]] === 1 ? 1 : -1)); }
    if (adim === 'coz') { iz.push(`[${s.govde.cozulen}]`); return; }
    let h = 0; const L = s.kestirim.L; for (let i = 0; i < s.yer.length; i++) if (L[s.yer[i]] * s.dogru[i] <= 0) h++; iz.push(`${adim} ${(100 * h / s.yer.length).toFixed(2)}`); };
  const t0 = performance.now(); const r = yapraklariBul(f.gri, f.en, f.boy, { izle }); const ms = performance.now() - t0;
  const ozet = f.gorunen.map((g, i) => { if (g < 0.7) return null; const q = r.find((x) => x.kunye && x.kunye.no === f.nolar[i]); topB += 72; topC += q ? q.cozulen : 0; if (!q) return `${f.nolar[i]}:YOK(${g.toFixed(2)})`; let bozuk = 0; q.obekler.forEach((o, b) => { if (!o) return; const Y = yapraklar[q.kunye.no]; /* doğruluk */ }); return `${q.kunye.no}:${q.cozulen}/${q.B}`; }).filter(Boolean);
  console.log(`${ad.padEnd(12)} ${(f.en * f.boy / 1e6).toFixed(1)}MP ${ms.toFixed(0).padStart(5)} ms  ${ozet.join(' ')}  px ${r.map((x) => x.istatistik.piksel.toFixed(2) + '/' + x.istatistik.dar.toFixed(2)).join(' ')}`); if (v) console.log('   ' + iz.join(' '));
}
console.log('toplam', topC, '/', topB);
