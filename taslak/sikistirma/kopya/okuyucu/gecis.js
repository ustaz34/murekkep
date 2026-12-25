// Geçiş: kâğıdın noktalarının, makinenin ekranındaki ilk sayfaya dönüşmesi.
//
// Üç adımdır. Önce kâğıt (kapaktaki ya da fotoğraftaki yapraklar) uçup makinenin ekranının
// yerine oturur; bu sırada bilgisayar uyanmaya başlamıştır. Sonra okuma cetveli iner: altında
// daha okunmamış kâğıt, üstünde makinenin dolmakta olan belleği vardır, bilgisayar kendini ne
// kadar açtıysa cetvel de oradadır. En son noktalar yerlerinden kalkar, her biri ilk sayfanın bir
// noktası olur; artanlar dağılır. İlk sayfada tek bir damla varsa bütün mürekkep döne döne o
// damlada toplanır. Son karede her nokta ekranın tam o noktasının üstündedir: tuval
// kaldırılınca hiçbir şey oynamaz.
import { hareketAz, renkler } from './olcu.js';
import { sözcük, yüzde } from './diller.js';
import { izdüşüm, dikdörtgen, matris } from './izdusum.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, yaprakYeri } from './kagit.js';
import { EKRAN_ENİ, EKRAN_BOYU, SATIR_BAYTI } from '../js/makine.js';

const UÇUŞ = 620, BEKLEYİŞ = 250, GİRİŞ = 220, İNİŞ = 1000, DÖNÜŞÜM = 1250, TOPLANMA = 1700;   // ms
const EN_ÇOK_NOKTA = 130000;
const DAMLA = 1500;                // ilk sayfada bundan az nokta varsa hepsi orada toplanır
const yumuşak = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
const rasgele = (i) => (Math.imul(i ^ i >>> 7, 0x9e3779b1) >>> 16) / 65536;

// Bir yaprağın kâğıttaki dört köşesi, kâğıdın enine ve boyuna oranla
export function yaprakKöşeleri(biçim, no) {
  const { m, n, göze, sol, üst } = biçim, [x, y] = yaprakYeri(biçim, no), S = 28 * m + 5, T = 28 * n + 5;
  return dikdörtgen(S, T).map(([a, b]) => ({ x: (sol + (x + a - 0.5) * göze) / KÂĞIT_ENİ, y: (üst + (y + b - 0.5) * göze) / KÂĞIT_BOYU }));
}

// Mürekkepli gözelerin kâğıttaki yerleri ve damla çapları: [x, y, çap, …], kâğıdın enine ve
// boyuna oranla. çap(x, y): o gözedeki damlanın göze cinsinden çapı, boşsa 0.
export function gözeNoktaları(biçim, x0, y0, en, boy, çap) {
  const n = [], g = biçim.göze / KÂĞIT_ENİ;
  for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) {
    const ç = çap(x, y);
    if (ç) n.push((biçim.sol + (x0 + x) * biçim.göze) / KÂĞIT_ENİ, (biçim.üst + (y0 + y) * biçim.göze) / KÂĞIT_BOYU, ç * g);
  }
  return n;
}

const yerineKoy = (öğe, { sol, üst, en, boy }) => Object.assign(öğe.style, { left: `${sol}px`, top: `${üst}px`, width: `${en}px`, height: `${boy}px` });

