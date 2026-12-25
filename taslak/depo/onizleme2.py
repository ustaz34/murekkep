# Önizleme dalına: "Kâğıdım yok" düğmesi, şairli arka yüz, kapaktaki önizleme notu.
import sys
K=sys.argv[1].rstrip('/')+'/'
def degis(yol, ciftler):
    s=open(K+yol,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(yol,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+yol,'w',encoding='utf-8').write(s)
degis('araclar/site.mjs',[
("const sıkı = görüntü.length > 200000;\n","""// Şairin kâğıdın arkasındaki yaprağı, matbaanın paketlediği gibi: ad, boy (eksiyse sıkışmamış), veri
const beyin = readFileSync(join(KÖK, 'veri/sair/sair.bin')), şair = Buffer.alloc(28 + beyin.length);
şair.set(bayta('şair')); şair.writeInt32LE(-beyin.length, 24); şair.set(beyin, 28);

const sıkı = görüntü.length > 200000;
"""),
("wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),","şair: şair.toString('base64'), wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),"),
("import { metne } from '../js/harfler.js';","import { bayta, metne } from '../js/harfler.js';"),
])
degis('okuyucu/araclar/bas.mjs',[
("import { KÖK, sıra, sistemiDerle, Başsız } from '../../araclar/ortak.mjs';","import { KÖK, sıra, sistemiDerle, dolapYap, Başsız } from '../../araclar/ortak.mjs';"),
("""// Görüntünün kendi matbaası
""","""// Görüntünün kendi matbaası. Dolabında şair de durur; kâğıdın arkasına onu da basar.
"""),
("  return new Başsız(new Uint8Array(görüntü)).bölümeGit(kaçıncı + 1);","  const şair = readFileSync(join(KÖK, 'veri/sair/sair.bin'));\n  return new Başsız(new Uint8Array(görüntü), { saklanan: dolapYap({ şair }) }).bölümeGit(kaçıncı + 1);"),
])
