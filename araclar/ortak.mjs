// Araçların ortak işleri: sistemi derlemek, başsız makine, PNG yazmak, senaryo koşturmak.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Makine, EKRAN, DURDU, BÜTÇE, TARA } from '../js/makine.js';
import { Derleyici } from '../js/derleyici.js';
import { bayta, metne, harfKodu } from '../js/harfler.js';
import { sıkıştır } from '../js/sikistir.js';

export const KÖK = join(dirname(fileURLToPath(import.meta.url)), '..');

// kaynak/sira.txt üç bölümdür: çekirdek, uygulamalar, dolap (sistemle birlikte derlenmeyenler).
export function sıra() {
  const çekirdek = [], uygulamalar = [], dolap = [];
  let nereye = çekirdek;
  for (const satır of readFileSync(join(KÖK, 'kaynak/sira.txt'), 'utf8').split('\n')) {
    const s = satır.replace(/\/\/.*/, '').trim();
    if (!s) continue;
    if (s === '+') { nereye = uygulamalar; continue; }
    if (s === '--') { nereye = dolap; continue; }
    const [yol, ad] = s.split(/\s+/);
    nereye.push({ yol: join(KÖK, 'kaynak', yol), ad: ad ?? yol });
  }
  return { çekirdek, uygulamalar, dolap, sistem: [...çekirdek, ...uygulamalar] };
}

export function kaynağıOku(yol) {
  return readFileSync(yol, 'utf8').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n*$/, '\n');
}

export function birleştir(dosyalar) {
  return dosyalar.map(({ yol, ad }) => `#: ${ad}\n${kaynağıOku(yol)}`).join('');
}

// Bellekte neyin nerede durduğu (kaynak/cekirdek.kalem ile aynı)
export const TOHUM_YERİ = { kod: 0x38000, veri: 0x78000, genel: 0xe00 };
export const DOLAP = 0x400000, ÖZ = 0x7e0000;