// levhalar: [{ tuval, nereden, nereye }] köşeler; nereden CSS pikseli, nereye kâğıda oranla
// noktalar: gözeNoktaları; yer: makinenin ekranının yeri (yerleşim()); sayfa: ilk sayfanın sözü
// (Bilgisayar.uyandır()); başlarken(): kapak soluyor, makine beliriyor; iptal: AbortSignal
export async function geçiş({ levhalar, noktalar, yer, bilgisayar, sayfa, başlarken, iptal }) {
  const sahne = document.createElement('div'), kâğıt = document.createElement('div'), altlık = document.createElement('div');
  sahne.id = 'geçiş';
  sahne.append(kâğıt);
  // Kâğıt ekrandan bir iki satır kısadır; altlık, dolan belleği cetvel geçene kadar bütünüyle örter.
  if (levhalar.length) kâğıt.append(altlık);
  yerineKoy(altlık, yer);
  document.body.append(sahne);
  altlık.animate([{ opacity: 0 }, { opacity: 1 }], 350);
  const kaldır = () => sahne.remove();
  iptal.addEventListener('abort', kaldır);
  try {
    if (hareketAz()) { başlarken(); await cetveliBeklet(sahne, yer, bilgisayar, sayfa); return; }
    const kâğıdaKoy = ({ x, y }) => ({ x: yer.sol + x * yer.en, y: yer.üst + (yer.boy - yer.en * KÂĞIT_BOYU / KÂĞIT_ENİ) / 2 + y * yer.en * KÂĞIT_BOYU / KÂĞIT_ENİ });
    const uçuşlar = levhalar.map(({ tuval, nereden, nereye }) => {
      const son = nereye.map(kâğıdaKoy), köşe = dikdörtgen(tuval.width, tuval.height);
      // Bakış açısı düzelirken köşeler doğru çizgilerde gitsin: ara duruşlar tek tek hesaplanır.
      const kareler = Array.from({ length: 13 }, (_, i) => {
        const t = yumuşak(i / 12);
        return { transform: matris(izdüşüm(köşe, nereden.map((p, j) => ({ x: p.x + (son[j].x - p.x) * t, y: p.y + (son[j].y - p.y) * t })))) };
      });
      tuval.className = 'levha';
      tuval.removeAttribute('style');
      kâğıt.append(tuval);
      return tuval.animate(kareler, { duration: UÇUŞ, fill: 'both' }).finished;
    });
    başlarken();
    await Promise.all(uçuşlar);
    // Kâğıt yerine oturmuş, hiçbir şey kıpırdamıyorken: uzunca bir hesap
    const baskı = yenidenBas(noktalar(), yer);
    const sınır = await cetveliİndir(sahne, kâğıt, yer, bilgisayar, sayfa), ekran = await sayfa;
    if (!iptal.aborted) await dönüştür(sahne, kâğıt, baskı, yer, bilgisayar, ekran, sınır);
  } finally {
    iptal.removeEventListener('abort', kaldır);
    kaldır();
  }
}

const cetvelKoy = (sahne, yer, yazı) => {
  const pencere = document.createElement('div'), c = document.createElement('p');
  pencere.className = 'pencere';
  c.className = 'cetvel';
  c.setAttribute('role', 'status');
  c.textContent = yazı;
  yerineKoy(pencere, yer);
  pencere.append(c);
  sahne.append(pencere);
  return c;
};

// Okuma cetvelini, bilgisayar uyanana kadar kâğıdın üstünden indirir; vardığı yeri döndürür
// (sayfanın boyuna oranla). Bilgisayarın ne kadar açıldığı bilinmiyorsa cetvel yavaşlayarak iner,
// kâğıdın dibine varmaz. Uyanmak üzere olan bir bilgisayar için cetvel hiç çıkarılmaz.
async function cetveliİndir(sahne, kâğıt, yer, bilgisayar, sayfa) {
  let uyandı = false, y = 0, önce = performance.now() + BEKLEYİŞ;
  const baş = önce;
  sayfa.then(() => { uyandı = true; });
  await Promise.race([sayfa, new Promise((r) => { setTimeout(r, BEKLEYİŞ); })]);
  if (uyandı || bilgisayar.açılan > 0.8) return 0;
  const c = cetvelKoy(sahne, yer, sözcük('geçiş.derliyor')), kalın = c.offsetHeight;
  return new Promise((bitti) => {
    const kare = (an) => {
      if (!sahne.isConnected) { bitti(0); return; }
      const t = Math.max(0, an - baş), { açılan } = bilgisayar;
      const oran = açılan === null ? 0.7 - 0.7 * Math.exp(-t / 5000) : uyandı ? 1 : açılan;
      y += (Math.min(oran, t / İNİŞ) - y) * (1 - Math.exp(Math.min(0, önce - an) / 60));
      önce = an;
      // Sayfanın üst kenarından kayarak girer.
      const inen = Math.round((y * (yer.boy - kalın) - kalın * (1 - Math.min(1, t / GİRİŞ)) ** 2) * yer.d) / yer.d;
      c.style.transform = `translateY(${inen}px)`;
      kâğıt.style.clipPath = `inset(${yer.üst + inen + kalın / 2}px 0 0)`;
      if (!uyandı || (açılan !== null && y < 0.997)) { requestAnimationFrame(kare); return; }
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      bitti(açılan === null ? (inen + kalın / 2) / yer.boy : 1);
    };
    requestAnimationFrame(kare);
  });
}

