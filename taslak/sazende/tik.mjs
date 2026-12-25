// Makam değişirken, susarken, ses kesilirken çıt var mı? Ölçü: yüksek geçiren (ikinci fark) sesin 3 ms'lik en büyüğü.
import { sür } from './sür.mjs';
const Z = '/home/user/murekkep/kaynak/saz.kalem';
const hp = (s) => { const o = new Float64Array(s.length); for (let i = 2; i < s.length; i++) o[i] = Math.abs(s[i] - 2 * s[i - 1] + s[i - 2]); return o; };
const en = (h, a, b) => { let m = 0; for (let i = Math.max(0, a); i < Math.min(h.length, b); i++) m = Math.max(m, h[i]); return m; };
for (const ç of [0, 1]) {
  const oran = [], sessiz = [];
  for (let t = 1; t <= 12; t++) {
    const n1 = 22050 * 5 + t * 1777, n2 = 11025;
    const r = sür(Z, `
T = yer(${(n1 + n2) * 4})
saz_kur(${t % 10}, ${t}, ${ç})
saz_doldur(T, ${n1})
saz_kur(${(t + 3) % 10}, ${t}, ${ç})
saz_doldur(T + ${n1 * 4}, ${n2})
aygıt(4, T, ${n1 + n2})
`);
    const h = hp(r.ses), plk = []; for (let i = 22050 * 2; i < n1 - 1000; i += 66) plk.push(en(h, i, i + 66)); plk.sort((a, b) => a - b);
    const d = en(h, n1 - 20, n1 + 60), med = plk[plk.length >> 1], tepe = plk.at(-1);
    oran.push((20 * Math.log10(d / med)).toFixed(0) + '/' + (20 * Math.log10(d / tepe)).toFixed(0));
  }
  console.log(ç ? 'ud' : 'tanbur', 'makam değişimi: ortancaya göre dB / en büyük mızraba göre dB:', oran.join('  '));
}
