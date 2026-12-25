#!/usr/bin/env python3
"""derle.py — halk şiiri derlemini kurar: Vikikaynak dökümü -> derlem.txt

Kullanım:
    python3 derle.py DOKUM.xml.bz2 [--sozluk tr_TR.dic tr_TR.aff] [--cikti derlem.txt]

DOKUM, Türkçe Vikikaynak'ın toplu dökümüdür (tek dosya, tek istek):
    https://dumps.wikimedia.org/trwikisource/latest/trwikisource-latest-pages-articles.xml.bz2

Ne yapar:
  1. Yalnızca anonim halk edebiyatı sayfalarını (türkü ve mani), ölümünün üstünden en az 85 yıl
     geçmiş halk şairlerini ve telif süresi dolmuş antolojilerin (Sadettin Nüzhet Ergun, ö. 1946)
     içindeki eski şiirleri seçer. Söyleyeni yakın dönemden olabilecek türler (ağıt, ninni,
     tekerleme, çocuk şarkısı) ve yöresi belli olmayan türküler alınmaz.
  2. Viki işaretlerini, dipnotları, açıklamaları, noktalamayı soyar; küçük harfe çevirir;
     şapkalı harfleri düzleştirir (â -> a). Geriye 29 harf, boşluk, dize ve kıta sonu kalır.
  3. Ağız yazımlarını ölçünlü yazıma yaklaştırır (gız -> kız, durna -> turna). Yalnızca
     sözlükte olmayan sözcüklere dokunur; hece sayısını değiştirmez.
  4. Sözlük dışı sözcükle dolu (ses taklidi, yabancı dil, dizgi yanlışı) kıtaları atar.
  5. Aynı kıtanın çeşitlemelerini teke indirir.

Sözlük (LibreOffice'in tr_TR yazım denetleyicisi) yalnızca 3. ve 4. adımlarda ölçüt olarak
kullanılır; depoya konmaz. Kurulmuş derlem depodadır (derlem.txt.gz), eğitim için bu betiği
yeniden çalıştırmak gerekmez.
"""
import argparse, bz2, collections, html, re, sys, unicodedata
import xml.etree.ElementTree as ET

HARFLER = "abcçdefgğhıijklmnoöprsştuüvyz"
UNLU = set("aeıioöuü")

# ---------------------------------------------------------------- seçim

HALK_KATEGORI = re.compile(r"türkü|mani(?!sa)", re.I)
# "Yöresi belli olmayan" sayfalar alınmaz: aralarında yakın dönem âşıklarının sözleri vardır.
DISLA_KATEGORI = re.compile(r"Türkü hikâye|makale|Yöresi belli olmayan|ağıt|ninni|tekerleme|"
                            r"Çocuk şarkı|Kerkük|Azerbaycan|Kırım|Gagavuz|Iğdır|Tatarca|Azerice|"
                            r"Özbek|Kazak", re.I)
# Söz yazarı, bestecisi ya da ağıdı yakanı belli olduğu notunda yazan sayfalar alınmaz.
DISLA_NOT = re.compile(r"söz(?:ü|leri)?\s*(?:ve|,|:|-|yazarı)|güfte|beste|müzi[kğ]\w*\s*:|aittir|"
                       r"telif\b|yakılmış|yazılmış|ağıdı\b|mahlas", re.I)
# Vikikaynak'ta "anonim" görünse de sözleri yakın dönem âşıklarının olan türküler (ad ya da mahlas).
DISLA_AD = re.compile(
    r"Gönül Dağı Yağmur|Acem Kızı|Zülüf Dökülmüş|Ayva Turunç|Mecnunum Leyla|İnsan Kısım Kısım|"
    r"Buna Devr-i|Zalimler Dünyası|Tutacak Dalım|Garip Hâlimi|Ağlama Gülüm|Dert Bitmez|Kara Tren|"
    r"Yol Ver Bana Ey Yüce|Bizim Sevdamız|Tel Ağlar|Yalancı Ben mi|Elden Ele Gezdirdi|Toprak Olunca|"
    r"Yanardağ Fışkırması|Ağaçtan Bir Yaprak Düşse|Farklı Doğmadık|Mecbur Etti|Bütün Evren|"
    r"Evrenin Aynası", re.I)
