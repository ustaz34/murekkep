// Sayfanın başlangıcı: kapak, okuma ve makine arasındaki yollar.
import { sayfayıÇevir, sözcük } from './diller.js';
import { hareketAz, ölçüleriKur } from './olcu.js';
import { dikdörtgen } from './izdusum.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, haritaBoyu, yaprakYeri, yaprakKöşeleri } from './kagit.js';
import { İşçi } from './isci.js';
import { Kapak } from './kapak.js';
import { Okuma } from './okuma.js';
import { MakineSayfası } from './makine-sayfasi.js';
import { Matbaa } from './matbaa.js';
import { geçiş, gözeNoktaları } from './gecis.js';
import { Dolap, yaz, oku, tercih, özet } from './saklama.js';
import { Ses } from './ses.js';

const bul = (s) => document.querySelector(s);
const baytlar = (b64) => Uint8Array.from(atob(b64), (h) => h.charCodeAt(0));
const açılmış = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

// ---------------------------------------------------------------- sayfaya gömülü olanlar

const gömülü = JSON.parse(bul('#gömülü').textContent);
let görüntü = null;
// Kâğıttaki bilgisayar. Yalnız geliştirirken: büyük, ham görüntüler sıkıştırılıp gömülür.
const gömülüGörüntü = () => görüntü ??= (async () => { const b = baytlar(gömülü.görüntü); return gömülü.sıkı ? açılmış(b) : b; })();

// Matbaanın kâğıda yazdığı üst yazının damlaları (okuyucu/araclar/bas.mjs)
async function üstlüğüAç(metin) {
  const d = [];
  let v = 0, kay = 0;
  for (const x of await açılmış(baytlar(metin))) {
    v |= (x & 127) << kay;
    kay += 7;
    if (x < 128) { d.push((v & 1 ? -(v + 1) / 2 : v / 2) + (d.length > 2 ? d[d.length - 3] : 0)); v = kay = 0; }
  }
  return Int32Array.from(d);
}

// ---------------------------------------------------------------- sayfanın parçaları

const dolap = new Dolap(), ses = new Ses(bul('#hoparlör-işçisi').textContent);
const okumaMetni = bul('#okuma-işçisi').textContent;
let kapak = null, sonGörüntü = null, açılıyor = false;

const okuma = new Okuma(bul('#okuma'), okumaMetni, gömülü.biçim);
const matbaa = new Matbaa(bul('#baskı'), { kapanınca: () => makine.odaklan() });
const makine = new MakineSayfası(bul('#makine'), {
  wasm: baytlar(gömülü.wasm), ses, dolap,
  damla: (x, y, çap) => matbaa.damla(x, y, çap),
  kesilince: () => matbaa.vazgeç(),
  tara: yaprakTara,
  durunca,
  diğer: () => bul('#diğer').showModal(),
});

// Her ekranın tarayıcı geçmişinde bir yeri vardır: telefonun geri tuşu kapağa döner.
const git = (yer) => { if (history.state?.yer !== yer) history.pushState({ yer }, ''); };
addEventListener('popstate', () => {
  if (okuma.açık) { okuma.vazgeç(); return; }
  if (!history.state?.yer) kapağaDön();
});

// ---------------------------------------------------------------- açılış

let kâğıtsız = false;                       // "Kâğıtsız dene" ile mi açıldı?
let açılış = null;                          // sürmekte olan açılıştan vazgeçirecek AbortController

// Meddah'ın aklı dolaba bir kez konur. Sayfanın verdiği akıl yenilendiyse eskisi kalkar, Meddah bir
// dahaki açılışında yenisini ister; öğrendikleri ayrı bir defterde durur, onlara dokunulmaz.
const ESKİ_AKILLAR = ['bc305ef'];
function aklıTazele() {
  if (!kâğıtsız) return;                     // kâğıdı olanın aklı kâğıdındadır
  dolap.eskiyseKaldır('akıl', [...ESKİ_AKILLAR, tercih.al('akıl')].filter((ö) => ö && ö !== gömülü.akılÖzeti));
  tercih.koy('akıl', gömülü.akılÖzeti);
}

