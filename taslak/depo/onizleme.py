# Önizleme dalına: "Kâğıdım yok" düğmesi, şairli arka yüz, kapaktaki önizleme notu.
import sys
K=sys.argv[1].rstrip('/')+'/'
def degis(yol, ciftler):
    s=open(K+yol,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(yol,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+yol,'w',encoding='utf-8').write(s)
degis('okuyucu/index.html',[
('''      <button type="button" class="düğme" data-iş="ışık" ''','''      <button type="button" class="düğme" data-iş="hazır" data-söz="okuma.hazır" hidden></button>
      <button type="button" class="düğme" data-iş="ışık" '''),
('''data-söz="kapak.kaynak"></a>
    </p>
''','''data-söz="kapak.kaynak"></a>
    </p>
    <p class="önizleme" data-söz="kapak.önizleme"></p>
'''),
])
degis('okuyucu/okuma.js',[
('''    this.düğmeler.vazgeç.addEventListener('click', () => this.vazgeç());
''','''    this.düğmeler.vazgeç.addEventListener('click', () => this.vazgeç());
    this.düğmeler.hazır.addEventListener('click', () => { if (this.açık && !this.bitiyor) this.#bitir({ veri: this.hazır, levhalar: [] }); });
'''),
('''  // tür 0: bilgisayar, 1: ek yaprak. dosyalar verilirse kamera açılmaz.
  oku({ tür = 0, dosyalar = null } = {}) {
    this.tür = tür;
''','''  // tür 0: bilgisayar, 1: ek yaprak. dosyalar verilirse kamera açılmaz. hazır: kâğıdı olmayana
  // verilecek yaprağın baytları
  oku({ tür = 0, dosyalar = null, hazır = null } = {}) {
    this.tür = tür;
    this.hazır = hazır;
    this.düğmeler.hazır.hidden = !hazır;
'''),
])
degis('okuyucu/ana.js',[
('''  const sonuç = await okuma.oku({ tür: 1 });
''','''  // Kâğıdı olmayan, arkasındaki şairi sayfadan alabilir.
  const sonuç = await okuma.oku({ tür: 1, hazır: dolap.içinde('şair') ? null : baytlar(gömülü.şair) });
'''),
])
degis('okuyucu/saklama.js',[
('''  async boşalt() { this.veri = null; await yaz('dolap', null); }
''','''  async boşalt() { this.veri = null; await yaz('dolap', null); }
  // Dolapta bu adla bir dosya var mı? Kayıtların biçimini kaynak/dolap.kalem anlatır.
  içinde(ad) {
    const v = this.veri, boylar = v && new DataView(v.buffer, v.byteOffset, v.byteLength);
    for (let i = 8, boy; v && i + 32 <= v.length; i += boy) {
      if (metne(v.subarray(i + 8, i + 32)).split('\\0')[0] === ad) return true;
      if ((boy = boylar.getInt32(i, true)) < 32) break;
    }
    return false;
  }
'''),
])
s=open(K+'okuyucu/saklama.js',encoding='utf-8').read()
i=s.index('\n\n') if not s.startswith('import') else 0
open(K+'okuyucu/saklama.js','w',encoding='utf-8').write(s if 'harfler.js' in s else s.replace('\n\n',"\nimport { metne } from '../js/harfler.js';\n\n",1))
degis('okuyucu/sozler.js',[
("  'okuma.seç': 'Fotoğraf seç',\n","  'okuma.seç': 'Fotoğraf seç',\n  'okuma.hazır': 'Kâğıdım yok',\n"),
("  'okuma.seç': 'Choose photos',\n","  'okuma.seç': 'Choose photos',\n  'okuma.hazır': 'I have no paper',\n"),
("  'kapak.röntgen': 'Röntgenini çek',\n","  'kapak.röntgen': 'Röntgenini çek',\n  'kapak.önizleme': 'Önizleme: Sazende ile Hezarfen daha kâğıda girmedi.',\n"),
("  'kapak.röntgen': 'X-ray it',\n","  'kapak.röntgen': 'X-ray it',\n  'kapak.önizleme': 'Preview: Sazende and Hezarfen are not on the paper yet.',\n"),
])
degis('araclar/site.mjs',[
("const sıkı = görüntü.length > 200000;\n","""// Şairin kâğıdın arkasındaki yaprağı, matbaanın paketlediği gibi: ad, boy (eksiyse sıkışmamış), veri
const beyin = readFileSync(join(KÖK, 'veri/sair/sair.bin')), şair = Buffer.alloc(28 + beyin.length);
şair.set(bayta('şair')); şair.writeInt32LE(-beyin.length, 24); şair.set(beyin, 28);

const sıkı = görüntü.length > 200000;
"""),
("  wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),\n","  wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),\n  şair: şair.toString('base64'),\n"),
("import { metne } from '../js/harfler.js';","import { bayta, metne } from '../js/harfler.js';"),
])
degis('okuyucu/araclar/bas.mjs',[
("import { KÖK, sıra, sistemiDerle, Başsız } from '../../araclar/ortak.mjs';","import { KÖK, sıra, sistemiDerle, dolapYap, Başsız } from '../../araclar/ortak.mjs';"),
("""// Görüntünün kendi matbaası
""","""// Görüntünün kendi matbaası. Dolabında şair de durur; kâğıdın arkasına onu da basar.
"""),
("  return new Başsız(new Uint8Array(görüntü)).bölümeGit(kaçıncı + 1);","  const şair = readFileSync(join(KÖK, 'veri/sair/sair.bin'));\n  return new Başsız(new Uint8Array(görüntü), { saklanan: dolapYap({ şair }) }).bölümeGit(kaçıncı + 1);"),
])