DISLA_MAHLAS = re.compile(
    r"\b(veysel\w*|mahzuni\w*|akarsuyum|feymani\w*|melul[iı]yim|hüdayiyim|selimi\w*|daimi(?:yim|m)|"
    r"sulari\w*|reyhani\w*|çobanoğlu\w*|talibi\w*|ferrahi\w*|efkariyim|gülabi\w*|ihsani\w*)\b")
# Yakın dönemi ele veren sözcükler: bu kıtalar alınmaz (şiir zamansız kalsın).
YENI = re.compile(
    r"\b(televizyon|telefon|taksi(?!m)|otobüs|minibüs|kamyon|traktör|mazot|benzin|alman|alaman|radyo|"
    r"pantol|mersedes|motor|otomobil|şoför|şöför|fabrika|demokrasi|belediye|sinema|elektrik|asfalt|"
    r"doktor|polis|naylon|plastik|teyyare|tayyare|uçak|uçağ|milletvekil|atatürk|cumhuriyet|"
    r"kemal paşa|mustafa kemal|parti|gazete|fotoğraf|apartman|dolar|viski|bisiklet|futbol|festival|"
    r"turist|direksiyon|korna|lira(?:lı|lar)?)\w*")

# Halk şairleri: ad -> (tür, ölüm). Ölüm yılı bilinmeyenlerde yaşadığı yüzyıl.
SAIRLER = {
    "Karacaoğlan": ("asik", "17. yy"), "Dadaloğlu": ("asik", "1868 dolayı"),
    "Köroğlu": ("asik", "16. yy"), "Erzurumlu Emrah": ("asik", "1860 dolayı"),
    "Emrah": ("asik", "1860 dolayı"), "Sümmani": ("asik", "1915"), "Aşık Sümmani": ("asik", "1915"),
    "Âşık Ömer": ("asik", "1707"), "Ruhsati": ("asik", "1911"), "Ruhsatî": ("asik", "1911"),
    "Aşık Dertli": ("asik", "1846"), "Aşık Garip": ("asik", "16. yy"),
    "Âşık Seyrani": ("asik", "1866"), "Seyrani": ("asik", "1866"),
    "Bayburtlu Zihni": ("asik", "1859"), "Öksüz Dede": ("asik", "17. yy"),
    "Gevheri": ("asik", "1737 dolayı"), "Aşık Kerem": ("asik", "16. yy"),
    "Âşık Mesleki": ("asik", "1939"), "Kul Mustafa": ("asik", "17. yy"),
    "Kazak Abdal": ("asik", "16. yy"),
    "Pir Sultan Abdal": ("tekke", "16. yy"), "Kul Himmet": ("tekke", "17. yy"),
    "Şah Hatayi": ("tekke", "1524"), "Yunus Emre": ("tekke", "1320 dolayı"),
    "Bursalı Âşık Yunus": ("tekke", "1439"), "Muhyiddin Abdal": ("tekke", "16. yy"),
    "Kul Nesimi": ("tekke", "17. yy"), "Teslim Abdal": ("tekke", "17. yy"),
    "Kul Hüseyin": ("tekke", "19. yy"), "Harabi": ("tekke", "1917"),
    "Agahi": ("tekke", "1921"), "Sıdkı Baba": ("tekke", "1928"), "Virani": ("tekke", "17. yy"),
    "Eşrefoğlu Rumî": ("tekke", "1469"), "Niyâzî-i Mısrî": ("tekke", "1694"),
    "Kuddûsî Ahmed Efendi": ("tekke", "1849"), "Kaygusuz Abdal": ("tekke", "15. yy"),
    "Kul Hasan": ("tekke", "17. yy"), "Abdal Musa": ("tekke", "14. yy"),
}
# Taranmış, düzeltilmiş kitaplar: dosya adı -> (tür, kısa ad). O. C. Kaygılı'nın "İstanbul'da Semai
# Kahveleri" (1937) alınmadı: içindeki manilerin bir bölümü 1937'de yaşayan kişilerindir.
KITAPLAR = {
    "Halk Edebiyatı Antolojisi.pdf": ("asik", "Halk Edebiyatı Antolojisi (S. N. Ergun, 1938)"),
    "Bektaşi Şairleri ve Nefesleri 19 Asıra Kadar Cilt 1-2.pdf":
        ("tekke", "Bektaşi Şairleri ve Nefesleri 1-2 (S. N. Ergun, 1944)"),
    "Hatayi Divani.pdf": ("tekke", "Hatayî Divanı (S. N. Ergun, 1946)"),
}