// Az hareket isteyenlere: boş sayfanın ortasında duran cetvel, üstünde yüzde
async function cetveliBeklet(sahne, yer, bilgisayar, sayfa) {
  const c = cetvelKoy(sahne, yer, sözcük('geçiş.derliyor'));
  c.style.transform = `translateY(${Math.round(yer.boy * 0.4)}px)`;
  c.animate([{ opacity: 0 }, { opacity: 1 }], 150);
  const saat = setInterval(() => { if (bilgisayar.açılan) c.textContent = `${sözcük('geçiş.derliyor')} ${yüzde(bilgisayar.açılan)}`; }, 700);
  try { await sayfa; } finally { clearInterval(saat); }
}

// Noktaları ve hedefleri aynı düzende dizer: önce yatay şeritlere ayırır, her şeridi soldan sağa.
// Böylece her nokta yakınındaki bir hedefe gider, yollar az kesişir.
function sırala(yerler, xi, yi) {
  yerler.sort((a, b) => yi(a) - yi(b));
  const şerit = Math.max(1, Math.round(yerler.length / 72));
  for (let i = 0; i < yerler.length; i += şerit) yerler.subarray(i, i + şerit).sort((a, b) => xi(a) - xi(b));
  return yerler;
}

// Kâğıttaki yarım milyon damlanın hepsi uçamaz: kâğıt, uçacak noktaların iriliğinde yeniden
// basılır. Damlaların mürekkebi b × b noktalık karelere dağıtılır, her karenin artığı
// komşularına kalır; böylece resim de koyuluğu da kâğıttaki gibidir. → { b, yerler: [[x, y], …] }
function yenidenBas(damlalar, { en, boy, d }) {
  const W = Math.round(en * d), H = Math.round(boy * d), yükseklik = W * KÂĞIT_BOYU / KÂĞIT_ENİ, üst = (H - yükseklik) / 2;
  let alan = 0;
  for (let i = 2; i < damlalar.length; i += 3) alan += (damlalar[i] * W) ** 2 * Math.PI / 4;
  const b = Math.max(1, Math.ceil(Math.sqrt(alan / EN_ÇOK_NOKTA))), sütun = Math.ceil(W / b), satır = Math.ceil(H / b);
  const dolu = new Float32Array(sütun * (satır + 1)), yerler = [];
  for (let i = 0; i < damlalar.length; i += 3) {
    const x = damlalar[i] * W / b, y = (damlalar[i + 1] * yükseklik + üst) / b, r = damlalar[i + 2] * W / b * Math.sqrt(Math.PI) / 4;
    const x1 = x - r, x2 = x + r, y1 = y - r, y2 = y + r;
    for (let v = Math.max(0, Math.floor(y1)); v < Math.min(satır, y2); v++) {
      const pay = Math.min(y2, v + 1) - Math.max(y1, v);
      for (let u = Math.max(0, Math.floor(x1)); u < Math.min(sütun, x2); u++) dolu[v * sütun + u] += pay * (Math.min(x2, u + 1) - Math.max(x1, u));
    }
  }
  for (let v = 0, i = 0; v < satır; v++) for (let u = 0; u < sütun; u++, i++) {
    const mürekkep = Math.min(1, dolu[i]), basılır = mürekkep > 0.5, artık = (mürekkep - basılır) / 16;
    if (u < sütun - 1) { dolu[i + 1] += 7 * artık; dolu[i + sütun + 1] += artık; }
    if (u) dolu[i + sütun - 1] += 3 * artık;
    dolu[i + sütun] += 5 * artık;
    if (basılır) yerler.push([u * b, v * b]);
  }
  return { b, yerler };
}

