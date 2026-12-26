// Meddah: aklı kâğıdın arkasından gelir, kitabını okuyarak uyanır. Dinler, düşünür, nedenini söyler,
// öğrenir, masal kurar, şiir söyler; içinde hazır cümle yoktur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sistemiDerle, Başsız, dolapYap, meddahınAklı, yaprağınaKoy } from '../araclar/ortak.mjs';
import { metne } from '../js/harfler.js';

const sistem = sistemiDerle({ sessiz: true }), akıl = meddahınAklı();

function meddahıAç(seçenek = {}) {
  const b = new Başsız(sistem, { kareMs: 33, ...seçenek });
  const { bayt, sözcük } = b.makine;
  const genel = (ad) => sözcük[sistem.derleyici.simgeler.get(ad).değer];
  const metin = (p) => metne(bayt.subarray(p, bayt.indexOf(0, p)));
  const o = {
    b, genel,
    bekle(koşul, ne) { for (let n = 0; !koşul(); n++) { assert.ok(n < 3000, `takıldı: ${ne}`); b.kareYürüt(4e9); } },
    // Son karşılığın satırları
    söz() {
      const satırlar = [];
      for (let i = genel('Yeni_satır'); i < genel('Satır_n'); i++) satırlar.push(metin(sözcük[genel('Söz_satırları') / 4 + i] + 1));
      return satırlar;
    },
    uyandı: () => genel('Satır_n') > 0 && !genel('Okuduğu') === false && metin(genel('Okuduğu')) === '',
    sor(soru) {
      const önce = genel('Yeni_satır');
      b.senaryo(`yaz ${soru}; tuş giriş`);
      o.bekle(() => genel('Yeni_satır') > önce && genel('Satır_n') > genel('Yeni_satır'), soru);
      return o.söz().join(' ').trim();
    },
  };
  return o;
}
function konuşkan(saklanan = dolapYap({ akıl: akıl })) {
  const o = meddahıAç({ saklanan });
  o.b.bölümeGit(6);
  o.bekle(o.uyandı, 'uyanmıyor');
  return o;
}

test('aklını kâğıdın arkasında bulur, okuyarak uyanır, önce kendisi konuşur', () => {
  const o = meddahıAç(), { b } = o;
  b.taranacak.push(yaprağınaKoy('kedi', new Uint8Array(500)), yaprağınaKoy('akıl', akıl));
  b.bölümeGit(6);
  const düğmesi = () => b.makine.bayt[0xC0000 + 466 * 48 + 22] === 255;
  o.bekle(düğmesi, 'düğme gelmedi');
  b.senaryo('tuş sekme; tuş giriş; bekle 5');            // yanlış yaprak: "Bu kimin?"
  o.bekle(düğmesi, 'yeniden sormadı');
  b.senaryo('tuş sekme; tuş giriş');
  o.bekle(o.uyandı, 'uyanmıyor');
  assert.ok(Buffer.from(b.saklanan).includes(Buffer.from(akıl)), 'aklı dolaba konmadı');
  assert.equal(o.söz().join(' ').trim(), 'Selam. Sen nasılsın?');
});

test('dinler, düşünür, nedenini söyler', () => {
  const o = konuşkan();
  for (const [soru, cevap] of [
    ['at uçar mı', 'Hayır, at uçmaz. Çünkü kanadı yok.'],
    ['ben neden uyumam', / uyumazsın\.$/],
    ['sen neden ağlamazsın', 'Çünkü gözüm yok.'],
    ['üzgünüm', /^Üzülüyorum\. /],
    ['çünkü kedim öldü', /^(Anladım\. )?Üzülüyorum\./],
    ['uzulur musun', 'Evet, üzülürüm. Çünkü üzgünsün.'],                   // harfleri şapkasız da anlar
    ['balık karada yaşar mı', 'Hayır, balık denizde yaşar.'],
    ['insan neden ölür', 'Çünkü insan bir canlıdır, canlı ölür.'],
    ['ne yapıyosun', 'Ben seninle konuşuyorum.'],
    ['gergedan ot yer', 'Gergedan nedir?'],
    ['gergedan bir hayvandır', /^Öyleyse gergedan .*\.$/],
    ['gergedan ne yer', 'Gergedan ot yer.'],
    ['gergedan konuşur mu', 'Hayır, gergedan konuşmaz.'],
    ['papağan bir kuştur', /^Öyleyse papağan .*\.$/],
    ['papağan uçmaz', /^Ama /],
    ['papağan uçar mı', 'Hayır, papağan uçmaz.'],
    ['penguen uçar mı', 'Hayır, penguen uçmaz.'],
    ['Biri çok gülerse karnı ağrır', 'Öğrendim.'],
    ['çocuk çok gülerse ne olur', 'Çocuğun karnı ağrır.'],
    ['kedimin adı Pamuk', 'Anladım.'],
    ['Pamuk süt içer mi', 'Evet, Pamuk süt içer.'],
    ['hoşça kal', 'Hoşça kal.'],
  ]) {
    const söz = o.sor(soru);
    if (cevap instanceof RegExp) assert.match(söz, cevap, soru); else assert.equal(söz, cevap, soru);
  }
});