# ---------------------------------------------------------------- viki işaretleri

def alan(m, *adlar):
    for ad in adlar:
        r = re.search(r"\|\s*" + ad + r"\s*=\s*((?:\[\[[^\]]*\]\]|\{\{[^\}]*\}\}|[^\|\}])*)", m, re.I)
        if r and r.group(1).strip():
            e = re.sub(r"\[\[(?:[^\]\|]*\|)?([^\]]*)\]\]", r"\1", r.group(1).strip())
            return re.sub(r"\s+", " ", re.sub(r"<ref.*", "", e, flags=re.S)).strip()
    return ""

def yazar(m):
    return alan(m, r"eser\s*sahibi", r"yazar", r"bağsız\s*eser\s*sahibi", r"bağsız\s*yazar")

def kategoriler(m):
    return [k.strip() for k in re.findall(r"\[\[\s*(?:Kategori|Category)\s*:\s*([^\]\|]+)", m, re.I)]

def soy(t):
    """Viki işaretlerini soyar, geriye düz dizeler kalır."""
    t = html.unescape(t).replace("\u00ad", "").replace("\u200b", "").replace("\ufeff", "")
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r"<noinclude>.*?</noinclude>", "", t, flags=re.S)
    t = re.sub(r"<ref[^>]*/>", "", t)
    t = re.sub(r"<ref.*?</ref>", "", t, flags=re.S | re.I)
    t = re.sub(r"<(small|center|big)>\s*[—―\-–\s\d\.🙝🙟]+</\1>", "\n\n", t)
    for _ in range(6):
        y = re.sub(r"\{\{[^\{\}]*\}\}", "\n\n", t)
        if y == t: break
        t = y
    t = re.sub(r"\{\|.*?\|\}", "", t, flags=re.S)
    t = re.sub(r"\[\[(?:Dosya|File|Kategori|Category)[^\]]*\]\]", "", t, flags=re.I)
    t = re.sub(r"\[\[(?:[^\]\|]*\|)?([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[https?://\S*\s*([^\]]*)\]", r"\1", t)
    t = re.sub(r"https?://\S+", "", t)
    t = t.replace("'''", "").replace("''", "")
    t = re.sub(r"<br\s*/?\s*>\n?", "\n", t, flags=re.I)
    t = re.sub(r"</?p[^>]*>", "\n\n", t, flags=re.I)
    return re.sub(r"<[^>]*>", "", t).replace("\r", "")

def siir_metni(m):
    b = re.findall(r"<poem[^>]*>(.*?)(?:</poem>|$)", m, flags=re.S | re.I)
    if b: return "\n\n".join(soy(x) for x in b)
    m = re.sub(r"\{\{\s*eser son.*", "", m, flags=re.S | re.I)
    m = re.sub(r"\[\[\s*:?(?:Kategori|Category)[^\]]*\]\]", "", m, flags=re.I)
    m = re.sub(r"^==.*==\s*$", "\n", m, flags=re.M)
    return soy(m)

