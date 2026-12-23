// Geçiş: kâğıdın noktalarının, makinenin ekranındaki ilk sayfaya dönüşmesi.
//
// İki adımdır. Önce kâğıt (kapaktaki ya da fotoğraftaki yapraklar) uçup makinenin ekranının
// yerine oturur; bu sırada bilgisayar perde arkasında açılmaktadır. Sonra noktalar yerlerinden
// kalkar, her biri ilk sayfanın bir noktası olur; artanlar dağılır. İlk sayfada tek bir damla
// varsa (defterin kapağı öyle başlar) kâğıdın bütün mürekkebi döne döne o damlada toplanır. Son
// karede her nokta ekranın tam o noktasının üstündedir: tuval kaldırılınca hiçbir şey oynamaz.
import { hareketAz, renkler } from './olcu.js';
import { sözcük } from './diller.js';
import { izdüşüm, dikdörtgen, matris } from './izdusum.js';
import { KÂĞIT_ENİ, KÂĞIT_BOYU, yaprakYeri } from './kagit.js';

const UÇUŞ = 620, DÖNÜŞÜM = 1250, TOPLANMA = 1700;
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

// levhalar: [{ tuval, nereden, nereye }] köşeler; nereden CSS pikseli, nereye kâğıda oranla
// yer: makinenin ekranının yeri (yerleşim()); noktalar: gözeNoktaları; hazır: ilk ekranın sözü
export async function geçiş({ levhalar, noktalar, yer, hazır, başlarken }) {
  if (hareketAz()) { await hazır; başlarken?.(); return; }
  const sahne = document.createElement('div');
  sahne.id = 'geçiş';
  document.body.append(sahne);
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
    sahne.append(tuval);
    return tuval.animate(kareler, { duration: UÇUŞ, fill: 'both' }).finished;
  });
  başlarken?.();
  try {
    await Promise.all(uçuşlar);
    const cetvel = okumaCetveli(sahne, yer), ekran = await hazır;
    cetvel.kaldır();
    await dönüştür(sahne, levhalar, noktalar(), yer, ekran);
  } finally { sahne.remove(); }
}

// Bilgisayar kendini derlerken kâğıdın üstünde satır satır inen okuma cetveli. Tarayıcının çizim
// iş parçacığında yürür: derlemeyi yavaşlatmaz, derleme de onu takmaz.
function okumaCetveli(sahne, { sol, üst, en, boy }) {
  const c = document.createElement('p'), saat = setTimeout(() => {
    c.className = 'cetvel';
    c.setAttribute('role', 'status');
    c.textContent = sözcük('geçiş.derliyor');
    Object.assign(c.style, { left: `${sol}px`, top: `${üst}px`, width: `${en}px` });
    sahne.append(c);
    const son = boy - c.offsetHeight, satır = Math.round(son / 12);
    c.animate([{ transform: 'none' }, { transform: `translateY(${son}px)` }], { duration: satır * 110, easing: `steps(${satır})`, iterations: Infinity });
  }, 250);
  return { kaldır() { clearTimeout(saat); c.remove(); } };
}

// Noktaları ve hedefleri aynı düzende dizer: önce yatay şeritlere ayırır, her şeridi soldan sağa.
// Böylece her nokta yakınındaki bir hedefe gider, yollar az kesişir.
function sırala(yerler, xi, yi) {
  yerler.sort((a, b) => yi(a) - yi(b));
  const şerit = Math.max(1, Math.round(yerler.length / 72));
  for (let i = 0; i < yerler.length; i += şerit) yerler.subarray(i, i + şerit).sort((a, b) => xi(a) - xi(b));
  return yerler;
}

function dönüştür(sahne, levhalar, noktalar, yer, ekran) {
  const { k, d } = yer, W = Math.round(yer.en * d), H = Math.round(yer.boy * d), r = renkler();
  const tuval = document.createElement('canvas'), ç = tuval.getContext('2d');
  tuval.width = W;
  tuval.height = H;
  Object.assign(tuval.style, { left: `${yer.sol}px`, top: `${yer.üst}px`, width: `${yer.en}px`, height: `${yer.boy}px` });

  const hedef = [];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 360; x++) if (ekran[y * 48 + (x >> 3)] >> (x & 7) & 1) hedef.push(x << 16 | y);
  const N = noktalar.length / 3, seçilen = Math.min(N, EN_ÇOK_NOKTA), adım = N / seçilen;
  const xi = new Float32Array(seçilen), yi = new Float32Array(seçilen), bi = new Uint8Array(seçilen);
  const üst = (H - W * KÂĞIT_BOYU / KÂĞIT_ENİ) / 2;
  for (let i = 0; i < seçilen; i++) {
    const j = Math.min(N - 1, Math.floor((i + rasgele(i)) * adım));
    xi[i] = noktalar[3 * j] * W;
    yi[i] = noktalar[3 * j + 1] * W * KÂĞIT_BOYU / KÂĞIT_ENİ + üst;
    // Seçilenler seçilmeyenlerin mürekkebini de taşır: resim ilk karede aynı koyuluktadır.
    const kenar = noktalar[3 * j + 2] * W * Math.sqrt(adım * Math.PI / 4);
    bi[i] = Math.max(1, Math.floor(kenar + rasgele(i + 5)));
  }
  // Hedef sayısı kadar nokta rastgele seçilip hedeflerle eşlenir; hedef çoksa noktalar bölünür.
  const topla = hedef.length > 0 && hedef.length < DAMLA, n = topla ? seçilen : hedef.length;
  const sıra = Uint32Array.from({ length: n }, (_, i) => (topla ? i : Math.floor((i + rasgele(i + 77)) * seçilen / n) % Math.max(1, seçilen)));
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
    for (const i of kalan) if (t < 0.06 + 0.56 * rasgele(i * 3 + 1)) koy(xi[i] | 0, yi[i] | 0, bi[i]);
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
  for (const { tuval: l } of levhalar) l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
  return new Promise((bitti) => {
    let baş = null;
    const çiz = (an) => {
      baş ??= an;
      const t = Math.min(1, (an - baş) / (topla ? TOPLANMA : DÖNÜŞÜM));
      kare(t);
      if (t < 1) requestAnimationFrame(çiz); else bitti();
    };
    requestAnimationFrame(çiz);
  });
}