// Öğüt hazır söz değildir: işin sonunu kurallardan çıkarır; derde bakar, dediğini yinelemez.
test('öğüt verir: derde göre, her seferinde başka', () => {
  const o = konuşkan(), öğütler = new Set();
  for (let i = 0; i < 12; i++) öğütler.add(o.sor('öğüt ver').split(/[,. ]/)[0] + o.sor('başka'));
  assert.ok(öğütler.size >= 11, `yineliyor: ${[...öğütler].join(' / ')}`);
  for (const [dert, derman] of [
    ['uyuyamıyorum ne yapayım', /uy[ku]|yat/i],
    ['yorgunum ne yapmalıyım', /[Yy]orgun/],
    ['annem hasta ne yapayım', /^Annen .*hasta/],
    ['zengin olmak istiyorum', /^Para biriktir.* zengin olursun\./],
    ['özür dilesem mi', 'Evet, özür dilersen barışırsın.'],
    ['kavga etsem mi', 'Hayır, kavga edersen yalnız olursun.'],
    ['sınav hakkında öğüt ver', /sınav/],
  ]) {
    const söz = o.sor(dert);
    if (derman instanceof RegExp) assert.match(söz, derman, dert); else assert.equal(söz, derman, dert);
  }
});

test('konuşma ağzını anlar, bilmediğinde konunun bildiği yanını söyler', () => {
  const o = konuşkan();
  for (const [soru, cevap] of [
    ['naber', 'İyiyim.'],
    ['nerde yaşıyosun', 'Kâğıtta yaşarım.'],
    ['taş uçar mı', 'Hayır, taş uçmaz. Çünkü taş bir canlı değildir.'],
    ['gökyüzü neden mavi', 'Çünkü ışık gökte dağılır.'],
    ['ekmek nasıl yapılır', 'Ekmek undan yapılır.'],
    ['kardeşim 7 yaşında', /./],
    ['kardeşim kaç yaşında', 'Kardeşin 7 yaşında.'],
    ['en sevdiğim yemek mantı', /mantı/],
    ['en sevdiğim yemek ne', 'Mantı seversin.'],
    ['saat kaç', /^Saat \d\d\.\d\d\.$/],
  ]) {
    const söz = o.sor(soru);
    if (cevap instanceof RegExp) assert.match(söz, cevap, soru); else assert.equal(söz, cevap, soru);
  }
});

test('öğrendiğini unutmaz, geçici hâlini saklamaz', () => {
  const o = konuşkan();
  o.sor('gergedan ot yer'); o.sor('gergedan bir hayvandır'); o.sor('yorgunum');
  const kayıt = o.b.saklanan, yeni = konuşkan(kayıt);
  assert.equal(yeni.sor('gergedan ot yer mi'), 'Evet, gergedan ot yer.');
  assert.doesNotMatch(metne(kayıt), /yorgunum\./);
});

test('masal kurar: baştan sona bağlı, her seferinde başka', () => {
  const o = konuşkan(), masallar = new Set();
  for (let i = 0; i < 8; i++) {
    const m = o.sor('masal anlat');
    assert.match(m, /^(Yoksul|Yalnız|Meraklı) bir \S+ varmış\. Bir gün /);
    assert.match(m, /[Ss]onunda .*muradına er\S+ .*neden .*\?$/);
    const cümleler = m.split('. ');
    assert.equal(new Set(cümleler).size, cümleler.length, `cümle yineleniyor: ${m}`);
    masallar.add(m);
    assert.match(o.sor(m.match(/[^.]+\?$/)[0].slice(0, -1).trim()), /^Çünkü /);   // sorduğunu kendi bilir
  }
  assert.equal(masallar.size, 8);
});

test('şiir söyler: ölçülü, kafiyeli', () => {
  const o = konuşkan(), hece = (d) => d.match(/[aeıioöuüâîAEIİOÖUÜ]/g).length;
  for (const istek of ['şiir söyle', 'bana deniz hakkında bir şiir söyle', 'şiir söyle', 'şiir söyle']) {
    o.sor(istek);
    const d = o.söz().map((s) => s.trim()).filter(Boolean);
    assert.equal(d.length, 4, d.join('/'));
    assert.ok([7, 8].includes(hece(d[0])) && d.every((x) => hece(x) === hece(d[0])), `ölçü bozuk: ${d.join('/')}`);
    for (const j of [1, 3]) assert.equal(d[0].slice(-2), d[j].slice(-2), `kafiye yok: ${d.join('/')}`);
  }
});

test('içinde hazır cümle yoktur', () => {
  const [program, kitap] = metne(akıl).split('\n# Kitap\n');
  for (const [, m] of program.matchAll(/"((?:\\.|[^"\\])*)"|#.*/g)) {
    assert.ok(!m || m.split(/\s+/).filter(Boolean).length <= 2, `uzun metin: "${m}"`);
  }
  // Masalın cümleleri kitapta da yoktur: kitapta yalnız "Biri … -sa … -r" kuralları durur.
  const o = konuşkan();
  for (const c of o.sor('masal anlat').split('. ')) assert.ok(!kitap.includes(c), `kitapta hazır duruyor: ${c}`);
});