# ---------------------------------------------------------------- yazı temizliği

KUCULT = str.maketrans({"I": "ı", "İ": "i"})
DUZLE = str.maketrans(dict(zip("âîûôêéèáàäíìúùóñńāīūḳḥḫẖżẓṭṣġšė", "aiuoeeeaaaiiuuonnaiukhhhzztsğşe")))
SAHNE = re.compile(
    r"^(bağlantı|bağlanti|baglantı|nakarat|kavuştak|bağlama|söz|müzik|aranağme|saz|kız|oğlan|erkek|"
    r"kadın|koro|gelin|kaynana|asker|kızlar|erkekler|birlikte|hep birlikte|beraber|toplu|solo|not|"
    r"(kaynak|derleyen|yöre|notaya alan|makam|usul|seslendiren|söyleyen|icra eden)\b.*|"
    r"(nakarat|bağlantı) \w+|ek|varyant|çeşitleme|i|ii|iii|iv|v|vi|vii|viii|ix|x)$")

def hece(s): return sum(c in UNLU for c in s)

def dize(s):
    """Ham dizeyi (temiz dize, kusur var mı, kesme işaretli özel adlar) üçlüsüne çevirir."""
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", " ", s)
    s = re.sub(r"[\(\[].*$", " ", s)
    s = re.sub(r"^[\s:*#;]+", "", s)
    s = re.sub(r"^\d+\s*[\.\-\)–—]\s*", "", s)
    s = unicodedata.normalize("NFC", s).translate(KUCULT).lower().replace("i̇", "i").translate(DUZLE)
    ozel = {a + b for a, b in re.findall(r"([a-zçğıöşü]{3,})[’'`´‘ʻʼ′]([a-zçğıöşü]+)", s)}
    s = re.sub(r"[’'`´‘ʻʼ′]", "", s)
    kusur = bool(re.search(r"[a-zçğıöşü][-–][a-zçğıöşü]|\d|\.\.\.\.|…\s*…|[wqx]", s))
    kusur |= bool(re.search(r"[^\x00-\x7fçğıöşü\s–—―“”«»„…°·•×ʹ\u00a0]", s))
    return re.sub(rf"[^{HARFLER}]+", " ", s).strip(), kusur, ozel

def kitalar(metin, ozeller):
    """Metni kıtalara böler: [[dize, ...], ...]; kusurlu dize kıtanın sonuna '!' imi ekler."""
    tum, g = [], []
    for ham in metin.split("\n"):
        s, kusur, ozel = dize(ham)
        ozeller |= ozel
        if not s or SAHNE.match(s):
            if g: tum.append(g)
            g = []
            continue
        g.append(s + ("!" if kusur else ""))
    if g: tum.append(g)
    return tum

def ortak_kuyruk(k):
    """Dizelerin hepsinin sonunda yinelenen nakaratı ('... oy sinem mi sinem mi') atar."""
    if len(k) < 3: return k
    s = [d.split() for d in k]
    n = 0
    while all(len(d) > n + 1 for d in s) and len({d[-1 - n] for d in s}) == 1: n += 1
    if n < 2: return k
    y = [" ".join(d[:-n]) for d in s]
    if min(hece(d) for d in k) > 11 and all(5 <= hece(d) <= 11 for d in y): return y
    return k

def ortadan_bol(k):
    """7+7, 8+7 ya da 8+8 duraklı uzun dizeleri ikiye böler."""
    y = []
    for d in k:
        h = hece(d)
        if h not in (14, 15, 16): return k
        a, i = 0, 0
        s = d.split()
        while a < (h + 1) // 2: a += hece(s[i]); i += 1
        if a != (h + 1) // 2: return k
        y += [" ".join(s[:i]), " ".join(s[i:])]
    return y