// Bilgisayarı açar; kâğıdın noktalarından ilk sayfası olur. sahne(): geçişte uçacak levhalar ve
// kalkacak noktalar (gecis.js)
async function bilgisayarıAç(veri, sahne) {
  açılış?.abort();
  const { signal: iptal } = açılış = new AbortController();
  sonGörüntü = veri;
  git('makine');
  const kap = bul('#makine'), { bilgisayar } = makine;
  if (kap.hidden) kap.classList.add('geliyor');
  kap.classList.add('uyuyor');
  makine.göster();
  const sayfa = Promise.all([bilgisayar.kur(veri), dolap.aç().then(aklıTazele)]).then(() => bilgisayar.uyandır({ akıt: !hareketAz(), iptal }));
  const başlarken = () => {
    // Okuma sayfası kapağın önündedir: o kalkarken arkasından kapak görünmesin.
    if (okuma.açık) { kapak.gizle(); okuma.kapat(); } else { kapak.kap.inert = true; kapak.kap.classList.add('soluyor'); }
    requestAnimationFrame(() => kap.classList.remove('geliyor'));
  };
  try {
    await geçiş({ ...await sahne(), yer: makine.y, bilgisayar, sayfa, başlarken, iptal });
  } catch (e) {
    // Geçiş bir süstür: aksarsa bilgisayar yine açılır.
    console.error(e);
    başlarken();
    await sayfa;
  }
  if (iptal.aborted) return;
  kapak.gizle();
  kap.classList.remove('uyuyor');
  bilgisayar.başlat();
}

// Kapaktaki kâğıttan açılış. al(): bilgisayarın baytları
async function kapaktanAç(al) {
  if (açılıyor || makine.açık || okuma.açık) return;
  açılıyor = true;
  ses.başlat();                             // tarayıcı sesi ancak dokunuşun içinde açar
  try {
    const { biçim, üstlük } = gömülü, veri = await al();
    if (!veri) return;
    const köşe = (x, y, en, boy) => dikdörtgen(en, boy).map(([a, b]) => ({ x: x + a, y: y + b }));
    await bilgisayarıAç(veri, async () => {
      const tuval = await kapak.levha(), k = kapak.a4.getBoundingClientRect();
      return {
        levhalar: [{ tuval, nereden: köşe(k.left, k.top, k.width, k.height), nereye: köşe(0, 0, 1, 1) }],
        noktalar: () => {
          const { en, boy } = haritaBoyu(biçim), { çap } = kapak.kâğıt, n = gözeNoktaları(biçim, 0, 0, en, boy, (x, y) => çap[y * en + x] / biçim.göze);
          for (let i = 0; i < üstlük.length; i += 3) n.push(üstlük[i] / KÂĞIT_ENİ, üstlük[i + 1] / KÂĞIT_BOYU, üstlük[i + 2] / KÂĞIT_ENİ);
          return n;
        },
      };
    });
  } finally { açılıyor = false; }
}

// Okunan kâğıt eski bir baskıysa hangisinin açılacağını sorar; okur bir şey demezse kâğıttaki açılır.
// Zeyilini okumuş olana sorulmaz.
async function hangisi(veri) {
  const baskı = gömülü.baskılar.find(({ öz }) => öz === özet(veri)), yeni = await gömülüGörüntü();
  if (!baskı || özet(yeni) === baskı.öz) return veri;
  await dolap.aç();
  if (dolap.içinde('zeyil')) return veri;
  const p = bul('#eski');
  p.querySelector('h2').textContent = sözcük('eski.başlık', { ad: baskı.ad });
  p.querySelector('a').hidden = !baskı.zeyil;
  p.returnValue = '';
  p.showModal();
  p.querySelector('[data-iş="kâğıttaki"]').focus();
  await new Promise((bitti) => { p.addEventListener('close', bitti, { once: true }); });
  if (p.returnValue !== 'yenisi') return veri;
  kâğıtsız = true;
  return yeni;
}