export function derleYaDaHata(metin, yerleşim) {
  const d = new Derleyici(yerleşim);
  const giriş = d.derle(metin);
  if (d.Hata) {
    // Hatayı kaynaktaki satırıyla birlikte göster
    const { dosya, satır, ileti } = d.Hata;
    const parça = metin.split(/^#: /m).find((p) => p.startsWith(dosya + '\n'));
    const e = new Error(`${dosya}:${satır}: ${ileti}\n    ${parça?.split('\n')[satır]?.trim() ?? ''}`);
    e.kalemHatası = d.Hata;
    throw e;
  }
  return { derleyici: d, giriş, metin };
}

// Kâğıttan ilk uyanan program: çekirdek + derleyici + açılış.
export function tohumuDerle() {
  const adlar = ['cekirdek', 'derleyici', 'acilis'];
  return derleYaDaHata(birleştir(adlar.map((a) => ({ yol: join(KÖK, 'kaynak', a + '.kalem'), ad: a }))), TOHUM_YERİ);
}

// Kâğıttaki bütün metin: sistem, bir 0, dolaptaki öteki dosyalar, bir 0.
export function arşiv(sistemMetni) {
  const öteki = birleştir(sıra().dolap);
  return Buffer.concat([bayta(sistemMetni), [0], bayta(öteki), [0]].map((b) => Buffer.from(b)));
}

// Okurun dolabı (SAKLA'nın sakladığı, GETİR'in verdiği): { ad: baytlar } → tek parça veri.
// Kayıtların biçimini kaynak/dolap.kalem anlatır.
export function dolapYap(dosyalar) {
  const kayıtlar = Object.entries(dosyalar).map(([ad, veri]) => {
    const r = Buffer.alloc(veri.length + 36 & -4);
    r.writeInt32LE(r.length, 0); r.writeInt32LE(veri.length, 4);
    r.set(bayta(ad).subarray(0, 23), 8); r.set(veri, 32);
    return r;
  });
  const baş = Buffer.alloc(8);
  baş.writeInt32LE(0x6b72754d, 0); baş.writeInt32LE(kayıtlar.reduce((n, r) => n + r.length, 8), 4);
  return new Uint8Array(Buffer.concat([baş, ...kayıtlar]));
}

// Sistemi derler. "uygulama" verilirse yalnızca çekirdek ve verilen dosyalar (ek: yollar,
// ekMetin: doğrudan kaynak) derlenir, açılışta o iş çağrılır: tek bir uygulama üzerinde
// çalışırken ve sınamalarda kullanılır.
export function sistemiDerle({ ek = [], ekMetin = '', uygulama = null, sessiz = false } = {}) {
  const s = sıra();
  const ekler = ek.map((y) => `#: ${y.replace(/^.*\//, '').replace(/\.kalem$/, '')}\n${kaynağıOku(y)}`).join('')
    + (ekMetin ? `#: ek\n${ekMetin}\n` : '');
  const metin = uygulama
    ? birleştir(s.çekirdek) + ekler + `#: deneme\niş içindekiler(neden)\n    döngü: Boş = Taban; ${uygulama}()\ndefteri_aç()\niçindekiler(0)\n`
    : birleştir(s.sistem) + ekler;
  const sonuç = derleYaDaHata(metin);
  if (!sessiz) {
    const d = sonuç.derleyici, kod = (d.Kod - d.başlangıç.kod) * 4, veri = d.Veri - d.başlangıç.veri;
    console.error(`derlendi: ${metin.length} harf → ${kod} bayt kod, ${veri} bayt veri, ${d.Genel - 16} genel değişken`);
  }
  return sonuç;
}

// Derlenen programı makineye koyar. Sıkıştırma dışında her şey gerçek açılıştaki gibidir: kaynak
// metin belleğe konur, tohumdaki derleyici onu makinenin içinde derleyip başlatır.
export function makineKur({ metin }, aygıtlar) {
  const m = new Makine(aygıtlar), { derleyici: d } = tohumuDerle();
  m.bayt.set(d.bellek.subarray(TOHUM_YERİ.kod, d.Kod * 4), TOHUM_YERİ.kod);
  m.bayt.set(d.bellek.subarray(TOHUM_YERİ.veri, d.Veri), TOHUM_YERİ.veri);
  m.bayt.set(arşiv(metin), DOLAP);
  m.sözcük[2] = DOLAP;
  m.pc = TOHUM_YERİ.kod >> 2;
  return m;
}

// Meddah'ın kâğıdın arkasındaki aklı: programı, ardından açıklama satırları olarak kitabı.
export function meddahınAklı() {
  const satırlar = [];
  for (const s of kaynağıOku(join(KÖK, 'veri/meddah/kitap.txt')).trimEnd().split('\n')) {
    const baş = /^[^.:]+:/.exec(s)?.[0] ?? '';           // uzun liste, başlığı yinelenerek bölünür
    let satır = '#';
    for (const söz of s.split(' ')) {
      if (satır.length + söz.length > 98) { satırlar.push(satır); satır = baş && söz !== baş ? `# ${baş}` : '#'; }
      satır += ` ${söz}`;
    }
    satırlar.push(satır);
  }
  return bayta(`${kaynağıOku(join(KÖK, 'veri/meddah/akil.kalem'))}\n# Kitap\n${satırlar.join('\n')}\n`);
}

// Dosyanın ek yaprağa konacak hâli, matbaanın paketlediği gibi: ad, asıl boy, sıkışmış veri
export function yaprağınaKoy(ad, veri) {
  const s = sıkıştır([{ bayt: veri }]), sığdı = s.length < veri.length, p = Buffer.alloc(28);
  p.set(bayta(ad)); p.writeInt32LE(sığdı ? veri.length : -veri.length, 24);
  return Buffer.concat([p, sığdı ? s : veri]);
}

// ---------------------------------------------------------------------- PNG

const crcTablo = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export function crc32(b, c = -1) { for (const x of b) c = crcTablo[(c ^ x) & 255] ^ (c >>> 8); return c; }

function parça(tür, veri) {
  const b = Buffer.alloc(12 + veri.length);
  b.writeUInt32BE(veri.length, 0); b.write(tür, 4, 'latin1'); Buffer.from(veri).copy(b, 8);
  b.writeInt32BE(~crc32(b.subarray(4, 8 + veri.length)), 8 + veri.length);
  return b;
}

// gri: her nokta bir bayt (0 siyah, 255 beyaz)
export function png(gri, en, boy) {
  const ham = Buffer.alloc((en + 1) * boy);
  for (let y = 0; y < boy; y++) Buffer.from(gri.buffer, gri.byteOffset + y * en, en).copy(ham, y * (en + 1) + 1);
  const baş = Buffer.alloc(13); baş.writeUInt32BE(en, 0); baş.writeUInt32BE(boy, 4); baş[8] = 8;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parça('IHDR', baş), parça('IDAT', deflateSync(ham, { level: 9 })), parça('IEND', [])]);
}