def duzenli_parca(k):
    """Kıtanın içindeki en uzun ölçülü parçayı döndürür (nakarat artıkları, uzun dizeler dışarıda)."""
    h = [hece(d) for d in k]
    en = (0, 0, [])
    for i in range(len(k)):
        for j in range(i + 2, min(len(k), i + 8) + 1):
            p = h[i:j]
            if min(p) < 5 or max(p) > 12 or max(p) - min(p) > 1: break
            puan = (j - i + (0.5 if (j - i) % 4 == 0 else 0), -i)
            if puan > en[:2]: en = (*puan, k[i:j])
    return en[2]

def bol(k):
    """Boş dizesiz yazılmış dörtlük dizilerini dörder dörder böler."""
    k = ortadan_bol(ortak_kuyruk(k))
    if len(k) >= 8 and len(k) % 4 == 0: return [k[i:i + 4] for i in range(0, len(k), 4)]
    if len(k) > 8: return [k[i:i + 4] for i in range(0, len(k) - 3, 4)]
    return [k]

# ---------------------------------------------------------------- sözlük ve ölçünlü yazım

def sozluk_ac(dic, aff):
    """hunspell sözlüğünün bütün çekimli biçimlerini açar."""
    ek = collections.defaultdict(list)
    for l in open(aff, encoding="utf-8", errors="replace"):
        p = l.split()
        if len(p) >= 5 and p[0] == "SFX":
            ek[p[1]].append(("" if p[2] == "0" else p[2], "" if p[3][0] == "0" else p[3].split("/")[0]))
    kume, izin = set(), re.compile(rf"^[{HARFLER}]+$")
    kucuk = lambda s: s.translate(KUCULT).lower().translate(DUZLE).replace("'", "")
    with open(dic, encoding="utf-8", errors="replace") as f:
        next(f)
        for l in f:
            l = l.strip()
            if not l: continue
            k, _, b = l.partition("/")
            k = k.split()[0]
            if izin.match(kucuk(k)): kume.add(kucuk(k))
            for x in (b.split()[0].split(",") if b else ()):
                for sil, e in ek.get(x, ()):
                    w = kucuk((k[:-len(sil)] if sil and k.endswith(sil) else k) + e)
                    if izin.match(w): kume.add(w)
    return kume

# Halk ağzında yerleşik, sözlükte olmasa da Türkçe olan sözler
YERLESIK = set("""nerde nerden nerdesin nerdedir burda burdan orda ordan şurda şurdan karşıki karşıkı
nenni zalım zalımın yarem yaremi nideyim neyleyim nidem neyleyelim niderim neylerim nolur noldu
nolaydı ninna eminem fadimem ayşem fatmam zeynebim karaoğlan karacaoğlan köroğlu pir hatayi seyrani
emrah dertli ruhsati yunus emrem kul himmet nesimi alim velim memedim ahmedim mehmedim menekşem
birdanem birtanem kumrum ceylanım elif elifim leylam aslım şirinim ferhadım mecnunum keremim
söyleyim deyim deyu elinen dilinen balınan gülünen yarinen ilen senlen benlen gayri gayrı hepisi
kardaş kardaşım kardaşlar peştemal peştemali peştemalı menberi meyvası yaresi yareler yarelerim
onbeş ondört onbir oniki yirmibeş olaydım öleydim göreydim emmoğlu dayoğlu tello kezban zeynep
hatice ümmü züleyha mustafam osmanım bülbülünen anınçün çün içün gelmeyin görmeğe almağa
sarmağa söylemeğe ağlamağa çıkmağa gitmeğe durmağa olmağa varmağa kılmağa sormağa vermeğe
mahabbet muhabbetin şol vallah vallahi heyrani mürvet şimden ağu ağusu beytullah rüzigar rüzgar
döğmeli döğer seyyid hub niçün selman haydar hayder heman mürteza zeynel hüseynim hasanım bilmezem
nire nireye nirede haniya hergiz meded medet aceb üsküdarın üsküdara ankaranın izmirin istanbulun
beyoğlunda konyalım izmirlim yozgatlıdır sivasın tokatın kayserinin erzurumun yemenin bağdadın
gidiyom geliyom ölüyom yanıyom söylüyom seviyom bilmiyom""".split())
# Elle verilen ölçünlü biçimler (hece sayısı aynı kalır)
OLCUNLU = dict(p.split(">") for p in """gardaş>kardeş gardaşım>kardeşim gardaşlar>kardeşler
gardaşın>kardeşin gardeş>kardeş getti>gitti gettim>gittim gettin>gittin getme>gitme heç>hiç
yirde>yerde yirin>yerin eyi>iyi eyisi>iyisi eyisine>iyisine bazar>pazar bazara>pazara
bazarda>pazarda bazarın>pazarın babuç>pabuç babucu>pabucu batlıcan>patlıcan serhoş>sarhoş
serhoşum>sarhoşum menevşe>menekşe menevşesi>menekşesi menevşem>menekşem menevşeli>menekşeli
menevşeye>menekşeye zulum>zulüm bahça>bahçe bahçalar>bahçeler bahçalarda>bahçelerde
bahçada>bahçede bahçanın>bahçenin bahçaya>bahçeye bahçası>bahçesi barabar>beraber viriyor>veriyor
düşti>düştü galdı>kaldı garanfil>karanfil garanfilli>karanfilli goyun>koyun
gemerim>kemerim eyri>eğri göynüm>gönlüm göynümü>gönlümü köynek>gömlek küçükcük>küçücük
rüzügar>rüzigar sahat>saat memet>mehmet bubam>babam buban>baban candarma>jandarma
yörü>yürü yörüyüp>yürüyüp
yeridi>yürüdü go>koy kapusun>kapısın kapusu>kapısı gapu>kapı kapu>kapı kapuda>kapıda""".split())

