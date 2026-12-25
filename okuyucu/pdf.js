// PDF: matbaadan çıkan damlaları bir yazıcının basabileceği belgeye çevirir. Sayfada da,
// Node'da da çalışır.
//
//   await pdfYap([{ en, boy, damlalar }])  →  Uint8Array
//
// Uzunluklar 1/100 mm; damlalar x, y, çap üçlüleridir, eksi çap kâğıt renginde damladır.
//
// Belge resim değil çizimdir, damlalar içi dolu biçimlerdir. Yuvarlak uçlu kalem dokunuşları
// dosyayı küçültürdü ama kalemin inceliğine görüntüleyiciler de yazıcılar da karışır: ekranda
// en ince çizgi bir noktadır, gravür kararıp gider; kimi yazıcıda ise damlalar kaybolur. Küçük
// damla üst üste iki dikdörtgendir, biri yatık biri dik; alanı dairesininkine eşittir, köşeleri
// ancak kırk elli kat yakından seçilir. Büyük damlalar gerçek dairedir.

const NOKTA = 72 / 2540;                    // 1/100 mm, PDF'in birimiyle
const GÖZE = 22;                            // çizimin birimi: kâğıttaki yaprakların gözesi
const KÜÇÜK = 33;                           // bundan büyük damla daire olarak çizilir

class Metin {
  constructor() { this.b = new Uint8Array(1 << 16); this.n = 0; }
  yaz(s) {
    if (this.n + s.length > this.b.length) this.#büyüt(s.length);
    for (let i = 0; i < s.length; i++) this.b[this.n++] = s.charCodeAt(i);
  }
  bayt(b) {
    if (this.n + b.length > this.b.length) this.#büyüt(b.length);
    this.b.set(b, this.n);
    this.n += b.length;
  }
  #büyüt(k) {
    const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k));
    b.set(this.b);
    this.b = b;
  }
  hepsi() { return this.b.subarray(0, this.n); }
}

// Göze biriminde bir sayı, yüzde bir duyarlıkla: 0,5 → ".5"
const say = (v) => String(Math.round(v * 100) / 100).replace(/^(-?)0\./, '$1.');

// Çapı verilen damlanın biçimi: x'e göre yazan bir iş
function damlaBiçimi(çap) {
  const r = çap / GÖZE / 2;
  if (çap <= KÜÇÜK) {
    const uzun = 1.9 * r, kısa = uzun - Math.sqrt(uzun * uzun - Math.PI * r * r);
    const [yatık, dik] = [[uzun, kısa], [kısa, uzun]].map(([en, boy]) => ` ${say(-boy / 2)} ${say(en)} ${say(boy)} re\n`);
    return (x) => say(x - uzun / 2) + yatık + say(x - kısa / 2) + dik;
  }
  const k = 0.5523 * r, [R, K] = [say(r), say(k)], [eR, eK] = [say(-r), say(-k)];
  return (x) => {
    const [a, b, c, d, e] = [x - r, x - k, x, x + k, x + r].map(say);
    return `${e} 0 m ${e} ${K} ${d} ${R} ${c} ${R} c ${b} ${R} ${a} ${K} ${a} 0 c ${a} ${eK} ${b} ${eR} ${c} ${eR} c ${d} ${eR} ${e} ${eK} ${e} 0 c\n`;
  };
}

// Bir yüzün çizimi. Aynı renkteki ardışık damlaların sırası önemsizdir: satır satır, her satırda
// çaplarına göre toplanırlar; hem dosya küçülür hem yazıcı küçük lokmalar alır.
function çizim({ boy, damlalar: d }) {
  const m = new Metin(), biçimler = new Map();
  m.yaz(`q ${NOKTA.toFixed(9)} 0 0 ${(-NOKTA).toFixed(9)} 0 ${(boy * NOKTA).toFixed(4)} cm\n`);
  for (let baş = 0; baş < d.length;) {
    const siyah = d[baş + 2] > 0;
    let son = baş;
    while (son < d.length && d[son + 2] > 0 === siyah) son += 3;
    const sıra = new Uint32Array((son - baş) / 3).map((_, i) => baş + 3 * i);
    sıra.sort((a, b) => d[a + 1] - d[b + 1] || Math.abs(d[a + 2]) - Math.abs(d[b + 2]) || d[a] - d[b]);
    m.yaz(siyah ? '0 g\n' : '1 g\n');
    let y = null, ilk = 0;
    for (const i of sıra) {
      if (d[i + 1] !== y) {
        if (y !== null) m.yaz('f Q\n');
        y = d[i + 1];
        ilk = d[i];
        m.yaz(`q ${GÖZE} 0 0 ${GÖZE} ${ilk} ${y} cm\n`);
      }
      const çap = Math.abs(d[i + 2]);
      if (!biçimler.has(çap)) biçimler.set(çap, damlaBiçimi(çap));
      m.yaz(biçimler.get(çap)((d[i] - ilk) / GÖZE));
    }
    if (y !== null) m.yaz('f Q\n');
    baş = son;
  }
  m.yaz('Q\n');
  return m.hepsi();
}

async function sıkıştır(b) {
  if (typeof CompressionStream === 'undefined') return null;
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
}

export async function pdfYap(kâğıtlar, başlık = 'M\\374rekkep') {
  const m = new Metin(), yerler = [];
  const nesne = (i, gövde) => { yerler[i] = m.n; m.yaz(`${i} 0 obj\n${gövde}\nendobj\n`); };
  m.yaz('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const sayfalar = kâğıtlar.map((_, i) => 4 + 2 * i);
  // Yazıcı kâğıda sığdırmaya kalkmasın: ölçü bire birdir. İki yüz uzun kenardan çevrilir.
  nesne(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /Duplex /DuplexFlipLongEdge >> >>');
  nesne(2, `<< /Type /Pages /Count ${kâğıtlar.length} /Kids [${sayfalar.map((s) => `${s} 0 R`).join(' ')}] >>`);
  nesne(3, `<< /Title (${başlık}) >>`);
  for (const [i, k] of kâğıtlar.entries()) {
    nesne(sayfalar[i], `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${(k.en * NOKTA).toFixed(4)} ${(k.boy * NOKTA).toFixed(4)}] /Resources << >> /Contents ${sayfalar[i] + 1} 0 R >>`);
    const ham = çizim(k), sıkı = await sıkıştır(ham), akış = sıkı ?? ham;
    yerler[sayfalar[i] + 1] = m.n;
    m.yaz(`${sayfalar[i] + 1} 0 obj\n<< /Length ${akış.length}${sıkı ? ' /Filter /FlateDecode' : ''} >>\nstream\n`);
    m.bayt(akış);
    m.yaz('\nendstream\nendobj\n');
  }
  const dizin = m.n, adet = yerler.length;
  m.yaz(`xref\n0 ${adet}\n0000000000 65535 f \n`);
  for (let i = 1; i < adet; i++) m.yaz(`${String(yerler[i]).padStart(10, '0')} 00000 n \n`);
  m.yaz(`trailer\n<< /Size ${adet} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${dizin}\n%%EOF\n`);
  return m.hepsi().slice();
}