// Fotoğraftan açılış
async function kâğıdıOku(dosyalar) {
  if (okuma.açık) return;
  ses.başlat();
  git('okuma');
  const önceki = document.activeElement;
  kapak.kap.inert = true;                   // arkada kalan kapağa klavyeyle ulaşılmasın
  const sonuç = await okuma.oku({ dosyalar });
  kapak.kap.inert = false;
  if (!sonuç) { okuma.kapat(); if (history.state?.yer === 'okuma') history.back(); önceki?.focus({ preventScroll: true }); return; }
  kâğıtsız = false;
  yaz('bilgisayar', sonuç.veri);
  kapak.sonuncu.hidden = false;
  history.replaceState({ yer: 'makine' }, '');
  const { levhalar } = sonuç, { m, n } = levhalar[0], { ara, göze } = gömülü.biçim, S = 28 * m + 5, T = 28 * n + 5;
  // Yaprakların kâğıttaki yeri; başka boydaki yapraklar kâğıdın ortasına dizilir.
  const biçim = m === gömülü.biçim.m && n === gömülü.biçim.n ? gömülü.biçim
    : { m, n, ara, göze, sol: (KÂĞIT_ENİ - (2 * S + ara) * göze) / 2, üst: (KÂĞIT_BOYU - (2 * T + ara) * göze) / 2 };
  const açılacak = await hangisi(sonuç.veri);
  await bilgisayarıAç(açılacak, () => ({
    levhalar: levhalar.map((l) => ({ tuval: l.tuval, nereden: l.nereden, nereye: yaprakKöşeleri(biçim, l.no) })),
    noktalar: () => {
      const hepsi = [];
      for (const { no, S, T, gözeler, küçük } of levhalar) {
        const [x0, y0] = yaprakYeri(biçim, no), koyu = (x, y) => (küçük?.koyu[Math.min(küçük.boy - 1, y / 3 | 0) * küçük.en + Math.min(küçük.en - 1, x / 3 | 0)] ?? 128) / 255;
        for (const v of gözeNoktaları(biçim, x0, y0, S, T, (x, y) => gözeler[y * S + x] === 2 && 0.65 + 0.6 * koyu(x, y))) hepsi.push(v);
      }
      return hepsi;
    },
  }));
}

// TARA aygıtı: makine ek bir yaprak istedi. Okunan veri döner; vazgeçilirse null.
// n: makinenin en çok alacağı bayt. Meddah yalnız kendi aklını bekler, ona 32 KB yer ayırır.
async function yaprakTara(n) {
  if (kâğıtsız && n === 0x8000) return baytlar(gömülü.akıl);     // arkasını çevirecek kâğıt yok
  git('okuma');
  makine.kap.inert = true;
  // Kâğıdı olmayan, arkasındaki aklı sayfadan alabilir.
  const sonuç = await okuma.oku({ tür: 1, hazır: dolap.içinde('akıl') ? null : baytlar(gömülü.akıl) });
  okuma.kapat();
  makine.kap.inert = false;
  if (history.state?.yer === 'okuma') history.back();
  makine.odaklan();
  return sonuç?.veri ?? null;
}

function kapağaDön() {
  if (kapak.açık && !makine.açık) return;
  for (const p of document.querySelectorAll('dialog[open]')) p.close();
  makine.klavyeyi(false);
  açılış?.abort();
  makine.gizle();
  bul('[data-iş="sürdür"]').hidden = !makine.bilgisayar.uyanık;
  kapak.göster(false);
}

function sürdür() {
  git('makine');
  kapak.gizle();
  makine.göster();
  makine.bilgisayar.başlat();
}

// Bilgisayarı kapatıp açar: bu kez uçacak bir kâğıt yoktur.
async function yenidenAç() {
  await bilgisayarıAç(sonGörüntü, () => ({ levhalar: [], noktalar: () => [] }));
  makine.odaklan();
}

// ---------------------------------------------------------------- pusulalar

function durunca(günlük) {
  bul('#durdu pre').textContent = günlük.trim().split('\n').slice(-8).join('\n');
  bul('#durdu').showModal();
}