def olcunle(w, S):
    """Sözlükte olmayan sözcüğü ölçünlü yazımıyla değiştirir (bulamazsa olduğu gibi bırakır)."""
    if w in OLCUNLU: return OLCUNLU[w]
    if w in S or len(w) < 3: return w
    a = []
    if w[0] == "g": a += ["k" + w[1:], "k" + w[1:].replace("h", "k")]
    if w[0] == "d": a += ["t" + w[1:]]
    if w.startswith("gey"): a += ["giy" + w[3:]]
    if len(w) > 3 or w == "yoh": a += [re.sub(r"(?<=[aıoueiöü])h(?=[^aıoueiöü]|$)", "k", w)]
    a += [re.sub(r"(?<=[uüıi])b$", "p", w), w.replace("nb", "mb"), w.replace("bahça", "bahçe"), re.sub(r"(?<=[kptsşçfh])d", "t", w)]
    for y in a:
        if y != w and y in S and hece(y) == hece(w): return y
    return w

# ---------------------------------------------------------------- akış

def sayfalar(yol):
    for _, e in ET.iterparse(bz2.open(yol), events=("end",)):
        if e.tag.endswith("}page"):
            if e.find("{*}redirect") is None:
                yield (int(e.findtext("{*}ns")), e.findtext("{*}title"),
                       e.findtext("{*}revision/{*}id"), e.findtext("{*}revision/{*}text") or "")
            e.clear()

