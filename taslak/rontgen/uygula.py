# Röntgen sayfasını okuyucuya ekler: python3 uygula.py <ağaç>. Paylaşılan dosyalardaki değişiklikler buradadır.
import sys,re
K=sys.argv[1].rstrip('/')+'/'
def degis(yol, ciftler):
    s=open(K+yol,encoding='utf-8').read()
    for a,b in ciftler:
        assert s.count(a)==1,(yol,s.count(a),a[:80]); s=s.replace(a,b)
    open(K+yol,'w',encoding='utf-8').write(s)
TR="""
  'röntgen.sayfa': 'Röntgen: bu nokta ne taşıyor?',
  'röntgen.anlat': 'Kâğıda basılı bilgisayarın bir noktasına dokun; o noktanın kaynak kodunun hangi harflerini taşıdığını gör.',
  'röntgen.başlık': 'Röntgen',
  'röntgen.alt': 'Büyüteci kâğıdın üstünde gezdir. Altındaki noktalar, bu bilgisayarın kaynak kodundan birkaç harftir.',
  'röntgen.kâğıt': 'Mürekkep kâğıdı ve büyüteç. Ok tuşlarıyla noktadan noktaya gezilir.',
  'röntgen.yerler': 'Kâğıtta ne nerede',
  'röntgen.rastgele': 'Rastgele bir nokta',
  'röntgen.kapak': 'Bilgisayarı aç',
  'röntgen.satır': '{n}. satır',
  'röntgen.adı': 'dosyanın adı',
  'röntgen.göze': 'nokta varsa 1, yoksa 0',
  'röntgen.örtü': 'örtü',
  'röntgen.değer': 'örtüsüz: {v}',
  'röntgen.ad.tohum': 'tohum',
  'röntgen.ad.kod': 'derleyicinin makine kodu',
  'röntgen.ad.derleyici verisi': 'derleyicinin verisi',
  'röntgen.sürüyor': 'Film çekiliyor…',
  'röntgen.olmadı': 'Film çekilemedi; sayfayı yenilemeyi dene.',
  'röntgen.kaynak': 'Harflerin altındaki çubuklar, her harfin kâğıtta kaç nokta tuttuğudur. Tahmin edilebilen harf neredeyse bedavadır.',
  'röntgen.göz': 'Göz. Fotoğrafı okuyan önce bunları arar; dördü, yaprağın köşelerini söyler.',
  'röntgen.pul': 'Pul. Kâğıt eğilse bükülse de noktaların yeri bunların yardımıyla bulunur.',
  'röntgen.künye': 'Künye. Yaprağın kaçıncı olduğunu, verinin boyunu ve sağlamasını söyler. 64 baytı bütün yaprağa serpilmiştir; dörtte üçü onarım içindir.',
  'röntgen.dolgu': 'Dolgu. Öbeklere bölününce artan birkaç göze; bir şey taşımaz.',
  'röntgen.boş': 'Boş yer. Bilgisayar büyürse buraya da yazılır.',
  'röntgen.eşlik': 'Eşlik yaprağı. Öteki üç yaprağın aynı yerdeki baytlarından hesaplanır; biri yırtılırsa onun yerine geçer.',
  'röntgen.onarım': 'Onarım baytı. Öbeğin {k} veri baytından hesaplanır; lekelenen, silinen noktalar onunla bulunur.',
  'röntgen.ara': 'Yaprakların arası. Burada veri yok; kâğıdı katlayacaksan buradan katla.',
  'röntgen.tohum': 'Tohum. Kâğıtta sıkıştırılmadan duran tek yer: makinenin ilk yürüttüğü program. Gerisini o açar.',
  'röntgen.kod': 'Derleyicinin kaynağı da kâğıttadır, ama onu derlemek için önce bir derleyici gerekir. Bu, onun hazır derlenmiş hâli.',
  'röntgen.derleyici verisi': 'Derleyicinin dilden bildiği sözcükler ve hata sözleri. Çubuklar yok, çünkü bu bir metin değil.',
  'röntgen.sözcük': 'Baştaki on sözcükten biri. {ne}: {sayı}.',
  'röntgen.sözcükler': ['Tohuma atlayan ilk komut', 'Kesme adresi, henüz yok', 'Kaynağın yeri, henüz belli değil', 'Bütün boy, bayt', 'Açılan yazının başlayacağı adres', 'Açılan yazının biteceği adres', 'Derleyicinin kodunun biteceği adres', 'Dilimin ilk değeri', 'Sayının ilk değeri', 'Sıkışmış sayının başladığı adres'],
  'röntgen.yol.bayt': '_Bayt._ Yan yana sekiz göze bir bayttır. Üstüne herkesin bildiği rastgele bir örtü serilidir; büyük boşluklar, kara lekeler oluşmasın diye.',
  'röntgen.yol.öbek': '_Öbek._ {B} öbekten {öbek}. Baytları yaprağın her yerine serpilmiştir: kâğıttaki halkalar. {hata} tanesi yanlış okunsa bile öbek kendini onarır.',
  'röntgen.yol.eşlik': '_Yaprak._ Dört yaprağın bu yerindeki baytlar birbirini tamamlar: biri yırtılsa öteki üçünden bulunur. Yerleri kâğıtta karelerin içinde.',
  'röntgen.yol.sayı': '_Sayı._ Üç yaprak bir araya gelince tek bir sayı olur: {n} basamaklı, ikilik bir kesir. Bu baytın basamakları {i}. basamaktan başlar.',
  'röntgen.yol.harf': '_Harf._ Açıcı sıradaki harfi tahmin eder, sayı tahminin tutup tutmadığını söyler. Bu sekiz basamaktan {n} harf çıktı; bir harf ortalama {ortalama} nokta tutar.',
"""
EN="""
  'röntgen.sayfa': 'X-ray: what does this dot carry?',
  'röntgen.anlat': 'Touch a dot on the sheet of the computer printed on paper and see which letters of its source code that dot carries.',
  'röntgen.başlık': 'X-ray',
  'röntgen.alt': 'Move the lens over the paper. The dots under it are a few letters of this computer’s source code.',
  'röntgen.kâğıt': 'The Mürekkep sheet and a lens. The arrow keys move it from dot to dot.',
  'röntgen.yerler': 'What is where on the paper',
  'röntgen.rastgele': 'A random dot',
  'röntgen.kapak': 'Boot the computer',
  'röntgen.satır': 'line {n}',
  'röntgen.adı': 'name of the file',
  'röntgen.göze': 'a dot is 1, no dot is 0',
  'röntgen.örtü': 'mask',
  'röntgen.değer': 'unmasked: {v}',
  'röntgen.ad.tohum': 'the seed',
  'röntgen.ad.kod': 'machine code of the compiler',
  'röntgen.ad.derleyici verisi': 'data of the compiler',
  'röntgen.sürüyor': 'Taking the X-ray…',
  'röntgen.olmadı': 'The X-ray did not come out; try reloading the page.',
  'röntgen.kaynak': 'The bars under the letters show how many dots each letter takes on paper. A letter that can be guessed is almost free.',
  'röntgen.göz': 'An eye. Whoever reads the photograph looks for these first; the four of them give the corners of the leaf.',
  'röntgen.pul': 'A stamp. The dots are found with its help even when the paper is bent.',
  'röntgen.künye': 'The label. It says which leaf this is, how long the data is and what its checksum is. Its 64 bytes are scattered all over the leaf; three quarters of them are there for repair.',
  'röntgen.dolgu': 'Filler. A few cells left over after the leaf is divided into blocks; they carry nothing.',
  'röntgen.boş': 'Empty space. If the computer grows, it will be written here too.',
  'röntgen.eşlik': 'The parity leaf. It is computed from the bytes at the same place on the other three leaves and stands in for any one that is torn off.',
  'röntgen.onarım': 'A repair byte. It is computed from the {k} data bytes of its block; dots that are stained or rubbed out are found with it.',
  'röntgen.ara': 'Between the leaves. There is no data here; if you must fold the paper, fold it here.',
  'röntgen.tohum': 'The seed. The only part of the paper that is not compressed: the first program the machine runs. It unpacks all the rest.',
  'röntgen.kod': 'The source of the compiler is on the paper too, but compiling it takes a compiler. This is the one that comes ready.',
  'röntgen.derleyici verisi': 'The words of the language that the compiler knows, and its error messages.',
  'röntgen.sözcük': 'One of the ten words at the start. {ne}: {sayı}.',
  'röntgen.sözcükler': ['The first instruction, a jump into the seed', 'Interrupt address, none yet', 'Place of the source, not known yet', 'Total length in bytes', 'Address where the unpacked text will start', 'Address where the unpacked text will end', 'Address where the code of the compiler will end', 'First value of the interval', 'First value of the number', 'Address where the compressed number starts'],
  'röntgen.yol.bayt': '_Byte._ Eight cells in a row make a byte. A random mask that everyone knows is laid over it, so that no large blanks or blots appear.',
  'röntgen.yol.öbek': '_Block._ Number {öbek} of {B}. Its bytes are scattered all over the leaf: the rings on the paper. The block repairs itself even if {hata} of them are misread.',
  'röntgen.yol.eşlik': '_Leaf._ The bytes at this place on the four leaves complete one another: if one is torn off, the other three give it back. The squares on the paper show where they are.',
  'röntgen.yol.sayı': '_Number._ Put together, the three leaves are a single number: a binary fraction of {n} digits. The digits of this byte start at number {i}.',
  'röntgen.yol.harf': '_Letter._ The unpacker guesses the next letter; the number says whether it was right. These eight digits gave {n} letters; a letter takes {ortalama} dots on average.',
"""
s=open(K+'okuyucu/sozler.js',encoding='utf-8').read()
s=re.sub(r"\n  // Röntgen sayfası \(rontgen\.js\)\n(?:  '[^\n]*\n)+",'\n',s)
i=s.index('\n};\n\nexport const EN'); s=s[:i]+"\n\n  // Röntgen sayfası (rontgen.js)"+TR.rstrip()+s[i:]
i=s.rindex('\n};'); s=s[:i]+"\n\n  // Röntgen sayfası (rontgen.js)"+EN.rstrip()+s[i:]
open(K+'okuyucu/sozler.js','w',encoding='utf-8').write(s)
degis('araclar/site.mjs', [
("""const stil = `${hurufat}\\n${oku('stil.css')}`, betik = bağla('okuyucu/ana.js', KÖK);
let sayfa = oku('index.html')
  .replaceAll('{pdf}', 'murekkep.pdf').replaceAll('{depo}', kaçış(depo))
  .replace(/(<[^<>]*\\bdata-söz="([^"]+)"[^<>]*>)/g, (_, im, a) => im + söz(a))
  .replace(/data-etiket="([^"]+)"/g, (im, a) => `${im} aria-label="${söz(a)}"`);
const parça = {
  '/*{hurufat}*/\\n/*{stil}*/': stil,
  '/*{hoparlor-isci}*/': bağla('okuyucu/hoparlor-isci.js', KÖK),
  '/*{oku-isci}*/': bağla('okuyucu/oku-isci.js', KÖK),
  '/*{gömülü}*/': gömülü,
  '/*{betik}*/': betik,
  '<!--{baş}-->': `<meta http-equiv="Content-Security-Policy" content="{izinler}">
<title>${söz('sayfa.ad')}</title>
<meta name="description" content="${söz('sayfa.anlat')}">
<meta name="theme-color" content="#f7f2e7">
<link rel="canonical" href="${kaçış(adres)}">
""","""
// Şablonu doldurur: sözleri Türkçe yazar; biçemleri, betikleri ve veriyi içine koyar.
// dosya: hem şablonun hem çıkan sayfanın adı; adı ve özeti: sözlükteki yerleri
function sayfaYap(dosya, { adı, özeti, biçemler, betik, işçiler, gömülü }) {
const burası = adres + (dosya === 'index.html' ? '' : dosya);
let sayfa = oku(dosya)
  .replaceAll('{pdf}', 'murekkep.pdf').replaceAll('{depo}', kaçış(depo))
  .replace(/(<[^<>]*\\bdata-söz="([^"]+)"[^<>]*>)/g, (_, im, a) => im + söz(a))
  .replace(/data-etiket="([^"]+)"/g, (im, a) => `${im} aria-label="${söz(a)}"`);
const parça = {
  '/*{hurufat}*/\\n/*{stil}*/': [hurufat, ...biçemler.map(oku)].join('\\n'),
  ...Object.fromEntries(işçiler.map((a) => [`/*{${a}}*/`, bağla(`okuyucu/${a}.js`, KÖK)])),
  '/*{gömülü}*/': JSON.stringify(gömülü).replaceAll('<', '\\\\u003c'),
  '/*{betik}*/': bağla(`okuyucu/${betik}.js`, KÖK),
  '<!--{baş}-->': `<meta http-equiv="Content-Security-Policy" content="{izinler}">
<title>${söz(adı)}</title>
<meta name="description" content="${söz(özeti)}">
<meta name="theme-color" content="#f7f2e7">
<link rel="canonical" href="${kaçış(burası)}">
"""),
("""<meta property="og:url" content="${kaçış(adres)}">
<meta property="og:title" content="${söz('sayfa.ad')}">
<meta property="og:description" content="${söz('sayfa.anlat')}">
""","""<meta property="og:url" content="${kaçış(burası)}">
<meta property="og:title" content="${söz(adı)}">
<meta property="og:description" content="${söz(özeti)}">
"""),
("throw new Error(`index.html içinde ${yer} yok`);","throw new Error(`${dosya} içinde ${yer} yok`);"),
("""].join('; '));
yaz('index.html', sayfa);
""","""].join('; '));
yaz(dosya, sayfa);
}

sayfaYap('index.html', {
  adı: 'sayfa.ad', özeti: 'sayfa.anlat', biçemler: ['stil.css'], betik: 'ana', işçiler: ['hoparlor-isci', 'oku-isci'],
  gömülü: { görüntü: kodla(görüntü), sıkı, wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'), hat, biçim, üstlük, bölümler: bölümler().map(({ ad, ne }) => [ad, ne.replaceAll("'", '’')]) },
});
// Geliştirirken gömülen ham görüntü kâğıda sığmaz, röntgeni de çekilemez.
if (!sıkı) sayfaYap('rontgen.html', {
  adı: 'röntgen.sayfa', özeti: 'röntgen.anlat', biçemler: ['stil.css', 'rontgen.css'], betik: 'rontgen', işçiler: ['rontgen-isci'],
  gömülü: { görüntü: kodla(görüntü), hat, biçim, üstlük, ilk: { x: 625, y: 80 } },
});
"""),
("""const gömülü = JSON.stringify({
  görüntü: (sıkı ? deflateRawSync(görüntü, { level: 9 }) : görüntü).toString('base64'), sıkı,
  wasm: readFileSync(join(KÖK, 'okuyucu/makine.wasm')).toString('base64'),
  hat: readFileSync(join(KÖK, 'veri/hat/hat.txt'), 'utf8').replace(/^#.*\\n/gm, ''), biçim, üstlük,
  bölümler: bölümler().map(({ ad, ne }) => [ad, ne.replaceAll("'", '’')]),
}).replaceAll('<', '\\\\u003c');
""","""const kodla = (b) => (sıkı ? deflateRawSync(b, { level: 9 }) : b).toString('base64');
const hat = readFileSync(join(KÖK, 'veri/hat/hat.txt'), 'utf8').replace(/^#.*\\n/gm, '');
"""),
])
degis('okuyucu/index.html', [
('      <a class="bağ" href="{depo}" rel="noopener" data-söz="kapak.kaynak"></a>\n','      <a class="bağ" href="rontgen.html" data-söz="kapak.röntgen"></a>\n      <a class="bağ" href="{depo}" rel="noopener" data-söz="kapak.kaynak"></a>\n'),
])
degis('okuyucu/sozler.js', [
("  'kapak.kaynak': 'Kaynak kodu',\n","  'kapak.röntgen': 'Röntgenini çek',\n  'kapak.kaynak': 'Kaynak kodu',\n"),
("  'kapak.kaynak': 'Source code',\n","  'kapak.röntgen': 'X-ray it',\n  'kapak.kaynak': 'Source code',\n"),
])
degis('okuyucu/diller.js', [
("// köşedeki düğme ikisi arasında geçer. Makinenin","// köşedeki düğme ikisi arasında geçer; adresin sonundaki ?dil=en de seçer. Makinenin"),
("let şimdiki = tercih.al('dil');","let şimdiki = new URLSearchParams(location.search).get('dil') ?? tercih.al('dil');"),
])
s=open(K+'araclar/site.mjs',encoding='utf-8').read()
# işin gövdesini girintile
a=s.index("const burası = adres +"); b=s.index("yaz(dosya, sayfa);\n}")+len("yaz(dosya, sayfa);\n")
g=s[a:b]; out=[]; dizgi=False
for l in g.split('\n'):
    out.append(l if (dizgi or not l) else '  '+l)
    if l.count('`')%2: dizgi=not dizgi
s=s[:a]+'\n'.join(out)+s[b:]
open(K+'araclar/site.mjs','w',encoding='utf-8').write(s)