// Makinenin ekranını gri noktalara açar.
export function ekranGri(bayt, adres, ölçek = 1) {
  const en = 360 * ölçek, boy = 512 * ölçek, g = new Uint8Array(en * boy);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 360; x++) {
    const v = bayt[adres + y * 48 + (x >> 3)] >> (x & 7) & 1 ? 0 : 255;
    if (ölçek === 1) g[y * 360 + x] = v;
    else for (let j = 0; j < ölçek; j++) g.fill(v, (y * ölçek + j) * en + x * ölçek, (y * ölçek + j) * en + (x + 1) * ölçek);
  }
  return { gri: g, en, boy };
}

// Ekranın 360 × 512 noktası, nokta başına bir bayt: 1 mürekkep, 0 kâğıt.
export function ekranBit(bayt, adres) {
  return Uint8Array.from({ length: 360 * 512 }, (_, i) => bayt[adres + (i / 360 | 0) * 48 + (i % 360 >> 3)] >> (i % 360 & 7) & 1);
}

// Aynı noktalar, kâğıt ve mürekkep renginde, "ölçek" kat büyütülmüş PNG olarak.
export function renkliPng(bit, en, boy, ölçek = 1) {
  const W = en * ölçek, H = boy * ölçek, n = W + 7 >> 3, ham = Buffer.alloc((n + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (bit[(y / ölçek | 0) * en + (x / ölçek | 0)]) ham[y * (n + 1) + 1 + (x >> 3)] |= 128 >> (x & 7);
  }
  const baş = Buffer.alloc(13); baş.writeUInt32BE(W, 0); baş.writeUInt32BE(H, 4); baş[8] = 1; baş[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parça('IHDR', baş),
    parça('PLTE', Buffer.from([0xf7, 0xf2, 0xe7, 0x16, 0x13, 0x0f])), parça('IDAT', deflateSync(ham, { level: 9 })), parça('IEND', [])]);
}

// ---------------------------------------------------------------------- başsız çalıştırma

const ÖZEL = { sol: 1, sağ: 2, yukarı: 3, aşağı: 4, çalıştır: 5, sil: 8, sekme: 9, giriş: 10, çık: 27, boşluk: 32, 'ileri-sil': 127 };

