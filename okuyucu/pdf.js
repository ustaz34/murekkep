// PDF: matbaadan çıkan damlaları bir yazıcının basabileceği belgeye çevirir. Sayfada da,
// Node'da da çalışır.
//
//   await pdfYap([{ en, boy, damlalar }])  →  Uint8Array
//
// Uzunluklar 1/100 mm; damlalar x, y, çap üçlüleridir, eksi çap kâğıt renginde damladır. Belge
// resim değil çizimdir: her damla, ucu yuvarlak bir kalemin kâğıda bir kez değmesidir; hangi
// boyda basılırsa basılsın kenarı keskin kalır. Kalem milimetrenin yüzde biri kadar yürütülür,
// çünkü bazı yazıcılar hiç yürümeyen kalemi basmaz.

const NOKTA = 72 / 2540;                    // 1/100 mm, PDF'in birimiyle

class Metin {
  constructor() { this.b = new Uint8Array(1 << 16); this.n = 0; }
  #yer(k) {
    if (this.n + k <= this.b.length) return;
    const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k));
    b.set(this.b);
    this.b = b;
  }
  yaz(s) {
    this.#yer(s.length);
    for (let i = 0; i < s.length; i++) this.b[this.n++] = s.charCodeAt(i);
  }
  sayı(v) {
    this.#yer(12);
    if (v < 0) { this.b[this.n++] = 45; v = -v; }
    let k = 1;
    while (k * 10 <= v) k *= 10;
    for (; k >= 1; k = k / 10 | 0) this.b[this.n++] = 48 + (v / k | 0) % 10;
    this.b[this.n++] = 32;
  }
  bayt(b) { this.#yer(b.length); this.b.set(b, this.n); this.n += b.length; }
  hepsi() { return this.b.subarray(0, this.n); }
}

// Bir yüzün çizimi. Aynı renkteki ardışık damlaların sırası önemsizdir: satır satır, her satırda
// çaplarına göre toplanırlar; hem dosya küçülür hem yazıcı küçük lokmalar alır.
function çizim({ boy, damlalar: d }) {
  const m = new Metin();
  m.yaz(`q 1 J ${NOKTA.toFixed(9)} 0 0 ${(-NOKTA).toFixed(9)} 0 ${(boy * NOKTA).toFixed(4)} cm\n`);
  for (let baş = 0; baş < d.length;) {
    const siyah = d[baş + 2] > 0;
    let son = baş;
    while (son < d.length && d[son + 2] > 0 === siyah) son += 3;
    const sıra = new Uint32Array((son - baş) / 3).map((_, i) => baş + 3 * i);
    sıra.sort((a, b) => d[a + 1] - d[b + 1] || Math.abs(d[a + 2]) - Math.abs(d[b + 2]) || d[a] - d[b]);
    m.yaz(siyah ? '0 G\n' : '1 G\n');
    let y = null, çap = 0;
    for (const i of sıra) {
      if (d[i + 1] !== y) {
        if (y !== null) m.yaz('S Q\n');
        m.yaz('q 1 0 0 1 0 ');
        m.sayı(y = d[i + 1]);
        m.yaz('cm\n');
        çap = 0;
      }
      if (Math.abs(d[i + 2]) !== çap) {
        if (çap) m.yaz('S\n');
        m.sayı(çap = Math.abs(d[i + 2]));
        m.yaz('w\n');
      }
      m.sayı(d[i]);
      m.yaz('0 m ');
      m.sayı(d[i] + 1);
      m.yaz('0 l\n');
    }
    if (y !== null) m.yaz('S Q\n');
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
