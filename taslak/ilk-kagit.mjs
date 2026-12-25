// node ilk-kagit.mjs <ağaç> [çıktı dizini]: görüntüyü açar, iki yüzü bastırır, bir çeyreğini yırtıp fotoğraflar, okur, yeniden açar
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const ağaç = process.argv[2], O = process.argv[3] ?? '/tmp/claude-0/s/919849602988/scratchpad/ilk-kagit', A = (y) => import(`${ağaç}/${y}`);
mkdirSync(O, { recursive: true });
const { WasmMakine } = await A('okuyucu/makine-wasm.js'), { Başsız, png, dolapYap } = await A('araclar/ortak.mjs'), { bölümler } = await A('okuyucu/araclar/bas.mjs');
const { yapraklariBul, Toplayici } = await A('js/yaprak-oku.js'), { kâğıdaDök, fotoğrafla } = await A('testler/cekim.mjs');
const t0 = performance.now(), sn = () => ((performance.now() - t0) / 1000).toFixed(1) + ' sn';
const aç = async (g, seçenek = {}) => {
  const b = new Başsız(new Uint8Array(4), seçenek), m = await WasmMakine.kur(readFileSync(`${ağaç}/okuyucu/makine.wasm`), b.makine.aygıtlar);
  m.aç(g); b.makine = m; return b;
};
const g = new Uint8Array(readFileSync(`${ağaç}/yapim/murekkep.img`));
const b = await aç(g, { saklanan: dolapYap({ şair: readFileSync('/home/user/murekkep/veri/sair/sair.bin') }) });
b.kareYürüt(); console.log('ilk kare:', (b.makine.sayaç / 1e6).toFixed(0), 'milyon komut', sn());
b.çek(`${O}/kapak.png`, 2);
b.bölümeGit(0); b.çek(`${O}/icindekiler.png`, 2);
const k = bölümler().findIndex(({ ad }) => ad === 'Matbaa') + 1;
for (let i = 1; i < k; i++) b.senaryo('tuş aşağı');
b.senaryo('tuş giriş; bekle 60'); b.çek(`${O}/matbaa.png`, 2); console.log('Matbaa açık', sn());
b.senaryo('tuş sekme; tuş giriş');
let n = 0; const s0 = b.makine.sayaç; while (b.kâğıtlar.length < 2 && n++ < 6000) b.kareYürüt();
console.log('iki yüz basıldı:', n, 'kare,', ((b.makine.sayaç - s0) / 1e6).toFixed(0), 'milyon komut', sn(), b.kâğıtlar.map((x) => x.damlalar.length).join(' '));
for (const [i, kâğıt] of b.kâğıtlar.entries()) {
  const t = Buffer.alloc(16 + kâğıt.damlalar.length * 6); t.write('MBSK', 0, 'latin1'); t.writeUInt32LE(kâğıt.en, 4); t.writeUInt32LE(kâğıt.boy, 8); t.writeUInt32LE(kâğıt.damlalar.length, 12);
  kâğıt.damlalar.forEach((d, j) => d.forEach((v, q) => t.writeInt16LE(v, 16 + j * 6 + q * 2)));
  writeFileSync(`${O}/${['on', 'arka'][i]}.baski`, t);
}
const { en, boy, damlalar } = b.kâğıtlar[0], kalan = damlalar.filter(([x, y]) => x < en / 2 || y > boy / 2);
const foto = fotoğrafla(kâğıdaDök({ en, boy, damlalar: kalan }, 320 / 22));
writeFileSync(`${O}/foto.png`, png(foto.gri, foto.en, foto.boy)); console.log('fotoğraf', foto.en, foto.boy, sn());
const t = new Toplayici(); t.ekle(yapraklariBul(foto.gri, foto.en, foto.boy, { boylar: [[15, 21]] }));
const v = t.bitti(); console.log('okundu:', v?.length, 'bayt; aynı mı?', v && Buffer.compare(Buffer.from(v), Buffer.from(g)) === 0, sn());
if (v) { const c = await aç(new Uint8Array(v)); c.bölümeGit(0); c.çek(`${O}/cocuk.png`, 2); console.log('kâğıttan açılan bilgisayar içindekilerde', sn()); }
