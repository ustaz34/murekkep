// node fark.mjs <ağaç>: matbaanın kurduğu görüntü ile yap.mjs'ninkini parça parça karşılaştırır
import { readFileSync } from 'node:fs';
const [, , ağaç] = process.argv, A = (y) => import(`${ağaç}/${y}`);
const { WasmMakine } = await A('okuyucu/makine-wasm.js'), { Başsız, sistemiDerle, tohumuDerle, arşiv, TOHUM_YERİ } = await A('araclar/ortak.mjs'), { bölümler } = await A('okuyucu/araclar/bas.mjs');
const g = readFileSync(`${ağaç}/yapim/murekkep.img`), b = new Başsız(new Uint8Array(4)), d = sistemiDerle({ sessiz: true });
const m = await WasmMakine.kur(readFileSync(`${ağaç}/okuyucu/makine.wasm`), b.makine.aygıtlar); m.aç(g); b.makine = m;
b.bölümeGit(bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1);
b.senaryo('tuş sekme; tuş giriş; bekle 10');
const M = Buffer.from(m.bayt.buffer, m.bayt.byteOffset, m.bayt.length), W = m.sözcük, S = (ad) => d.derleyici.simgeler.get(ad).değer;
const boş = W[S('Boş')], taban = W[S('Taban')]; console.log('Boş', boş.toString(16), 'Taban', taban.toString(16));
// g: Taban'dan sonra ilk sözcüğü 10 << 16 | 27 ve üçüncüsü makul olan yer
for (let a = taban; a < boş; a += 4) if (M.readInt32LE(a) === g.readInt32LE(0) && M.readInt32LE(a + 12) > 1000) {
  const n = M.readInt32LE(a + 12), x = M.subarray(a, a + n); console.log('kurulan', a.toString(16), 'boy', n, 'kâğıttaki', g.length);
  console.log('baş', [...Array(10)].map((_, i) => x.readInt32LE(i * 4).toString(16)).join(' ')); console.log('baş', [...Array(10)].map((_, i) => g.readInt32LE(i * 4).toString(16)).join(' '));
  for (let i = 40; i < n; i++) if (x[i] !== g[i]) { console.log('ilk fark', i); break; }
  const ds = a + 0x20000; console.log('derleyici', M.readInt32LE(ds), M.readInt32LE(ds + 4)); const { derleyici: t } = tohumuDerle(); const kod = Buffer.from(t.bellek.subarray(TOHUM_YERİ.kod, t.Kod * 4)), veri = Buffer.from(t.bellek.subarray(TOHUM_YERİ.veri, t.Veri));
  console.log('beklenen', kod.length, veri.length, 'kod aynı', M.subarray(ds + 8, ds + 8 + kod.length).equals(kod), 'veri aynı', M.subarray(ds + 8 + kod.length, ds + 8 + kod.length + veri.length).equals(veri));
  const ys = ds + 0x8000, ar = Buffer.concat([veri, arşiv(d.metin)]); for (let i = 0; i < ar.length; i++) if (M[ys + i] !== ar[i]) { console.log('yazı farkı', i, 'bağlam', JSON.stringify(M.subarray(ys + i - 40, ys + i + 40).toString('latin1')), JSON.stringify(ar.subarray(i - 40, i + 40).toString('latin1'))); break; }
  break;
}