function pusulalarıKur() {
  const iş = (yer, ad, yap) => bul(`${yer} [data-iş="${ad}"]`).addEventListener('click', yap);
  const kapat = () => { for (const p of document.querySelectorAll('dialog[open]')) p.close(); };
  for (const p of document.querySelectorAll('dialog')) {
    if (p.id === 'diğer') p.addEventListener('click', (e) => { if (e.target === p) p.close(); });
    p.addEventListener('close', () => makine.odaklan());
  }
  for (const yer of ['#diğer', '#durdu']) {
    iş(yer, 'yeniden', () => { kapat(); yenidenAç(); });
    iş(yer, 'kapak', () => { kapat(); history.back(); });
  }
  iş('#diğer', 'kapat', kapat);
  for (const ad of ['yenisi', 'kâğıttaki']) iş('#eski', ad, () => bul('#eski').close(ad));
  const negatif = bul('[data-iş="negatif"]');
  negatif.setAttribute('aria-pressed', makine.negatifMi);
  negatif.addEventListener('click', () => { makine.negatif(!makine.negatifMi); negatif.setAttribute('aria-pressed', makine.negatifMi); ölçüleriKur(); });
  iş('#diğer', 'indir', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([dolap.getir() ?? new Uint8Array()]));
    a.download = 'murekkep-dolabi.bin';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    kapat();
  });
  bul('#diğer input').addEventListener('change', async (e) => {
    const d = e.target.files[0];
    e.target.value = '';
    if (!d) return;
    // Dolap dosyası "Mürk" imiyle başlar, ardından kendi boyu gelir (kaynak/dolap.kalem). Başka
    // bir dosya, yazılanların üstüne yazılmasın.
    const b = new Uint8Array(await d.arrayBuffer()), g = new DataView(b.buffer);
    if (b.length < 8 || g.getInt32(0, true) !== 0x6B72754D || g.getInt32(4, true) !== b.length) {
      bul('#diğer input').parentElement.querySelector('i').textContent = sözcük('diğer.yükle.değil');
      return;
    }
    dolap.sakla(b); kapat(); yenidenAç();
  });
  // Silmek için iki kez dokunmak gerekir.
  const boşalt = bul('[data-iş="boşalt"]'), açıklama = boşalt.querySelector('i');
  let eminMi = false;
  const vazgeç = () => { eminMi = false; açıklama.textContent = sözcük('diğer.boşalt.ne'); };
  bul('#diğer').addEventListener('close', vazgeç);
  bul('#diğer').addEventListener('close', () => { bul('#diğer input').parentElement.querySelector('i').textContent = sözcük('diğer.yükle.ne'); });
  boşalt.addEventListener('click', async () => {
    if (!eminMi) { eminMi = true; açıklama.textContent = sözcük('diğer.boşaltSor'); setTimeout(vazgeç, 5000); return; }
    await dolap.boşalt();
    kapat();
    yenidenAç();
  });
}

// Sayfanın neresine olursa olsun bırakılan ya da yapıştırılan fotoğraflar okunur.
function dosyalarıDinle() {
  const perde = bul('#bırak'), resimler = (l) => [...l ?? []].filter((d) => !d.type || d.type.startsWith('image/'));
  const al = (l) => {
    // Hiç resim yoksa dosyalar yine okumaya verilir: "açamadım" densin, sessiz kalınmasın.
    const d = resimler(l).length ? resimler(l) : [...l ?? []];
    if (!d.length) return;
    if (okuma.açık) okuma.dosyalar(d); else if (!makine.açık) kâğıdıOku(d);
  };
  let derin = 0;
  const göster = (evet) => { perde.hidden = !evet || (makine.açık && !okuma.açık); if (!evet) derin = 0; };
  addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { derin++; göster(true); } });
  addEventListener('dragleave', () => { if (--derin <= 0) göster(false); });
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => { e.preventDefault(); göster(false); al(e.dataTransfer?.files); });
  addEventListener('paste', (e) => { if (e.clipboardData?.files.length) al(e.clipboardData.files); });
}

// Bir kez açılan sayfa internetsiz de açılır. Dosya olarak açılmışsa zaten elindedir.
function sakla() {
  if (!/^https?:$/.test(location.protocol)) { bul('link[rel=manifest]')?.remove(); return; }
  const sw = navigator.serviceWorker;
  if (!sw) return;
  // Site yenilendiyse, daha bir şey açılmadan sayfa da yenilenir.
  if (sw.controller) sw.addEventListener('controllerchange', () => { if (!açılıyor && !makine.açık && !okuma.açık && !makine.bilgisayar.uyanık) location.reload(); }, { once: true });
  sw.register('cevrimdisi.js').catch(() => {});
}

async function başla() {
  sakla();
  history.replaceState(null, '');
  sayfayıÇevir();
  ölçüleriKur();
  gömülü.üstlük = await üstlüğüAç(gömülü.üstlük);
  kapak = new Kapak(bul('#kapak'), {
    gömülü, veri: gömülüGörüntü, işçi: new İşçi(okumaMetni),
    işler: {
      oku: () => kâğıdıOku(null),
      dene: () => { kâğıtsız = true; kapaktanAç(gömülüGörüntü); },
      sonuncu: () => { kâğıtsız = false; kapaktanAç(() => oku('bilgisayar')); },
      sürdür,
    },
  });
  pusulalarıKur();
  dosyalarıDinle();
  await document.fonts.ready;
  kapak.göster(true);
  oku('bilgisayar').then((v) => { kapak.sonuncu.hidden = !v; });
  // Sınamalar ve meraklılar için
  window.mürekkep = { kapak, okuma, makine, matbaa, ses, dolap };
}
başla();