export class Başsız {
  constructor(derlenmişYaDaVeri, seçenek = {}) {
    this.olaylar = []; this.günlük = []; this.ms = 0; this.kare = 0; this.adres = 0;
    this.sesler = []; this.sesKaydı = false; this.kuyruk = 0; this.saklanan = seçenek.saklanan ?? null;
    this.damlalar = []; this.kâğıtlar = []; this.komutlar = []; this.taranacak = [];
    this.kareMs = seçenek.kareMs ?? 1000 / 60; this.sesliGünlük = !!seçenek.sesliGünlük;
    const aygıtlar = {
      ekran: (a) => { this.adres = a; },
      saat: (n) => n === 0 ? this.ms : n === 1 ? seçenek.gün ?? 20809 : seçenek.günMs ?? 43200000 + this.ms,
      olay: () => this.olaylar.shift() ?? 0,
      ses: (yer, n) => {
        if (n > 0) { this.kuyruk += n; if (this.sesKaydı) this.sesler.push(this.makine.sözcük.slice(yer, yer + n)); }
        return Math.round(this.kuyruk);
      },
      damla: (x, y, ç) => { if (ç === 0) { this.kâğıtlar.push({ en: x, boy: y, damlalar: this.damlalar }); this.damlalar = []; } else this.damlalar.push([x, y, ç]); },
      sakla: (a, n) => { this.saklanan = this.makine.bayt.slice(a, a + n); return 1; },
      getir: (a, n) => { if (!this.saklanan) return 0; const k = Math.min(n, this.saklanan.length); this.makine.bayt.set(this.saklanan.subarray(0, k), a); return k; },
      tara: (yer, n) => { this.taramaYeri = [yer, n]; },
      klavye: (n) => n ? seçenek.klavyeBoyu ?? 512 : 512,
      günlük: (h) => { this.günlük.push(h); if (this.sesliGünlük) process.stderr.write(metne([h])); },
      ...seçenek.aygıtlar,
    };
    if (seçenek.profil) this.profil = derlenmişYaDaVeri.derleyici;
    if (derlenmişYaDaVeri instanceof Uint8Array) { this.makine = new Makine(aygıtlar); this.makine.aç(derlenmişYaDaVeri); }
    else this.makine = makineKur(derlenmişYaDaVeri, aygıtlar);
  }

  // Bir ekran tazelenmesine kadar yürütür. Yürüttüğü komut sayısını döndürür.
  kareYürüt(sınır = 4e9) {
    const m = this.makine, ilk = m.sayaç;
    if (m.durum === EKRAN) { this.ms += this.kareMs; this.kuyruk = Math.max(0, this.kuyruk - 22050 * this.kareMs / 1000); m.yanıtla(Math.floor(this.ms)); }
    let durum;
    const adım = this.örnekler ? 499 : 5e6;
    while ((durum = m.yürüt(adım)) === BÜTÇE || durum === TARA) if (durum === TARA) this.#okut(); else if (this.örnekler) this.örnekler.set(m.pc, (this.örnekler.get(m.pc) ?? 0) + 1); else if (m.sayaç - ilk > sınır) throw new Error(`bir kare ${sınır} komutu aştı (sonsuz döngü?)`);
    if (durum === DURDU) throw Object.assign(new Error('makine durdu. günlük: ' + metne(this.günlük).slice(-500)), { durdu: true });
    this.kare++;
    const n = m.sayaç - ilk; this.komutlar.push(n);
    return n;
  }