// baskı: yenidenBas(); sınır: cetvelin durduğu yer. Üstünden belleğin noktaları kalkar, altından
// kâğıdınkiler.
function dönüştür(sahne, kâğıt, baskı, yer, bilgisayar, ekran, sınır) {
  const { k, d } = yer, W = Math.round(yer.en * d), H = Math.round(yer.boy * d), r = renkler();
  const tuval = document.createElement('canvas'), ç = tuval.getContext('2d');
  tuval.width = W;
  tuval.height = H;
  yerineKoy(tuval, yer);
  const mürekkepliler = (resim, iş) => {
    for (let y = 0; y < EKRAN_BOYU; y++) for (let x = 0; x < EKRAN_ENİ; x++) if (resim[y * SATIR_BAYTI + (x >> 3)] >> (x & 7) & 1) iş(x, y);
  };
  const hedef = [], xi = [], yi = [], bi = [];
  mürekkepliler(ekran, (x, y) => hedef.push(x << 16 | y));
  mürekkepliler(bilgisayar.basılı, (x, y) => { if (y < sınır * EKRAN_BOYU) { xi.push(x * k); yi.push(y * k); bi.push(k); } });
  for (const [x, y] of baskı.yerler) if (y >= sınır * H) { xi.push(x); yi.push(y); bi.push(baskı.b); }
  const seçilen = xi.length;
  if (!seçilen) return bilgisayar.göster();
  // Hedef sayısı kadar nokta rastgele seçilip hedeflerle eşlenir; hedef çoksa noktalar bölünür.
  const topla = hedef.length > 0 && hedef.length < DAMLA, n = topla ? seçilen : hedef.length;
  const sıra = Uint32Array.from({ length: n }, (_, i) => (topla ? i : Math.floor((i + rasgele(i + 77)) * seçilen / n) % seçilen));
  const yolcu = new Uint8Array(seçilen);
  for (const i of sıra) yolcu[i] = 1;
  if (!topla) sırala(sıra, (i) => xi[i], (i) => yi[i]);
  const varış = topla ? sıra.map((i) => hedef[i % hedef.length]) : sırala(Uint32Array.from(hedef), (h) => h >> 16, (h) => h & 65535);
  const kalan = [];
  for (let i = 0; i < seçilen; i++) if (!yolcu[i]) kalan.push(i);

  const resim = ç.createImageData(W, H), p = new Uint32Array(resim.data.buffer), siyah = r.mürekkep.abgr;
  const koy = (x, y, b) => {
    for (let yy = Math.max(0, y), ys = Math.min(H, y + b), xs = Math.min(W, x + b); yy < ys; yy++) for (let xx = Math.max(0, x), q = yy * W + xx; xx < xs; xx++) p[q++] = siyah;
  };
  // Girdap: yakındaki noktalar önce kalkar, hızlanarak ve döne döne damlaya dalar.
  const ırak = topla ? Math.hypot(W, H) : 1;
  const girdap = (t) => {
    for (let j = 0; j < n; j++) {
      const hx = (varış[j] >> 16) * k, hy = (varış[j] & 65535) * k, dx = xi[j] - hx, dy = yi[j] - hy;
      const gecik = 0.38 * Math.sqrt(dx * dx + dy * dy) / ırak + 0.1 * rasgele(j), u = Math.max(0, Math.min(1, (t - gecik) / 0.52)), v = u * u * (0.35 + 0.65 * u);
      const c = Math.cos(1.5 * v) * (1 - v), s = Math.sin(1.5 * v) * (1 - v);
      koy(Math.round(hx + dx * c - dy * s), Math.round(hy + dx * s + dy * c), u >= 1 ? k : bi[j]);
    }
  };
  const kare = (t) => {
    p.fill(r.kâğıt.abgr);
    if (topla) { girdap(t); ç.putImageData(resim, 0, 0); return; }
    for (const i of kalan) if (t < 0.06 + 0.56 * rasgele(i * 3 + 1)) koy(xi[i], yi[i], bi[i]);
    for (let j = 0; j < n; j++) {
      const i = sıra[j], h = varış[j], hx = (h >> 16) * k, hy = (h & 65535) * k;
      const gecik = 0.1 + 0.22 * (yi[i] / H) + 0.14 * rasgele(j), u = Math.max(0, Math.min(1, (t - gecik) / 0.54)), v = yumuşak(u);
      // Yolun ortasında hafif bir savrulma: noktalar düz çizgide değil, üflenmiş gibi gider.
      const s = Math.sin(Math.PI * v) * k * 5, a = rasgele(j + 13) * 6.283;
      const x = Math.round(xi[i] + (hx - xi[i]) * v + s * Math.cos(a)), y = Math.round(yi[i] + (hy - yi[i]) * v + s * Math.sin(a));
      koy(x, y, u >= 1 ? k : Math.round(bi[i] + (k - bi[i]) * v));
    }
    ç.putImageData(resim, 0, 0);
  };
  kare(0);
  sahne.prepend(tuval);
  bilgisayar.göster();             // sayfa artık tuvalin altında bekler
  kâğıt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
  return new Promise((bitti) => {
    let baş = null;
    const çiz = (an) => {
      if (!sahne.isConnected) { bitti(); return; }
      baş ??= an;
      const t = Math.min(1, (an - baş) / (topla ? TOPLANMA : DÖNÜŞÜM));
      kare(t);
      if (t < 1) requestAnimationFrame(çiz); else bitti();
    };
    requestAnimationFrame(çiz);
  });
}