def sec(yol):
    """(tür, ad, sürüm, şair, [kıta]) dizisi ve kesmeli özel adlar."""
    ozeller, cikan = set(), []
    kitap = collections.defaultdict(list)
    for ns, ad, surum, m in sayfalar(yol):
        if ns == 250:
            dosya, _, no = ad.split(":", 1)[1].rpartition("/")
            if dosya in KITAPLAR and no.isdigit() and "<poem" in m.lower():
                kitap[dosya].append((int(no), surum, m))
            continue
        if ns != 0: continue
        ks, y = kategoriler(m), yazar(m)
        if any(DISLA_KATEGORI.search(k) for k in ks): continue
        if any(HALK_KATEGORI.search(k) for k in ks) and re.match(r"(anonim.*)?$", y, re.I):
            if DISLA_NOT.search(alan(m, "notlar")) or DISLA_AD.search(ad): continue
            cikan.append(("turku", ad, surum, "anonim", kitalar(siir_metni(m), ozeller)))
        elif y in SAIRLER:
            cikan.append((SAIRLER[y][0], ad, surum, y, kitalar(siir_metni(m), ozeller)))
    for dosya, l in kitap.items():
        tur, kisa = KITAPLAR[dosya]
        onceki = None
        for no, surum, m in sorted(l):
            k = kitalar(siir_metni(m), ozeller)
            # sayfa sonunda bölünen dörtlüğü birleştir
            if onceki and k and len(onceki[4][-1]) < 4 and len(onceki[4][-1]) + len(k[0]) == 4:
                onceki[4][-1] += k.pop(0)
            onceki = (tur, f"{kisa}, s. {no}", surum, "kitap", k)
            if k: cikan.append(onceki)
            else: onceki = None
    return cikan, ozeller

def ana():
    a = argparse.ArgumentParser()
    a.add_argument("dokum"); a.add_argument("--sozluk", nargs=2)
    a.add_argument("--cikti", default="derlem.txt")
    a = a.parse_args()
    siirler, ozeller = sec(a.dokum)
    S = sozluk_ac(*a.sozluk) if a.sozluk else set()
    S |= YERLESIK
    ozeller = {w for w in ozeller if any(w[:i] in S for i in range(3, len(w)))}
    sayac = collections.Counter()
    gorulen, cikti = set(), []
    for tur, ad, surum, sair, ks in siirler:
        kalan = []
        if tur == "turku" and any(DISLA_MAHLAS.search(d) for k in ks for d in k):
            sayac["yakın dönem şiiri"] += 1; continue
        for k0 in ks:
            for k in bol(k0):
                sayac["kıta"] += 1
                if any("!" in d for d in k): sayac["kusurlu"] += 1; continue
                k = [" ".join(olcunle(w, S) for w in d.split()) for d in k]
                # art arda yinelenen dizeyi teke indir
                k = [d for i, d in enumerate(k) if i == 0 or d != k[i - 1]]
                if len(k) < 2: sayac["tek dize"] += 1; continue
                k = duzenli_parca(k)
                if not k: sayac["ölçüsüz"] += 1; continue
                s = [w for d in k for w in d.split()]
                if S:
                    yok = [w for w in s if w not in S and w not in ozeller]
                    if len(yok) > 1 or len(yok) * 8 > len(s): sayac["sözlük dışı"] += 1; continue
                if any(len(w) == 1 and w != "o" for w in s): sayac["tek harf"] += 1; continue
                if any(YENI.search(d) for d in k): sayac["yeni sözcük"] += 1; continue
                yeni = [d for d in k if d not in gorulen]
                if len(yeni) * 2 < len(k) + 1: sayac["yinelenen"] += 1; continue
                gorulen.update(k)
                kalan.append(k)
        if kalan: cikti.append((tur, ad, surum, sair, kalan))
    with open(a.cikti, "w", encoding="utf-8") as f:
        for tur, ad, surum, sair, ks in cikti:
            f.write(f"# {tur} | {ad} | {surum} | {sair}\n")
            f.write("\n\n".join("\n".join(k) for k in ks) + "\n\n")
    harf = sum(len(d) + 1 for c in cikti for k in c[4] for d in k)
    print("şiir", len(cikti), "kıta", sum(len(c[4]) for c in cikti),
          "dize", sum(len(k) for c in cikti for k in c[4]), "harf", harf)
    print("elenen:", dict(sayac))
    for t in ("turku", "asik", "tekke"):
        l = [c for c in cikti if c[0] == t]
        h = collections.Counter(tuple(hece(d) for d in k) for c in l for k in c[4])
        print(t, len(l), sum(len(d) + 1 for c in l for k in c[4] for d in k), h.most_common(8))

if __name__ == "__main__": ana()
