#!/usr/bin/env node
// Mürekkep makinesi, JavaScript ile. Tarifi belgeler/makine.md dosyasındadır. Makinenin kendisi
// js/makine.js'dedir, tarayıcıdaki okuyucu da onu kullanır; burada Node'un dış dünyası vardır.
//
//     node makine.mjs ham.img                                uçbirimde çalıştırır
//     node makine.mjs ham.img --kare 60 --cikti ekran.pbm    60 kare yürütür, ekranı yazar
//     node makine.mjs --uyum sinama.img 4000                 uyum sınaması (testler/uyum/OKU.md)
//
// Uçbirimde Ctrl-Q kapatır, Ctrl-D çalışan işi keser; PgDn yaklaşıp aşağı iner, PgUp geri çıkar.
import { existsSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { Makine, EKRAN, DURDU, SATIR_BAYTI } from '../../js/makine.js';
import { harfKodu } from '../../js/harfler.js';

// ---------------------------------------------------------------- aygıtlar

// Ekransız çalışmanın aygıtları: olay yoktur, her kare 20 milisaniye sürer.
class Başsız {
  kare = 0;
  saklanan = new Uint8Array(0);

  ekran = (yer) => { this.kare++; this.yer = yer; };
  olay = () => 0;
  günlük = (harf) => writeSync(2, Uint8Array.of(harf));
  saat = (soru) => [20 * this.kare, 19659, 43200000 + 20 * this.kare][soru] ?? 0;

  sakla = (yer, boy) => { if (boy > 0) this.saklanan = this.makine.bayt.slice(yer, yer + boy); };

  getir = (yer, boy) => {
    const { bayt } = this.makine, konan = this.saklanan.subarray(0, Math.max(0, Math.min(boy, bayt.length - yer)));
    bayt.set(konan, yer);
    return konan.length;
  };
}

function aç(yol, aygıtlar) {
  const m = new Makine(aygıtlar);
  m.aç(readFileSync(yol));
  return aygıtlar.makine = m;
}

const resim = ({ makine: { bayt }, yer }) => {
  const r = new Uint8Array(512 * SATIR_BAYTI);
  r.set(bayt.subarray(yer, yer + r.length));
  return r;
};

// ---------------------------------------------------------------- uçbirim

const TUŞLAR = { '\x1b[D': 1, '\x1b[C': 2, '\x1b[A': 3, '\x1b[B': 4, '\x1b[15~': 5, '\x1b[3~': 127, '\x7f': 8, '\r': 10 };
const BRAILLE = [[1, 8], [2, 16], [4, 32], [64, 128]];     // bir harf 2 × 4 noktadır

// Ekranı Braille harfleriyle çizer; tuşları ve fareyi olaya, basılan kâğıdı SVG'ye çevirir.
class Uçbirim extends Başsız {
  olaylar = [];
  damlalar = [];
  bakış = 0;                          // 0: bütün sayfa; 1, 2 …: yakından, aşağı doğru
  kapat = false;
  en = 2; üst = 0; sol = 0;           // sayfanın nokta olarak eni, görünen ilk satırı; soldaki boşluk

  constructor(dolap) {
    super();
    this.dolap = dolap;               // SAKLA'nın dosyası
    if (existsSync(dolap)) this.saklanan = readFileSync(dolap);
    process.stdin.on('data', (girdi) => this.tuşlaraBak(girdi.toString()));
  }

  olay = () => this.olaylar.shift() ?? 0;

  saat = (soru) => {
    const yerel = Date.now() - new Date().getTimezoneOffset() * 60000;
    return [performance.now(), yerel / 86400000, yerel % 86400000][soru] ?? 0;
  };

  sakla = (yer, boy) => { if (boy > 0) writeFileSync(this.dolap, this.saklanan = this.makine.bayt.slice(yer, yer + boy)); };

  // Matbaanın damlaları birikir; kâğıt çıkınca hepsi bir SVG dosyası olur.
  damla = (x, y, çap) => {
    if (çap) {
      this.damlalar.push(`<circle cx="${x}" cy="${y}" r="${Math.abs(çap) / 2}"${çap < 0 ? ' fill="#fff"' : ''}/>`);
      return;
    }
    writeFileSync(`${this.dolap}-${Math.trunc(Date.now() / 1000)}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${x / 100}mm" height="${y / 100}mm" viewBox="0 0 ${x} ${y}">\n${this.damlalar.join('\n')}\n</svg>\n`);
    this.damlalar = [];
  };

  göster() {
    const r = resim(this), { rows, columns } = process.stdout, görünüş = `${this.bakış} ${rows} ${columns}`;
    if (görünüş !== this.eskiGörünüş || Buffer.compare(r, this.eskiResim)) this.çiz(r, rows, columns, görünüş !== this.eskiGörünüş);
    [this.eskiResim, this.eskiGörünüş] = [r, görünüş];
  }

  // Sayfayı uçbirime sığdırıp çizer.
  çiz(r, satır, sütun, temizle) {
    const en = this.en = Math.max(2, Math.min(360, 2 * sütun, this.bakış ? 360 : 4 * satır * 360 / 512) & -2);
    const boy = 512 * en / 360 | 0;
    const üst = this.üst = Math.max(0, Math.min((this.bakış - 1) * 2 * satır, boy - 4 * satır)) & -4;
    this.sol = (sütun - en / 2) / 2 | 0;
    const artık = new Float64Array(en), yer = (u) => u * 360 / en | 0;
    let çıktı = (temizle ? '\x1b[0m\x1b[2J' : '') + '\x1b[38;2;30;28;26;48;2;244;240;230m';
    for (let v0 = üst; v0 < Math.min(boy, üst + 4 * satır); v0 += 4) {
      const harfler = new Uint16Array(en / 2).fill(0x2800);
      for (let v = v0; v < Math.min(boy, v0 + 4); v++) {
        for (let u = 0, sağa = 0; u < en; u++) {
          // noktaya düşen mürekkebin payı; yuvarlama artığı sağa ve aşağı devredilir
          let dolu = 0, alan = 0;
          for (let y = yer(v); y < yer(v + 1); y++) for (let x = yer(u); x < yer(u + 1); x++, alan++) dolu += r[y * SATIR_BAYTI + (x >> 3)] >> (x & 7) & 1;
          let pay = dolu / alan + sağa + artık[u];
          if (pay >= 0.5) { harfler[u >> 1] |= BRAILLE[v & 3][u & 1]; pay--; }
          sağa = artık[u] = pay / 2;
        }
      }
      çıktı += `\x1b[${(v0 - üst) / 4 + 1};${this.sol + 1}H${String.fromCharCode(...harfler)}`;
    }
    process.stdout.write(çıktı);
  }

  tuşlaraBak(girdi) {
    for (const [t] of girdi.matchAll(/\x1b\[([<\d;]*)[A-Za-z~]|./gsu)) {
      if (t === '\x11') this.kapat = true;
      else if (t === '\x04') this.makine.kes(1);
      else if (t === '\x1b[6~') this.bakış++;
      else if (t === '\x1b[5~') this.bakış = Math.max(0, this.bakış - 1);
      else if (t in TUŞLAR) this.bas(TUŞLAR[t]);
      else if (t.startsWith('\x1b') && t.length > 1) this.fare(t);
      else if (t < '\x1b' && !'\b\t\n'.includes(t)) this.olaylar.push(7 << 24 | t.charCodeAt() + 96);
      else this.bas(harfKodu(t) || 63);
    }
  }

  // Uçbirim tuşun kalktığını bildirmez; bir kare sonra kalkmış sayılır.
  bas(harf) { this.olaylar.push(1 << 24 | harf, 0, 2 << 24 | harf); }

  // Farenin yazısı: düğme; sütun; satır, sonra bastıysa M, kalktıysa m.
  fare(t) {
    const p = /<(\d+);(\d+);(\d+)/.exec(t);
    if (!p || p[1] > 63) return;      // tanınmayan dizi ya da tekerlek
    const yer = (v, son) => Math.max(0, Math.min(son, v * 360 / this.en | 0));
    const x = yer((p[2] - 1 - this.sol) * 2 + 1, 359), y = yer((p[3] - 1) * 4 + 2 + this.üst, 511);
    this.olaylar.push((t.endsWith('m') ? 5 : 3 + (p[1] >> 5 & 1)) << 24 | x << 12 | y);
  }
}

// ---------------------------------------------------------------- başlangıç

function uyum(yol, sınır) {
  const a = new Başsız(), m = aç(yol, a);
  while (m.sayaç < sınır && m.yürüt(sınır - m.sayaç) !== DURDU) if (m.durum === EKRAN) m.yanıtla(a.saat(0));
  const özet = (dizi) => crc32(new Uint8Array(dizi.buffer)).toString(16).padStart(8, '0');
  console.log(m.durum === DURDU ? 'durdu' : 'doldu', m.sayaç, özet(m.bayt), özet(m.yazmaç), m.pc * 4, m.f);
}

function başsız(yol, kare, çıktı) {
  const a = new Başsız(), m = aç(yol, a);
  while (m.yürüt(1 << 30) !== DURDU && a.kare < kare) m.yanıtla(a.saat(0));
  const ters = (b) => [0, 1, 2, 3, 4, 5, 6, 7].reduce((t, i) => t | (b >> i & 1) << 7 - i, 0);     // PBM'de en soldaki nokta en yüksek bittir
  writeFileSync(çıktı, Buffer.concat([Buffer.from('P4\n360 512\n'), resim(a).filter((_, i) => i % SATIR_BAYTI < 45).map(ters)]));
}

async function uçbirimde(yol) {
  const u = new Uçbirim(`${yol}.dolap`), m = aç(yol, u);
  process.stdin.setRawMode(true);
  process.stdout.write('\x1b[?1049h\x1b[?25l\x1b[?1002;1006h');
  while (!u.kapat && m.yürüt(1000000) !== DURDU) {
    if (m.durum === EKRAN) {
      u.göster();
      await new Promise((sonra) => setTimeout(sonra, 1000 / 30));
      m.yanıtla(u.saat(0));
    } else await new Promise(setImmediate);          // araya tuşlar girsin
  }
  process.stdout.write('\x1b[0m\x1b[?1002;1006l\x1b[?25h\x1b[?1049l', () => process.exit());
}

const d = process.argv.slice(2);
if (d.length > 2 && d[0] === '--uyum') for (let i = 1; i + 1 < d.length; i += 2) uyum(d[i], +d[i + 1]);
else if (d.length === 5 && d[1] === '--kare' && d[3] === '--cikti') başsız(d[0], +d[2], d[4]);
else if (d.length === 1) uçbirimde(d[0]);
else console.error('kullanım: node makine.mjs görüntü.img [--kare N --cikti ekran.pbm]');