  // Makine ek yaprak istedi: sıradaki "taranacak" verilir, yoksa vazgeçilmiş sayılır.
  #okut() {
    const [yer, n] = this.taramaYeri, veri = (this.taranacak.shift() ?? new Uint8Array(0)).subarray(0, n);
    this.makine.bayt.set(veri, yer);
    this.makine.yanıtla(veri.length);
  }

  // Hangi iş ne kadar çalışıyor? (her 499 komutta bir alınan örneklerden)
  profiliYaz() {
    const işler = this.profil.işler, pay = new Map(); let top = 0;
    for (const [pc, n] of this.örnekler) {
      const iş = işler.find(([, a, b]) => pc >= a && pc <= b)?.[0] ?? '(iş dışı)';
      pay.set(iş, (pay.get(iş) ?? 0) + n); top += n;
    }
    for (const [ad, n] of [...pay].sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log(`  ${(100 * n / top).toFixed(1).padStart(5)}%  ${ad}`);
  }

  dokun(tür, x, y) { this.olaylar.push(tür << 24 | x << 12 | y); }
  tuş(h, tür = 1) { this.olaylar.push(tür << 24 | (typeof h === 'number' ? h : ÖZEL[h] ?? harfKodu(h))); }
  çek(yol, ölçek = 2) { const { gri, en, boy } = ekranGri(this.makine.bayt, this.adres, ölçek); writeFileSync(yol, png(gri, en, boy)); }

  // Kapağı geçip içindekilerin i. bölümünü açar (1'den başlar; 0: içindekilerde kalır).
  bölümeGit(i = 0) {
    while (!this.makine.sözcük[2]) this.kareYürüt();      // kâğıttan açılıyorsa önce tohum işini bitirsin
    this.senaryo('bekle 130; tuş giriş; bekle 150');
    for (let k = 1; k < i; k++) this.senaryo('tuş aşağı');
    if (i) this.senaryo('tuş giriş; bekle 60');
    return this;
  }

  // Senaryo: "bekle 10; dokun 100 200; tuş sağ; yaz merhaba; çek a.png 3; ölç 60; ses a.wav başla|bitir"
  senaryo(metin) {
    for (const komut of metin.split(/[;\n]/).map((s) => s.trim()).filter(Boolean)) {
      const [ad, ...d] = komut.split(/\s+/);
      const s = d.map(Number);
      if (ad === 'bekle') for (let i = 0; i < (s[0] || 1); i++) this.kareYürüt();
      else if (ad === 'dokun') { this.dokun(3, s[0], s[1]); this.kareYürüt(); this.kareYürüt(); this.dokun(5, s[0], s[1]); this.kareYürüt(); this.kareYürüt(); }
      else if (ad === 'bas') { this.son = s; this.dokun(3, s[0], s[1]); this.kareYürüt(); }
      else if (ad === 'sürükle') {
        const n = s[2] || 10, [x0, y0] = this.son;
        for (let i = 1; i <= n; i++) { this.dokun(4, Math.round(x0 + (s[0] - x0) * i / n), Math.round(y0 + (s[1] - y0) * i / n)); this.kareYürüt(); }
        this.son = s;
      } else if (ad === 'kaldır') { this.dokun(5, this.son[0], this.son[1]); this.kareYürüt(); }
      else if (ad === 'tuş') { this.tuş(d[0]); this.kareYürüt(); this.tuş(d[0], 2); this.kareYürüt(); }
      else if (ad === 'tut') { this.tuş(d[0]); this.kareYürüt(); }
      else if (ad === 'bırak') { this.tuş(d[0], 2); this.kareYürüt(); }
      else if (ad === 'yaz') for (const h of komut.slice(4).replace(/\\n/g, '\n')) { this.tuş(h); this.kareYürüt(); }
      else if (ad === 'eğ') { this.olaylar.push(6 << 24 | (s[0] + 2048) << 12 | (s[1] + 2048)); }
      else if (ad === 'kes') this.makine.kes();
      else if (ad === 'çek') this.çek(d[0], s[1] || 2);
      else if (ad === 'ölç') {
        const t = performance.now(); let en = 0, top = 0; const n = s[0] || 60;
        if (this.profil) this.örnekler = new Map();
        for (let i = 0; i < n; i++) { const k = this.kareYürüt(); top += k; en = Math.max(en, k); }
        const dt = performance.now() - t;
        console.log(`${n} kare: ortalama ${Math.round(top / n / 1000)} bin, en çok ${Math.round(en / 1000)} bin komut/kare; ${(dt / n).toFixed(1)} ms/kare`);
        if (this.profil) { this.profiliYaz(); this.örnekler = null; }
      } else if (ad === 'ses') {
        if (d[1] === 'başla') { this.sesKaydı = true; this.sesler = []; }
        else { writeFileSync(d[0], wav(this.sesler)); this.sesKaydı = false; }
      } else throw new Error(`senaryo komutu anlaşılmadı: ${komut}`);
    }
  }
}

export function wav(parçalar) {
  const n = parçalar.reduce((a, p) => a + p.length, 0), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let p = 44; for (const s of parçalar) for (const v of s) { b.writeInt16LE(Math.max(-32768, Math.min(32767, v)), p); p += 2; }
  return b;
}
