// node kusak.mjs <ağaç> [png öneki]: görüntüyü açar, Matbaa'ya bastırır, kurduğu görüntüyü kâğıttakiyle karşılaştırır
import { readFileSync } from 'node:fs';
const [, , ağaç, ön] = process.argv, A = (y) => import(`${ağaç}/${y}`);
const { WasmMakine } = await A('okuyucu/makine-wasm.js'), { Başsız, ÖZ } = await A('araclar/ortak.mjs'), { bölümler } = await A('okuyucu/araclar/bas.mjs');
const g = readFileSync(`${ağaç}/yapim/murekkep.img`), b = new Başsız(new Uint8Array(4));
const m = await WasmMakine.kur(readFileSync(`${ağaç}/okuyucu/makine.wasm`), b.makine.aygıtlar); m.aç(g); b.makine = m;
const t0 = performance.now(), sn = () => ((performance.now() - t0) / 1000).toFixed(1) + ' sn';
const kaçıncı = bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1;
b.bölümeGit(kaçıncı); console.log('Matbaa açık', sn(), b.kare, 'kare');
if (ön) b.çek(`${ön}0.png`, 2);
b.senaryo('tuş sekme; tuş giriş');
let k = 0; const ilk = m.sayaç, süreler = [];
while (!b.damlalar.length && !b.kâğıtlar.length) { const n = b.kareYürüt(); süreler.push(n); if (ön && [1, 2, 5, 60].includes(++k)) b.çek(`${ön}${k}.png`, 2); if (k > 3000) throw new Error('basmaya başlamadı'); }
console.log('kurma:', ((m.sayaç - ilk) / 1e6).toFixed(0), 'milyon komut,', k, 'kare, en uzun kare', (Math.max(...süreler) / 1e6).toFixed(0), 'milyon', sn());
while (b.kâğıtlar.length < 2) b.kareYürüt();
for (let i = 0; i < 5; i++) b.kareYürüt();
if (ön) b.çek(`${ön}son.png`, 2);
console.log('iki yüz basıldı', sn(), b.kâğıtlar.map((x) => x.damlalar.length).join(' '));
// Kurulan görüntüyü bellekte ara: ÖZ'den başka bir yerde aynı baytlar var mı?
const M = Buffer.from(m.bayt.buffer, m.bayt.byteOffset, m.bayt.length); let yer = -1, bulunan = [];
while ((yer = M.indexOf(g.subarray(12), yer + 1)) >= 0) bulunan.push((yer - 12).toString(16));
console.log('görüntü şu adreslerde aynen duruyor:', bulunan.join(' '), '(ÖZ', ÖZ.toString(16) + ')');
