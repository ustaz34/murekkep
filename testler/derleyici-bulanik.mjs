#!/usr/bin/env node
// Bulanık sınama: rastgele Kalem programları üretir ve her birini üç ayrı yoldan sınar.
//
//   1. yorumla()       belgeler/kalem.md okunarak yazılmış, derleyicilerden bağımsız yorumlayıcı
//   2. ilk derleyici   js/derleyici.js; ürettiği kod makinede çalıştırılır
//   3. iç derleyici    kaynak/derleyici.kalem; makinenin içinde, kâğıttan uyandığı yerde çalışır
//
// Geçerli programlarda yorumlayıcının çıktısı makineninkiyle, iki derleyicinin ürettiği baytlar
// birbiriyle aynı olmalıdır. Bozulmuş programlarda iki derleyici aynı kodu ya da aynı hatayı
// vermeli, hiçbir zaman takılmamalı ve kendi yerlerinin dışına yazmamalıdır.
//
//   node testler/derleyici-bulanik.mjs [program sayısı] [ilk tohum]
//   node testler/derleyici-bulanik.mjs --boz 5000 1         bozulmuş programlarla
//   node testler/derleyici-bulanik.mjs --göster 1234        o tohumun programını yazar
//
// Her program tohumundan yeniden üretilebilir; uyuşmazlık çıkarsa program en kısa hâline küçültülür.
// Hızlı ve hep aynı programları deneyen bir alt kümesi kalem.test.mjs içindedir.
import { join } from 'node:path';
import { Makine, DURDU, BÜTÇE } from '../js/makine.js';
import { Derleyici } from '../js/derleyici.js';
import { bayta, metne } from '../js/harfler.js';
import { KÖK, birleştir, TOHUM_YERİ } from '../araclar/ortak.mjs';

// ------------------------------------------------------------------ yorumlayıcı: sözcükler

const HARF = /[A-Za-z_À-ÖØ-ÝŞşßà-öø-ýÿĞğİı]/, BÜYÜK = /[A-ZÀ-ÖØ-ÜĞİŞ]/, RAKAM = /[0-9]/;
const ANAHTAR = new Set(['iş', 'dön', 'eğer', 'yoksa', 'döngü', 'çık', 'geç', 'sabit', 'yaz', 'adım', 've', 'veya', 'değil']);
const YERLİ = new Set(['aygıt', 'kopyala', 'doldur']);
const İŞARET = ['>>>=', '>>>', '<<=', '>>=', '*.=', '/.=', '==', '!=', '<=', '>=', '<<', '>>', '*.', '/.', '..',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ...'+-*/%&|^~<>=()[]{},;:'];

export class KalemHatası extends Error {
  constructor(ileti, satır) { super(`${ileti} (satır ${satır})`); this.satır = satır; }
}

function kaçış(h) {
  if (h === 'n') return '\n';
  if (h === 's') return '\t';
  if (h === '|') return '\x1c';
  return /[@-_]/.test(h) && h !== '\\' ? String.fromCharCode(h.charCodeAt(0) - 64) : h;
}

// Bir satır parçasındaki sözcükler. "şablon" ise metin içindeki {…} okunuyordur: eşi olmayan "}"
// ya da ayraç dışındaki ":" görülünce durur.
function* sözcükler(k, p, son, durum, şablon) {
  let derin = 0;
  while (p < son) {
    const h = k[p], baş = p, satır = durum.satır;
    if (h === ' ') { p++; continue; }
    if (h === '#') { while (p < son && k[p] !== '\n') p++; continue; }
    if (h === '\n') { // yalnızca ayraç içindeyken buraya gelinir
      p++; durum.satır++;
      if (derin === 0) { yield { t: 'satır', satır, baş, son: p }; return p; }
      continue;
    }
    if (RAKAM.test(h)) {
      let m = /^0x[0-9a-fA-F]*/.exec(k.slice(p, p + 80));
      let v;
      if (m) v = [...m[0].slice(2)].reduce((v, b) => (v * 16 + parseInt(b, 16)) % 4294967296, 0) | 0;
      else {
        m = /^[0-9]+(\.[0-9]+)?/.exec(k.slice(p, p + 80));
        const [tam, kesir] = m[0].split('.');
        v = Number(BigInt.asIntN(32, BigInt(tam)));
        if (kesir) { // ilk 8 basamağın en yakını: ⌊kesir · 65536 + 1/2⌋
          const k = BigInt(kesir.slice(0, 8)), on = 10n ** BigInt(Math.min(8, kesir.length));
          v = Number(BigInt.asIntN(32, BigInt(tam) * 65536n + (k * 131072n + on) / (2n * on)));
        }
      }
      p += m[0].length;
      if (p < son && HARF.test(k[p])) throw new KalemHatası('sayıya bitişik harf', satır);
      yield { t: 'sayı', v, satır, baş, son: p };
      continue;
    }
    if (HARF.test(h)) {
      while (p < son && (HARF.test(k[p]) || RAKAM.test(k[p]))) p++;
      const ad = k.slice(baş, p);
      yield { t: ANAHTAR.has(ad) ? ad : 'ad', v: ad, satır, baş, son: p };
      continue;
    }
    if (h === '"') {
      p++;
      while (p < son && k[p] !== '"' && k[p] !== '\n') p += k[p] === '\\' ? 2 : 1;
      if (p >= son || k[p] !== '"') throw new KalemHatası('metin kapanmamış', satır);
      p++;
      yield { t: 'metin', v: k.slice(baş + 1, p - 1), satır, baş, son: p };
      continue;
    }
    if (h === "'") {
      p++;
      const kaçışlı = k[p] === '\\';
      if (kaçışlı) p++;
      if (p >= son || k[p] === '\n' || k[p + 1] !== "'") throw new KalemHatası('tek harf', satır);
      p += 2;
      yield { t: 'sayı', v: bayta(kaçışlı ? kaçış(k[p - 2]) : k[p - 2])[0], satır, baş, son: p };
      continue;
    }
    const i = İŞARET.find((i) => k.startsWith(i, p));
    if (!i) throw new KalemHatası(`anlaşılmayan harf ${h}`, satır);
    if ('([{'.includes(i)) derin++;
    if (')]}'.includes(i)) { if (derin === 0 && şablon) return p; if (derin > 0) derin--; }
    if (i === ':' && derin === 0 && şablon) return p;
    p += i.length;
    yield { t: i, satır, baş, son: p };
  }
  return p;
}

// Bütün kaynağı sözcüklere ayırır; girintileri de sözcük yapar.
function sözcükle(k) {
  const s = [], girinti = [0], durum = { satır: 1 };
  let p = 0;
  while (p < k.length) {
    let q = p;
    while (k[q] === ' ') q++;
    if (k.startsWith('#: ', p)) durum.satır = 0;
    if (k[q] === '#') while (q < k.length && k[q] !== '\n') q++;
    if (q >= k.length) break;
    if (k[q] === '\n') { p = q + 1; durum.satır++; continue; }
    const g = q - p, satır = durum.satır;
    if (g > girinti.at(-1)) { girinti.push(g); s.push({ t: 'girinti', satır }); }
    while (g < girinti.at(-1)) { girinti.pop(); s.push({ t: 'çıkıntı', satır }); }
    if (g !== girinti.at(-1)) throw new KalemHatası('girinti', satır);
    const ü = sözcükler(k, q, k.length, durum, false);
    let r;
    while (!(r = ü.next()).done) s.push(r.value);
    p = r.value;
    if (s.at(-1).t !== 'satır') s.push({ t: 'satır', satır: durum.satır });
  }
  while (girinti.pop() > 0) s.push({ t: 'çıkıntı', satır: durum.satır });
  s.push({ t: 'son', satır: durum.satır });
  return s;
}

// ------------------------------------------------------------------ yorumlayıcı: anlam

const ÖNCELİK = {
  veya: 1, ve: 2, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '|': 5, '^': 6, '&': 7,
  '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '*.': 10, '/.': 10,
};
const HESAP = {
  '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '>': (a, b) => +(a > b),
  '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '|': (a, b) => a | b, '^': (a, b) => a ^ b, '&': (a, b) => a & b,
  '<<': (a, b) => a << (b & 31), '>>': (a, b) => a >> (b & 31), '>>>': (a, b) => a >>> (b & 31) | 0,
  '+': (a, b) => a + b | 0, '-': (a, b) => a - b | 0, '*': Math.imul,
  '/': (a, b) => b === 0 ? 0 : Math.trunc(a / b) | 0, '%': (a, b) => b === 0 ? 0 : a % b | 0,
  '*.': (a, b) => Number(BigInt.asIntN(32, BigInt(a) * BigInt(b) >> 16n)),
};
const [OLAĞAN, ÇIKAR, GEÇER, DÖNER] = [0, 1, 2, 3];
const BELLEK = new Uint8Array(1 << 23);

class Yorumcu {
  constructor(kaynak, sınır) {
    this.k = kaynak; this.s = sözcükle(kaynak); this.i = 0;
    this.bayt = BELLEK.fill(0); this.sözcük = new Int32Array(this.bayt.buffer);
    this.veri = 0x40000; this.çıktı = []; this.kalan = sınır; this.derin = 0;
    this.sabitler = new Map(); this.genel = new Map(); this.işler = new Map(); this.adresler = [];
    this.atanan = new Set(); this.bloklar = [new Map()]; this.çerçeve = { n: 0 }; this.içeride = false; this.döngüde = 0; this.derinlik = 0;
  }

  get t() { return this.s[this.i].t; }
  hata(m) { throw new KalemHatası(m, this.s[this.i].satır); }
  al(t) { const s = this.s[this.i]; if (s.t !== t) this.hata(`${t} bekleniyordu, ${s.t} geldi`); this.i++; return s; }
  varsa(t) { if (this.t === t) { this.i++; return true; } return false; }

  // İfadeler { v } (derlenirken belli sayı) ya da { f } (çerçeveden değere iş) olarak temsil edilir.
  sabit(v) { return { v, f: () => v }; }
  iş(ad) {
    if (!this.işler.has(ad)) { const i = { ad, adres: 0x1000 + this.adresler.length * 16, satır: this.s[this.i].satır }; this.işler.set(ad, i); this.adresler.push(i); }
    return this.işler.get(ad);
  }
  yerel(ad) { for (let i = this.bloklar.length - 1; i >= 0; i--) if (this.bloklar[i].has(ad)) return this.bloklar[i].get(ad); return -1; }

  çağır(iş, d) {
    if (!iş?.gövde) throw new KalemHatası(`tanımsız iş ${iş?.ad}`, 0);
    if (++this.derin > 200) throw 'sınır';
    const ç = new Array(iş.çerçeve.n).fill(0);
    for (let i = 0; i < d.length; i++) ç[i] = d[i];
    ç.yanıt = 0;
    iş.gövde(ç);
    this.derin--;
    return ç.yanıt;
  }
  adla(iş, ...d) { return (ç) => this.çağır(iş, d.map((x) => x.f(ç))); }

  ifade(p = 1) {
    let a = this.tekli();
    for (;;) {
      const op = this.t, ö = ÖNCELİK[op];
      if (!ö || ö < p) return a;
      this.i++;
      a = this.birleştir(op, a, this.ifade(ö + 1));
    }
  }
  birleştir(op, a, b) {
    if (op === 've') return { f: (ç) => a.f(ç) === 0 ? 0 : b.f(ç) };
    if (op === 'veya') return { f: (ç) => a.f(ç) || b.f(ç) };
    if (op === '/.') { const iş = this.çağrılan('kesir_böl', 2); return { f: this.adla(iş, a, b) }; }
    const h = HESAP[op];
    if (a.v !== undefined && b.v !== undefined) return this.sabit(h(a.v, b.v));
    return { f: (ç) => { const x = a.f(ç); return h(x, b.f(ç)); } };
  }
  tekli() {
    const op = this.t;
    if (op === 'değil') { this.i++; return this.değiştir(this.ifade(4), (x) => +(x === 0)); }
    if (op === '-') { this.i++; return this.değiştir(this.tekli(), (x) => -x | 0); }
    if (op === '~') { this.i++; return this.değiştir(this.tekli(), (x) => ~x); }
    return this.ardılı(this.birincil()).değer();
  }
  değiştir(a, g) { return a.v !== undefined ? this.sabit(g(a.v)) : { f: (ç) => g(a.f(ç)) }; }

  çağrılan(ad, n) {
    const iş = this.iş(ad);
    iş.çağrıldı ??= iş.satır; iş.kaçla ??= n;
    if (iş.kaçla !== n) this.hata(`${ad} için ${n} değer`);
    return iş;
  }
  değerler() {
    const d = [];
    this.al('(');
    while (this.t !== ')') { d.push(this.ifade()); if (!this.varsa(',')) break; }
    this.al(')');
    return d;
  }

  // Birincil: { değer(), yer? }. yer = { oku(ç, a, i), yaz(ç, a, i, v), a, i }
  birincil() {
    const s = this.s[this.i];
    const düz = (d, etkili) => ({ değer: () => d, etkili });
    if (s.t === 'sayı') { this.i++; return düz(this.sabit(s.v)); }
    if (s.t === 'metin') { this.i++; return düz(this.sabit(this.metin(s.v))); }
    if (s.t === '(') { this.i++; const d = this.ifade(); this.al(')'); return düz(d); }
    if (s.t === '[') {
      const v = [];
      this.i++;
      while (this.t !== ']') { const d = this.ifade(); if (d.v === undefined) this.hata('dizinin içi sabit değil'); v.push(d.v); if (!this.varsa(',')) break; }
      this.al(']');
      while (this.veri & 3) this.veri++;
      const adres = this.veri;
      for (const x of v) { this.sözcük[this.veri >> 2] = x; this.veri += 4; }
      return düz(this.sabit(adres));
    }
    if (s.t !== 'ad') this.hata('değer bekleniyordu');
    this.i++;
    const ad = s.v, y = this.yerel(ad);
    if (y >= 0) return düz({ f: (ç) => ç[y] });
    if (ad === 'aygıt') {
      this.al('(');
      const no = this.ifade(); if (no.v === undefined) this.hata('aygıt numarası');
      const d = []; while (this.varsa(',')) { if (this.t === ')') break; d.push(this.ifade()); }
      this.al(')');
      return düz({ f: (ç) => { const [s0 = 0] = d.map((x) => x.f(ç)); if (no.v === 10) this.çıktı.push(s0 & 255); return 0; } }, true);
    }
    if (ad === 'kopyala' || ad === 'doldur') {
      const d = this.değerler(); if (d.length !== 3) this.hata('3 değer');
      return düz({ f: (ç) => {
        const [hedef, x, boy] = d.map((d) => d.f(ç)), h = hedef & 0x7fffff;
        const kaynak = ad === 'doldur' ? null : this.bayt.slice(x & 0x7fffff, (x & 0x7fffff) + Math.max(0, boy));
        for (let i = 0; i < boy && h + i < 1 << 23; i++) { if (kaynak && i >= kaynak.length) break; this.bayt[h + i] = kaynak ? kaynak[i] : x; }
        return hedef;
      } }, true);
    }
    if (this.sabitler.has(ad)) return düz(this.sabit(this.sabitler.get(ad)));
    if (BÜYÜK.test(ad[0])) { const g = this.genelBul(ad); return düz({ f: () => g.v }); }
    if (this.t === '(') { const d = this.değerler(); return düz({ f: this.adla(this.çağrılan(ad, d.length), ...d) }, true); }
    const iş = this.iş(ad); iş.anıldı ??= s.satır;
    return düz(iş.gövde ? this.sabit(iş.adres) : { f: () => iş.adres });
  }
  genelBul(ad) { if (!this.genel.has(ad)) this.genel.set(ad, { v: 0, satır: this.s[this.i].satır }); return this.genel.get(ad); }

  ardılı(b) {
    for (;;) {
      if (this.t === '[' || this.t === '{') {
        const dört = this.t === '[';
        const a = b.değer(); this.i++;
        const i = this.ifade(); this.al(dört ? ']' : '}');
        const adres = dört ? (x, y) => (x + 4 * y & 0x7fffff) >> 2 : (x, y) => x + y & 0x7fffff;
        const bellek = dört ? this.sözcük : this.bayt;
        b = { a, i, adres, bellek, değer: () => ({ f: (ç) => { const x = a.f(ç); return bellek[adres(x, i.f(ç))]; } }) };
      } else if (this.t === '(') {
        const a = b.değer(), d = this.değerler();
        b = { etkili: true, değer: () => ({ f: (ç) => { const x = a.f(ç), e = d.map((x) => x.f(ç)); return this.çağır(this.adresler[(x & 65535) - 0x1000 >> 4], e); } }) };
      } else return b;
    }
  }

  metin(ham) {
    const adres = this.veri; let h = '';
    for (let i = 0; i < ham.length; i++) h += ham[i] === '\\' ? kaçış(ham[++i]) : ham[i];
    const b = bayta(h);
    this.bayt.set(b, adres); this.bayt[adres + b.length] = 0; this.veri += b.length + 1;
    return adres;
  }

  // Deyimler çerçeveyi alıp OLAĞAN, ÇIKAR, GEÇER ya da DÖNER veren işlerdir.
  sıra(d) { return (ç) => { for (const x of d) { const r = x(ç); if (r) return r; } return OLAĞAN; }; }
  say() { if (--this.kalan < 0) throw 'sınır'; }

  program() {
    const d = [];
    while (this.t !== 'son') d.push(this.satır());
    for (const i of this.işler.values()) if (!i.gövde) throw new KalemHatası(`"${i.ad}" bilinmiyor`, i.satır);
    for (const [ad, g] of this.genel) if (!this.atanan.has(ad)) throw new KalemHatası(`"${ad}" değer almamış`, g.satır);
    return this.sıra(d);
  }
  satır() {
    const d = [this.deyim()];
    while (!this.bloklu && this.varsa(';')) { if (this.t === 'satır') break; d.push(this.deyim()); }
    if (this.bloklu) this.bloklu = false; else this.al('satır');
    return this.sıra(d);
  }
  // Girintili bloktan sonra satır sonu gelmez: bloklu bunu üst deyime bildirir.
  blok(tekSatır) {
    let d = [];
    this.bloklar.push(new Map()); this.derinlik++;
    if (this.varsa(':')) {
      do { d.push(this.deyim(true)); } while (this.varsa(';') && this.t !== 'satır');
    } else {
      if (tekSatır) this.hata('":" bekleniyordu');
      this.al('satır'); this.al('girinti');
      while (!this.varsa('çıkıntı')) d.push(this.satır());
      this.bloklu = true;
    }
    this.bloklar.pop(); this.derinlik--;
    d = this.sıra(d);
    return (ç) => { this.say(); return d(ç); };
  }
  yoksaMı(tekSatır) {
    if (this.bloklu) { if (this.t !== 'yoksa') return false; this.bloklu = false; return true; }
    if (!tekSatır && this.t === 'satır' && this.s[this.i + 1].t === 'yoksa') this.i++;
    return this.t === 'yoksa';
  }

  deyim(tekSatır) {
    const t = this.t;
    if (t === 'eğer') {
      this.i++;
      const k = this.ifade(), g = this.blok(tekSatır);
      let y = () => OLAĞAN;
      if (this.yoksaMı(tekSatır)) { this.i++; y = this.t === 'eğer' ? this.deyim(tekSatır) : this.blok(tekSatır); }
      return (ç) => k.f(ç) !== 0 ? g(ç) : y(ç);
    }
    if (t === 'döngü') return this.döngü(tekSatır);
    if (t === 'iş') return this.işTanımı(tekSatır);
    if (t === 'sabit') {
      this.i++;
      do {
        const { v: ad } = this.al('ad');
        if (!BÜYÜK.test(ad[0]) || this.sabitler.has(ad) || this.genel.has(ad)) this.hata(`sabit ${ad}`);
        this.al('=');
        const d = this.ifade(); if (d.v === undefined) this.hata('sabit değil');
        this.sabitler.set(ad, d.v);
      } while (this.varsa(','));
      return () => OLAĞAN;
    }
    if (t === 'yaz') return this.yaz();
    if (t === 'dön') {
      this.i++;
      const d = this.bitti() ? this.sabit(0) : this.ifade();
      return (ç) => { ç.yanıt = d.f(ç); return DÖNER; };
    }
    if (t === 'çık' || t === 'geç') {
      if (!this.döngüde) this.hata(`${t} döngü dışında`);
      this.i++;
      return () => t === 'çık' ? ÇIKAR : GEÇER;
    }
    if (t === 'ad' && /^([-+*\/%&|^]|<<|>>>?|\*\.|\/\.)?=$/.test(this.s[this.i + 1].t)) return this.atama();
    if (t !== 'ad' && t !== '(') this.hata('anlaşılmayan satır');
    const b = this.ardılı(this.birincil());
    const op = this.t;
    if (b.adres && /^([-+*\/%&|^]|<<|>>>?|\*\.|\/\.)?=$/.test(op)) {
      this.i++;
      const { a, i, adres, bellek } = b, d = this.ifade();
      if (op === '=') return (ç) => { const x = a.f(ç), y = i.f(ç), v = d.f(ç); bellek[adres(x, y)] = v; return OLAĞAN; };
      let eski; const e = this.birleştir(op.slice(0, -1), { f: () => eski }, d);
      return (ç) => { const x = a.f(ç), y = i.f(ç); eski = bellek[adres(x, y)]; bellek[adres(x, y)] = e.f(ç); return OLAĞAN; };
    }
    if (!b.etkili) this.hata('etkisiz satır');
    const d = b.değer();
    return (ç) => { d.f(ç); return OLAĞAN; };
  }
  bitti() { return ['satır', ';', 'yoksa'].includes(this.t); }

  atama() {
    const { v: ad } = this.al('ad'), op = this.s[this.i++].t;
    const basit = op === '=';
    if (BÜYÜK.test(ad[0])) {
      if (this.sabitler.has(ad)) this.hata(`${ad} değiştirilemez`);
      const g = this.genelBul(ad); this.atanan.add(ad);
      const d = basit ? this.ifade() : this.birleştir(op.slice(0, -1), { f: () => g.v }, this.ifade());
      return (ç) => { g.v = d.f(ç); return OLAĞAN; };
    }
    let y = this.yerel(ad);
    if (!basit && y < 0) this.hata(`${ad} değer almamış`);
    const d = basit ? this.ifade() : this.birleştir(op.slice(0, -1), { f: (ç) => ç[y] }, this.ifade());
    if (y < 0) y = this.yeniYerel(ad);
    return (ç) => { ç[y] = d.f(ç); return OLAĞAN; };
  }
  yeniYerel(ad) { const y = this.çerçeve.n++; this.bloklar.at(-1).set(ad, y); return y; }

  döngü(tekSatır) {
    this.i++;
    let baş, son, adım = 1, koşul = this.sabit(1), y = -1;
    this.bloklar.push(new Map());
    if (this.t === 'ad' && this.s[this.i + 1].t === '=') {
      const { v: ad } = this.al('ad'); this.al('=');
      if (BÜYÜK.test(ad[0])) this.hata('döngü sayacı büyük harfle başlıyor');
      baş = this.ifade(); y = this.yeniYerel(ad);
      this.al('..'); son = this.ifade();
      if (this.varsa('adım')) { adım = this.ifade().v; if (!adım) this.hata('adım'); }
    } else if (this.t !== ':' && this.t !== 'satır') koşul = this.ifade();
    this.döngüde++;
    const g = this.blok(tekSatır);
    this.döngüde--; this.bloklar.pop();
    if (y < 0) return (ç) => { while (koşul.f(ç) !== 0) { this.say(); const r = g(ç); if (r === ÇIKAR) break; if (r === DÖNER) return r; } return OLAĞAN; };
    return (ç) => {
      ç[y] = baş.f(ç);
      const s = son.f(ç);
      for (; adım > 0 ? ç[y] < s : ç[y] > s; ç[y] = ç[y] + adım | 0) { this.say(); const r = g(ç); if (r === ÇIKAR) break; if (r === DÖNER) return r; }
      return OLAĞAN;
    };
  }

  işTanımı(tekSatır) {
    if (this.derinlik) this.hata('iş yalnızca en dış girintide tanımlanır');
    this.i++;
    const { v: ad } = this.al('ad'), iş = this.iş(ad);
    if (BÜYÜK.test(ad[0]) || iş.gövde || iş.tanımlanıyor || YERLİ.has(ad)) this.hata(`iş ${ad}`);
    iş.tanımlanıyor = true;
    const dış = [this.bloklar, this.çerçeve, this.döngüde];
    this.bloklar = [new Map()]; this.çerçeve = iş.çerçeve = { n: 0 }; this.döngüde = 0;
    this.al('(');
    while (this.t !== ')') { const { v } = this.al('ad'); if (BÜYÜK.test(v[0])) this.hata('değer adı'); this.yeniYerel(v); if (!this.varsa(',')) break; }
    this.al(')');
    if (iş.kaçla !== undefined && iş.kaçla !== this.çerçeve.n) this.hata(`${ad} daha önce ${iş.kaçla} değerle çağrılmış`);
    iş.kaçla = this.çerçeve.n;
    iş.gövde = () => OLAĞAN;           // kendi içinde adresi bellidir
    iş.gövde = this.blok(tekSatır);
    [this.bloklar, this.çerçeve, this.döngüde] = dış;
    return () => OLAĞAN;
  }

  yaz() {
    const d = [];
    this.i++;
    const yazıcı = (ad, x) => { const f = this.adla(this.çağrılan(`yaz_${ad}`, 1), x); d.push((ç) => { f(ç); return OLAĞAN; }); };
    for (;;) {
      if (this.t === 'metin') this.şablon(this.al('metin'), yazıcı); else yazıcı('sayı', this.ifade());
      if (!this.varsa(',')) break;
      if (this.bitti()) return this.sıra(d);
    }
    const f = this.adla(this.çağrılan('satır', 0)); d.push((ç) => { f(ç); return OLAĞAN; });
    return this.sıra(d);
  }
  şablon(s, yazıcı) {
    const k = s.v; let p = 0;
    while (p < k.length) {
      let q = p;
      while (q < k.length && k[q] !== '{') q += k[q] === '\\' ? 2 : 1;
      if (q > p) yazıcı('metin', this.sabit(this.metin(k.slice(p, q))));
      if (q >= k.length) return;
      const oku = (şablon) => { // p'den başlayan sözcükleri okur, durduğu yeri p'ye koyar
        const ü = sözcükler(k, p, k.length, { satır: s.satır }, şablon), l = [];
        let r; while (!(r = ü.next()).done) l.push(r.value);
        p = r.value; return [...l, { t: 'son', satır: s.satır }];
      };
      p = q + 1;
      const dış = [this.s, this.i];
      this.s = oku(true); this.i = 0;
      const x = this.ifade(); this.al('son');
      let biçim = 'sayı';
      if (k[p] === ':') { p++; this.s = oku(true); this.i = 0; biçim = this.al('ad').v; this.al('son'); }
      [this.s, this.i] = dış;
      if (k[p] !== '}') this.hata('"}" bekleniyordu');
      p++;
      yazıcı(biçim, x);
    }
  }
}

// Programı yorumlar. Yanıt { çıktı } ya da { hata }; çok uzun sürerse { sınır: true }.
export function yorumla(kaynak, sınır = 1e5) {
  try {
    const y = new Yorumcu(kaynak.normalize('NFC'), sınır), p = y.program();
    const ç = new Array(y.çerçeve.n).fill(0);
    p(ç);
    return { çıktı: metne(y.çıktı) };
  } catch (e) {
    if (e === 'sınır') return { sınır: true };
    if (e instanceof KalemHatası) return { hata: e.message, satır: e.satır };
    throw e;
  }
}

// ------------------------------------------------------------------ iki derleyici

// Bir programı ilk derleyiciyle derler. Yanıtın biçimi İçDerleyici.derle() ile aynıdır.
// "alt" verilirse önce o derlenir; program onun üstüne, okurun programı sistemin üstüne derlenir
// gibi, yeni bir katman olarak eklenir.
export function ilkDerle(baytlar, alt = null) {
  const d = new Derleyici();
  if (alt) { d.derle(alt); if (d.Hata) throw new Error(`alt katman: ${hataMetni(d.Hata)}`); d.katman++; }
  const giriş = d.derle(baytlar);
  return { d, giriş, hata: d.Hata, Kod: d.Kod, Veri: d.Veri, Genel: d.Genel,
    kod: d.sözcük.slice(d.başlangıç.kod, d.Kod), veri: d.bellek.slice(d.başlangıç.veri, d.Veri) };
}

// Kaynağın bittiği yerden sonrasını da okuyan derleyiciyi ele veren kuyruk
const KUYRUK = bayta('\'\'"}) \n    x = "\n#: tuzak\n');

const SİSTEM_YERİ = { kod: 0x4000, veri: 0x40000, genel: 16, kayma: 0 };

// Makinenin içindeki derleyici: kâğıttan uyanan tohumun aynısı, aynı adreslerde. "üretilmiş"
// verilirse ilk derleyicinin değil, onun { giriş, kod, veri } baytlarının içindeki derleyici çalışır.
export class İçDerleyici {
  static KAYNAK = 0x400000;

  constructor(kök = KÖK, üretilmiş = null) {
    const dosyalar = ['cekirdek', 'derleyici'].map((ad) => ({ yol: join(kök, 'kaynak', ad + '.kalem'), ad }));
    this.kaynak = birleştir(dosyalar) + `#: sınama
iş sına(k, n, kod, veri, genel, kayma, alt)
    derleyici_kur(kod >> 2, veri, genel); Kayma = kayma
    eğer alt: derle(k + n + 1, uzunluk(k + n + 1)); katman_aç()
    dön derle(k, n)
`;
    const d = this.d = new Derleyici(TOHUM_YERİ), giriş = d.derle(this.kaynak);
    if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
    const ü = this.baytlar = üretilmiş ?? { giriş, kod: d.sözcük.slice(TOHUM_YERİ.kod >> 2, d.Kod), veri: d.bellek.slice(TOHUM_YERİ.veri, d.Veri) };
    const m = this.m = new Makine();
    m.sözcük.set(ü.kod, TOHUM_YERİ.kod >> 2); m.bayt.set(ü.veri, TOHUM_YERİ.veri);
    m.pc = ü.giriş;
    while (m.yürüt(1e7) === BÜTÇE);
    this.ilk = m.bayt.slice();                      // derleyicinin kurulmuş, boş duran hâli
    const ileti = this.genel('Beklenen') + 8;       // iletideki işaret yerinde değiştirilir
    this.yazılır = [[this.genel('Öncelik'), this.genel('Boş')], [ileti, ileti + 1]];
  }

  genel(ad) { return this.m.sözcük[this.d.simge(ad).değer]; }

  metin(adres) { const M = this.m.bayt; let s = adres; while (M[s]) s++; return metne(M.subarray(adres, s)); }

  // Kaynağı makinenin içinde derler. "taşma", derleyicinin yazdığı ama yazmaması gereken ilk adrestir.
  derle(baytlar, sınır = 3e8, yer = SİSTEM_YERİ, alt = null) {
    const m = this.m, K = İçDerleyici.KAYNAK, ilk = this.ilk, ardı = alt ?? KUYRUK;
    m.bayt.set(baytlar, K); m.bayt[K + baytlar.length] = 0; m.bayt.set(ardı, K + baytlar.length + 1);
    m.f = 0; m.derinlik = 0; m.durum = BÜTÇE; m.sayaç = 0;
    m.yazmaç.fill(0x5a5a5a5a);                      // yazmaçların ilk değerine güvenilmesin
    [K, baytlar.length, yer.kod, yer.veri, yer.genel, yer.kayma, +!!alt].forEach((v, i) => { m.yazmaç[i] = v; });
    const [, giriş, çıkış] = this.d.işler.find(([ad]) => ad === 'sına');
    m.pc = giriş;
    while (m.sayaç < sınır && m.yürüt(1e6) === BÜTÇE);
    const y = { giriş: m.yazmaç[0], bitti: m.durum === DURDU && m.pc === çıkış + 1, komut: m.sayaç, hata: null };
    for (const ad of ['Kod', 'Veri', 'Genel']) y[ad] = this.genel(ad);
    y.kod = m.sözcük.slice(yer.kod + yer.kayma >> 2, y.Kod + (yer.kayma >> 2)); y.veri = m.bayt.slice(yer.veri + yer.kayma, y.Veri + yer.kayma);
    if (this.genel('Hata')) {
      const s = this.genel('Hata_adı'), d = this.genel('Hata_dosyası');
      const ad = s ? this.metin(s + this.d.simge('S_AD').değer) : null, yer = this.genel('Hata_yeri');
      y.hata = { ileti: (ad ? `"${ad}" ` : '') + this.metin(this.genel('Hata')), ad, yer: yer - K,
        satır: m.bayt.subarray(d || K, yer).filter((h) => h === 10).length + !d,      // "#: ad" satırından sonra sayılır
        dosya: d ? this.metin(d).split('\n')[0] : '' };
    }
    // Yazabileceği yerler (sabit hesabı için iki sözcük, kendi değişkenleri, ürettiği kod ile veri,
    // simgeler) eski hâline getirilir; geriye bir fark kalırsa başka yere de yazmıştır. Yeri dolan
    // program son sözcüğü yazıp geri almıştır.
    const dolu = +(y.hata?.ileti === 'program çok büyük');
    const son = K + baytlar.length + 1 + ardı.length + 1;
    for (const [a, b] of [[12, 20], [TOHUM_YERİ.genel * 4, this.d.Genel * 4], [yer.kod + yer.kayma, (y.Kod + dolu) * 4 + yer.kayma],
      [yer.veri + yer.kayma, y.Veri + dolu * 4 + yer.kayma], [0x80000, 0xc0000], [K, son], ...this.yazılır]) {
      m.bayt.set(ilk.subarray(a, b), a);
    }
    y.taşma = -1;
    if (Buffer.compare(m.bayt, ilk)) { y.taşma = m.bayt.findIndex((b, i) => b !== ilk[i]); m.bayt.set(ilk); }
    return y;
  }
}

const makine = new Makine();

// Derlenmiş programı boş bir makinede yürütür; günlüğe yazdıklarını döndürür.
export function yürüt({ kod, veri, giriş }, sınır = 5e7) {
  const çıktı = [];
  makine.aygıtlar = { günlük: (h) => çıktı.push(h) };
  makine.aç(new Uint8Array(0));
  makine.sözcük.set(kod, 0x1000); makine.bayt.set(veri, 0x40000);
  makine.pc = giriş;
  while (makine.sayaç < sınır && makine.yürüt(1e6) === BÜTÇE);
  return { çıktı: metne(çıktı), komut: makine.sayaç, bitti: makine.durum === DURDU };
}

const farkYeri = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return i; return -1; };
export const hataMetni = (h) => h ? `${h.dosya}:${h.satır}@${h.yer}: ${h.ileti}` : 'hata yok';

// Programı iki derleyiciyle derler, sonuçları karşılaştırır. Uyuşmazlığı anlatan bir metin ya da
// null döndürür; derlenmiş program sonuç.ilk'tedir.
export function derleyicileriKarşılaştır(kaynak, iç, sonuç = {}, alt = null) {
  const [b, altı] = [kaynak, alt].map((k) => typeof k === 'string' ? bayta(k) : k);
  let a;
  try { a = sonuç.ilk = ilkDerle(b, altı); } catch (e) { return `ilk derleyici çöktü: ${e.stack.split('\n').slice(0, 3).join(' | ')}`; }
  const i = sonuç.iç = iç.derle(b, undefined, undefined, altı);
  if (!i.bitti) return `iç derleyici bitmedi (${i.komut} komut)`;
  if (i.taşma >= 0) return `iç derleyici ${i.taşma.toString(16)} adresine yazdı; ${hataMetni(a.hata)}`;
  const h = a.hata && { ...a.hata }, ha = hataMetni(h), hi = hataMetni(i.hata);
  if (ha !== hi) return `hatalar ayrı: ilk ${ha} / iç ${hi}`;
  if (h) return null;
  const k = farkYeri(a.kod, i.kod), v = farkYeri(a.veri, i.veri);
  if (k >= 0) return `kod farkı: ${k}. sözcük (${a.kod[k]?.toString(16)} / ${i.kod[k]?.toString(16)})`;
  if (v >= 0) return `veri farkı: ${v}. bayt`;
  if (a.giriş !== i.giriş || a.Genel !== i.Genel) return `giriş ${a.giriş}/${i.giriş}, genel ${a.Genel}/${i.Genel}`;
  return null;
}

// ------------------------------------------------------------------ program üretici

// Yazma işleri ve kesirli bölme; yorumlayıcı da bunları Kalem'den yürütür.
export const KÜTÜK = `iş yaz_harf(h): aygıt(10, h)
iş yaz_metin(m)
    döngü m{0}: yaz_harf(m{0}); m += 1
iş satır(): yaz_harf(10)
iş yaz_sayı(n)
    eğer n < 0: yaz_harf('-') yoksa: n = -n
    eğer n / 10: yaz_onluk(n / 10)
    yaz_harf('0' - n % 10)
iş yaz_onluk(n)
    eğer n / 10: yaz_onluk(n / 10)
    yaz_harf('0' - n % 10)
iş yaz_onaltılık(n)
    eğer n >>> 4: yaz_onaltılık(n >>> 4)
    n &= 15
    eğer n > 9: yaz_harf(n + 87) yoksa: yaz_harf(n + '0')
iş kesir_böl(a, b): dön (a ^ b) - (a << 3) / (b >> 5 | 1)
`;

const SINIRDA = [0, 1, 2, 3, 5, 7, 8, 15, 16, 31, 32, 33, 63, 64, 100, 126, 127, 128, 129, 130, 254, 255, 256, 257, 1000, 4095,
  32766, 32767, 32768, 32769, 65535, 65536, 65537, 0x7fffff, 0x7ffffffe, 0x7fffffff, 0x80000000, 0x80000001, 0xffffff7f, 0xffffff80, 0xffffff81, 0xffff7fff, 0xffff8000, 0xffffffff];
const İKİLİ = ['+', '+', '+', '-', '-', '-', '*', '*', '/', '%', '&', '|', '^', '<<', '>>', '>>>', '*.', '/.', '==', '!=', '<', '>', '<=', '>=', 've', 'veya'];
const ATANAN = ['+', '+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>', '>>>', '*.', '/.'];
const YERELLER = ['x', 'y', 'z', 'k', 'n', 'sayı', 'ölçü', 'ığdır', 'şu', 'çizgi_2', 'ara', 'büyük', 'w9', '_gizli', 'son', 'ğ'];

export class Üretici {
  constructor(tohum) {
    this.r = Math.imul(tohum + 1, 0x9e3779b1) >>> 0 || 1;
    this.sıra = 0;
  }
  rast(n) { let t = this.r; t ^= t << 13; t ^= t >>> 17; t ^= t << 5; this.r = t >>> 0; return (t >>> 3) % n; }
  seç(d) { return d[this.rast(d.length)]; }
  olur(yüzde) { return this.rast(100) < yüzde; }
  b() { return this.olur(85) ? ' ' : this.olur(80) ? '' : '  '; }      // isteğe bağlı boşluk

  // ---------------------------------------------- ifadeler

  sayı() {
    let v = this.olur(60) ? this.rast(20) : this.olur(70) ? this.seç(SINIRDA) : this.r;
    if (this.olur(8)) return `${this.rast(40)}.${this.rast(2) ? this.rast(1000) : String(this.rast(1e6)).padStart(1 + this.rast(9), '0')}`;
    if (this.olur(6)) return this.seç(["'A'", "'ş'", "'\\n'", "'\\''", "'\\\\'", "' '", "'#'", "'{'", "'\\E'", "'\\|'", "'\\I'", "'\"'"]);
    if (this.olur(12)) return `0x${(v >>> 0).toString(16)}`;
    return String(v >>> 0);
  }
  yerelAd(yazılır) {
    const d = this.blok.flat().filter((y) => !(yazılır && y.korunan));
    return d.length ? this.seç(d).ad : null;
  }
  dizin(d, n) { return this.olur(50) ? String(this.rast(n)) : `(${this.ifade(d - 1)}) & ${n - 1}`; }
  dizi(d) {
    if (this.olur(12)) return `[${Array.from({ length: 8 }, () => this.sabitİfade(1)).join(', ')}]`;
    if (this.olur(12)) return `(0x300000${this.b()}+ ${this.rast(4) * 32})`;
    return this.seç(this.diziler);
  }
  işlenen(d) {
    const n = this.rast(100);
    if (d <= 0 || n < 26) return n % 3 && this.yerelAd() || this.sayı();
    if (n < 36) return this.seç(this.genel);
    if (n < 40) return this.seç(this.sabitler);
    if (n < 47) return `${this.dizi(d)}[${this.dizin(d, 8)}]`;
    if (n < 50) return `${this.seç(this.diziler)}{${this.dizin(d, 32)}}`;
    if (n < 52) return `"kalem\\n#"{${this.rast(8)}}`;
    if (n < 54) return `${this.seç(['Tablo', '[0x300000, 0x300020, 0x300040, 0x300100]'])}[${this.dizin(d, 4)}][${this.dizin(d, 8)}]`;
    if (n < 64) return this.çağrı(d) ?? this.sayı();
    if (n < 80) return `(${this.b().trim()}${this.ifade(d - 1)})`;
    if (n < 86) return `(${this.ifade(d - 1)}\n${' '.repeat(this.rast(9))}${this.olur(30) ? '# açıklama\n  ' : ''}${this.seç(['+', '-', '|'])} ${this.işlenen(d - 1)})`;
    if (n < 90) return `-${this.işlenen(d - 1)}`;
    if (n < 93) return `~${this.işlenen(d - 1)}`;
    if (n < 98) return `değil ${this.işlenen(d - 1)}`;
    return `- ${this.b()}değil ~${this.işlenen(d - 1)}`;
  }
  // İşlemleri ayraçsız art arda dizer: hangisinin önce yapılacağına ayrıştırıcı karar verir.
  ifade(d) {
    let s = this.işlenen(d);
    for (let n = this.rast(d > 1 ? 4 : 2 + (d > 0)); n > 0; n--) {
      const op = this.seç(İKİLİ), sözle = /[a-z]/.test(op);
      s += `${sözle ? ' ' : this.b()}${op}${sözle ? ' ' : this.b()}${this.işlenen(d - 1)}`;
    }
    return s;
  }
  sabitİfade(d) {
    if (d <= 0 || this.olur(40)) return this.olur(75) ? this.sayı() : this.seç(this.sabitler);
    if (this.olur(20)) return `${this.seç(['-', '~', 'değil '])}${this.sabitİfade(d - 1)}`;
    if (this.olur(20)) return `(${this.sabitİfade(d - 1)})`;
    return `${this.sabitİfade(d - 1)} ${this.seç(İKİLİ.filter((x) => !/v|\/\./.test(x)))} ${this.sabitİfade(d - 1)}`;
  }
  çağrı(d) {
    const olası = this.işler.filter((i) => i.no > this.şimdi);
    if (!olası.length) return null;
    const i = this.seç(olası), v = Array.from({ length: i.n }, (_, j) => i.iner && j === 0 ? `${this.rast(6)}` : this.ifade(d - 2));
    if (i.n === 2 && this.şimdi < this.işler.length - 2 && this.olur(20)) return `İkili[${this.olur(50) ? this.rast(4) : `(${this.ifade(d - 2)}) & 3`}](${v.join(', ')})`;
    return `${i.ad}(${v.join(`,${this.b()}`)})`;
  }

  // ---------------------------------------------- deyimler

  yaz() {
    const parça = () => {
      const n = this.rast(10);
      if (n < 5) return this.şablonİfade();
      if (n < 6) return `${this.şablonİfade()}:onaltılık`;
      if (n < 7) return `(${this.şablonİfade()}) % 26 + 97 & 127:harf`;
      if (n < 8) return this.seç(['Metin:metin', 'Metin + 2:metin']);
      return null;
    };
    const öğe = () => {
      if (this.olur(35)) { const i = this.ifade(2); return i.startsWith('"') ? `(${i})` : i; }
      let s = '';
      for (let i = this.rast(4); i >= 0; i--) { const p = parça(); s += p === null ? this.seç(['ağ ', '\\n', '\\{', '\\"', '= ', '# ', '\\\\', ' ']) : `{${p}}`; }
      return `"${s}"`;
    };
    return `yaz ${Array.from({ length: 1 + this.rast(3) }, öğe).join(', ')}${this.olur(20) ? ',' : ''}`;
  }
  şablonİfade() { let s; do s = this.ifade(2); while (/["\n\\#]/.test(s)); return s; }

  // Tek satıra sığan bir deyim. "derin" azaldıkça iç içe bloklar biter.
  deyim(derin, döngüde = false) {
    const n = this.rast(100);
    if (n < 22) { const ad = this.yerelAd(true); if (ad && this.olur(70)) return `${ad} = ${this.ifade(3)}`; return this.yeniYerel(this.ifade(3)); }
    if (n < 32) return `${this.seç(this.genel)} = ${this.ifade(3)}`;
    if (n < 42) return `${this.seç(this.genel)} ${this.seç(ATANAN)}= ${this.ifade(3)}`;
    if (n < 52) { const ad = this.yerelAd(true); if (ad) return `${ad} ${this.seç(ATANAN)}= ${this.ifade(3)}`; }
    if (n < 60) return `${this.dizi(2)}[${this.dizin(2, 8)}] ${this.olur(50) ? '' : this.seç(ATANAN)}= ${this.ifade(2)}`.replace(/^\[.*?\]/, 'Dizi1');
    if (n < 66) return `${this.seç(this.diziler)}{${this.dizin(2, 32)}} ${this.olur(50) ? '' : this.seç(ATANAN)}= ${this.ifade(2)}`;
    if (n < 68) return this.olur(50) ? `doldur(Dizi1, ${this.ifade(1)}, ${this.rast(33)})` : `kopyala(Dizi1 + ${this.rast(9)}, Dizi2, ${this.rast(24)})`;
    if (n < 74) { const ç = this.çağrı(3); if (ç && !ç.startsWith('(')) return ç; }
    if (n < 84 && derin > 0) return this.kapsa(() => this.eğer(derin - 1, döngüde));
    if (n < 90 && derin > 0) return this.kapsa(() => this.döngüSatırı(derin - 1));
    if (n < 93 && döngüde) return this.seç(['çık', 'geç']);
    if (n < 95 && this.şimdi >= 0) return this.olur(80) ? `dön ${this.ifade(2)}` : 'dön';
    return this.yaz();
  }
  yeniYerel(ifade) {
    const boş = YERELLER.filter((a) => !this.blok.flat().some((y) => y.ad === a));
    if (!boş.length) return `${this.seç(this.genel)} = ${ifade}`;
    const ad = this.seç(boş);
    this.blok.at(-1).push({ ad });
    return `${ad} = ${ifade}`;
  }
  kapsa(iş) { this.blok.push([]); const s = iş(); this.blok.pop(); return s; }
  // ";" ile ayrılmış deyimler. Bloklu bir deyim ardından gelenleri de içine alır, o yüzden sonda durur.
  satıriçi(derin, döngüde, n = 1 + this.rast(3)) {
    const d = [];
    while (d.length < n && !/^(eğer|döngü)|; döngü/.test(d.at(-1))) d.push(this.deyim(derin, döngüde));
    return d.join(`${this.b().trim()};${this.b()}`);
  }
  eğer(derin, döngüde) {
    let s = `eğer ${this.ifade(3)}: ${this.kapsa(() => this.satıriçi(derin, döngüde))}`;
    while (this.olur(25)) s += ` yoksa eğer ${this.ifade(2)}: ${this.kapsa(() => this.satıriçi(derin, döngüde))}`;
    if (this.olur(40)) s += ` yoksa: ${this.kapsa(() => this.satıriçi(derin, döngüde))}`;
    return s;
  }
  // Döngü başlığı. Koşullu döngüler, gövdenin en başında azaltılan korumalı bir sayaçla biter.
  başlık() {
    const ad = `d${this.sıra++}`, n = this.rast(6), sayaç = { ad, korunan: true };
    const adım = this.seç([1, 1, 2, 3, 127, 128, 200, 40000]), kaç = this.rast(6) * adım + this.rast(adım);
    if (n < 2) { this.blok.at(-1).push(sayaç); const a = this.seç(SINIRDA.slice(0, 36)); return { b: `döngü ${ad} = ${a} ..${this.b()}${a + kaç}${adım > 1 ? ` adım ${adım}` : ''}` }; }
    if (n < 3) { this.blok.at(-1).push(sayaç); return { b: `döngü ${ad} = ${kaç - 3}${this.b()}.. -${3 + this.rast(adım)} adım -${adım}` }; }
    if (n < 4) { const s = this.ifade(2); this.blok.at(-1).push(sayaç); return { b: `döngü ${ad}=(${s} & 7) .. ${this.işlenen(1)} & 15` }; }
    const önce = `${ad} = ${this.rast(6)}`; this.blok.at(-2).push(sayaç);
    if (n < 5) return { önce, b: `döngü ${this.seç([`${ad} > 0`, `${ad}`, `${ad} ve (${this.ifade(2)})`, `(${this.ifade(1)}) ve ${ad} > 0`, `değil (${ad} <= 0)`, `${ad} != 0 ve ${this.işlenen(2)}`, `değil (${this.işlenen(2)} veya ${ad} < 1)`])}`, ilk: `${ad} -= 1` };
    return { önce, b: 'döngü', ilk: `${ad} -= 1; eğer ${ad} < 0: çık` };
  }
  döngüSatırı(derin) {
    const { önce, b, ilk } = this.başlık();
    const g = this.kapsa(() => this.satıriçi(derin, true));
    if (önce) return `${önce}; ${b}: ${ilk}; ${g}`;
    return `${b}: ${g}`;
  }

  // Alt alta satırlar
  satırlar(derin, girinti, döngüde) {
    const s = [], boş = ' '.repeat(girinti);
    for (let n = 1 + this.rast(4); n > 0; n--) {
      const t = this.rast(100), iç = girinti + this.seç([1, 2, 4, 4, 4, 7]);
      if (this.olur(6)) s.push(this.seç(['', '   ', `${boş}# açıklama: {"`, '#  ', '# :']));
      if (t < 22 && derin > 0) {
        s.push(`${boş}eğer ${this.ifade(3)}`, ...this.kapsa(() => this.satırlar(derin - 1, iç, döngüde)));
        while (this.olur(25)) s.push(`${boş}yoksa eğer ${this.ifade(2)}`, ...this.kapsa(() => this.satırlar(derin - 1, iç, döngüde)));
        if (this.olur(20)) s.push(`${boş}yoksa: ${this.kapsa(() => this.satıriçi(derin - 1, döngüde))}`);
        else if (this.olur(35)) s.push(`${boş}yoksa`, ...this.kapsa(() => this.satırlar(derin - 1, iç, döngüde)));
      } else if (t < 40 && derin > 0) {
        this.blok.push([]);
        const { önce, b, ilk } = this.başlık();
        if (önce) s.push(boş + önce);
        s.push(boş + b);
        if (ilk) s.push(' '.repeat(iç) + ilk);
        s.push(...this.kapsa(() => this.satırlar(derin - 1, iç, true)));
        this.blok.pop();
      } else {
        s.push(boş + this.satıriçi(2, döngüde, this.olur(12) ? 1 + this.rast(3) : 1) + (this.olur(5) ? '  # son' : ''));
      }
    }
    return s;
  }

  iş(i) {
    this.şimdi = i.no;
    this.blok = [i.değerler.map((ad, j) => ({ ad, korunan: i.iner && j === 0 }))];
    if (!i.iner && this.olur(30)) return [`iş ${i.ad}(${i.değerler.join(', ')}): ${this.olur(60) ? `dön ${this.ifade(3)}` : this.satıriçi(1)}`];
    const s = [`iş ${i.ad}(${i.değerler.join(', ')})`];
    if (i.iner) s.push(`    eğer ${i.değerler[0]} <= 0: dön ${this.ifade(2)}`);
    s.push(...this.satırlar(2, 4, false));
    if (i.iner) s.push(`    dön ${this.seç(['', 'değil ', '-', `${this.işlenen(1)} ${this.seç(İKİLİ)} `])}${i.ad}(${[`${i.değerler[0]} - 1`, ...i.değerler.slice(1).map(() => this.ifade(1))].join(', ')})`);
    else if (this.olur(80)) s.push(`    dön ${this.ifade(3)}`);
    return s;
  }

  program() {
    this.genel = ['Bir', 'İki', 'Üç_3', 'Şey', 'Ğ'].slice(0, 2 + this.rast(4));
    this.sabitler = ['KISA', 'UZUN_AD', 'ÇOK'];
    this.diziler = ['Dizi1', 'Dizi2'];
    const N = 2 + this.rast(6);
    this.işler = Array.from({ length: N }, (_, no) => {
      const ikili = no >= N - 2, n = ikili ? 2 : this.seç([0, 1, 1, 2, 2, 3, 4, 7, 12]), iner = !ikili && n > 0 && this.olur(25);
      return { ad: `${this.seç(['iş', 'hesap', 'çöz', 'öğe'])}_${no}`.replace(/^iş_/, 'işle_'), no, n, iner, değerler: Array.from({ length: n }, (_, j) => 'abcçdefgğhıi'[j]) };
    });
    const s = [];
    this.şimdi = 99; this.blok = [[]];
    s.push(`sabit KISA = ${this.rast(250) - 125}`, `sabit UZUN_AD = ${this.seç(SINIRDA)}, ÇOK = KISA ${this.seç(['+', '*', '^', '-'])} UZUN_AD`);
    s.push(...this.genel.map((g) => `${g} = ${this.sabitİfade(2)}`));
    s.push(`Dizi1 = [${Array.from({ length: 8 }, () => this.sabitİfade(1)).join(',')}]`, 'Dizi2 = 0x300100', 'Metin = "çok\\\\ \\"güzel\\""', 'Tablo = [0, 0, 0, 0]');
    s.push('döngü i = 0 .. 4: Tablo[i] = Dizi1; Dizi2[i * 2] = i * 0x10001');
    const tanımlar = this.işler.map((i) => this.iş(i));
    for (let i = tanımlar.length - 1; i > 0; i--) { const j = this.rast(i + 1); [tanımlar[i], tanımlar[j]] = [tanımlar[j], tanımlar[i]]; }
    const bölme = this.rast(tanımlar.length + 1);
    s.push(...tanımlar.slice(0, bölme).flat());
    // Her iş yalnızca kendinden büyük numaralıları çağırır; dolaylı çağrılar son ikisine gider.
    s.push('İkili = [0, 0, 0, 0]', ...[0, 1, 2, 3].map((i) => `İkili[${i}] = ${this.seç(this.işler.slice(-2)).ad}`));
    this.şimdi = -1; this.blok = [[]];
    s.push(...this.satırlar(3, 0, false), ...this.satırlar(3, 0, false));
    s.push(...this.genel.map((g) => `yaz "${g} {${g}} {${g}:onaltılık}"`));
    s.push('döngü i = 0 .. 8: yaz "{Dizi1[i]} {Dizi2[i]} ",', 'yaz ""');
    s.push(...tanımlar.slice(bölme).flat());
    return KÜTÜK + s.join('\n') + (this.olur(90) ? '\n' : '');
  }
}

// ------------------------------------------------------------------ bozucu

const ÇÖP = ['iş', 'dön', 'eğer', 'yoksa', 'döngü', 'çık', 'geç', 'sabit', 'yaz', 'adım', 've', 'veya', 'değil', 'aygıt', 'kopyala', 'doldur',
  'x', 'y', 'Bir', 'İki', 'Yeni', 'YENİ', 'yeni', 'yaz_sayı', 'kesir_böl', '0', '1', '7', '-1', '300', '0x', '1.5', '99999', '"a{x}b"', '"{', '"', "'", "'a'",
  '(', ')', '[', ']', '{', '}', ':', ';', ',', '=', '==', '!=', '+', '-', '*', '/', '%', '<', '>', '>>=', '*.', '/.', '..', '.', '~', '!', '|', '&', '^', '+=',
  '#', '#: başka\n', '\n', '\n\n', '\n    ', '\n  ', ' ', '\\', '\\"', '\t', '\r', '\x01', '€', '×', 'Ş', 'ı', 'iş f(a): dön a\n', 'döngü i = 0 .. 3: ', 'eğer 1: ', '((((((((((', '[[[[[['];

// Bozuk programların kimi, üreticinin verdiği adları taşıyan bir sistemin üstüne derlenir.
const ALT = KÜTÜK + ['işle', 'hesap', 'çöz', 'öğe'].flatMap((ad, j) => [0, 1, 2, 3, 4, 5, 6, 7].map((no) =>
  `iş ${ad}_${no}(${'abcdefgh'.slice(0, (no + j) % 5).split('').join(', ')}): dön ${no}\n`)).join('') + 'sabit YENİ = 3\nBir = 1\n';

// Programın birkaç yerini rastgele bozar.
export function boz(kaynak, ü) {
  for (let n = 1 + ü.rast(3); n > 0; n--) {
    const s = kaynak.split(/([A-Za-zÇĞİÖŞÜçğıöşü_0-9]+|\n *|[^\w])/).filter(Boolean), i = ü.rast(s.length), j = ü.rast(s.length), t = ü.rast(12);
    if (t < 3) s.splice(i, 1 + (t === 0 ? ü.rast(12) : 0));
    else if (t < 6) s.splice(i, t === 3 ? 1 : 0, ü.seç(ÇÖP));
    else if (t < 7) s.splice(i, 0, s[i]);
    else if (t < 8) [s[i], s[j]] = [s[j], s[i]];
    else if (t < 9) s.splice(i, 0, ...s.slice(j, j + ü.rast(30)));
    else if (t < 10) s[i] = s[i].startsWith('\n') ? '\n' + ' '.repeat(ü.rast(9)) : s[i] + ü.seç(ÇÖP);
    else if (t < 11) s.length = i;
    else s.splice(i, 0, ü.seç(['(', '[', '-', '~', 'değil ', 'eğer 1:', 'x{']).repeat(1 + ü.rast(130)));
    kaynak = s.join('');
  }
  return kaynak;
}

// ------------------------------------------------------------------ sınama

// Geçerli olması gereken bir programı üç yoldan sınar; uyuşmazlığı ya da null döndürür.
export function programıSına(kaynak, iç, sonuç = {}) {
  const fark = derleyicileriKarşılaştır(kaynak, iç, sonuç);
  if (fark) return fark;
  const y = sonuç.yorum = yorumla(kaynak), { ilk } = sonuç;
  if (y.sınır) return null;
  if (y.hata && ilk.hata) return null;
  if (y.hata) return `yorumlayıcı reddetti, derleyici kabul etti: ${y.hata}`;
  if (ilk.hata) return `derleyici reddetti, yorumlayıcı kabul etti: ${hataMetni(ilk.hata)}`;
  const m = sonuç.makine = yürüt(ilk);
  if (!m.bitti) return 'makine durmadı';
  if (m.çıktı !== y.çıktı) { const i = farkYeri(m.çıktı, y.çıktı); return `çıktılar ayrı (${i}. harf): yorumlayıcı …${JSON.stringify(y.çıktı.slice(Math.max(0, i - 20), i + 20))} makine …${JSON.stringify(m.çıktı.slice(Math.max(0, i - 20), i + 20))}`; }
  return null;
}

// Programı bu kez, işlerinin adları başka işlerce kapılmış bir sistemin üstüne derler. Okurun işleri
// hep kendi yerine geçmeli, çıktı değişmemelidir. (Değer olarak anılanlar dışarıda bırakılır:
// tanımından önce değer olarak anılan ad, sistemdeki işin adresidir.)
export function katmanlıSına(kaynak, iç, sonuç) {
  const üst = kaynak.slice(KÜTÜK.length), adlar = [...üst.matchAll(/^iş ([^(]+)\((.*?)\)/gm)].filter(([, ad]) => !new RegExp(`= ${ad}$`, 'm').test(üst));
  const alt = KÜTÜK + adlar.map(([, ad, d], i) => `iş ${ad}(${i % 3 ? d : 'a, b, c, d, e'}): yaz "yanlış iş"; dön 0\n`).join('');
  const s = {}, fark = derleyicileriKarşılaştır(üst, iç, s, alt);
  if (fark) return `katmanlı: ${fark}`;
  if (s.ilk.hata) return `katmanlı derlenmedi: ${hataMetni(s.ilk.hata)}`;
  const m = yürüt(s.ilk);
  return m.çıktı === sonuç.makine.çıktı ? null : `katmanlı çıktı ayrı: ${JSON.stringify(m.çıktı.slice(0, 80))}`;
}

// Hatayı gösteren en kısa programı arar: önce satır öbeklerini, sonra sözcükleri atarak küçültür.
export function küçült(kaynak, kötüMü, süre = 60000) {
  const son = performance.now() + süre;
  for (const böl of [/(?<=\n)/, /(?<=[ ;:,()[\]{}"+*&|<>=-])|(?=[ ;:,()[\]{}"+*&|<>=-])/]) {
    let p = kaynak.split(böl);
    for (let n = Math.ceil(p.length / 2); n >= 1; n = n === 1 && p.küçüldü ? 1 : n >> 1) {
      p.küçüldü = false;
      for (let i = 0; i < p.length && performance.now() < son;) {
        const aday = [...p.slice(0, i), ...p.slice(i + n)];
        if (kötüMü(aday.join(''))) { aday.küçüldü = true; p = aday; } else i += n;
      }
    }
    kaynak = p.join('');
  }
  return kaynak;
}

// Uyuşmazlığın türü: küçültürken başka bir hataya kaymamak için
const tür = (fark) => fark && fark.replace(/[(:;].*/s, '').replace(/[0-9].*/, '');

if (process.argv[1]?.endsWith('derleyici-bulanik.mjs')) {
  const bozuk = process.argv.includes('--boz'), [a, b] = process.argv.slice(2).filter((x) => x !== '--boz');
  const üret = (i) => { const ü = new Üretici(i), k = ü.program(); return bozuk ? boz(k.slice(ü.rast(2) * KÜTÜK.length), ü) : k; };
  if (a === '--göster') console.log(üret(+b));
  else {
    const iç = new İçDerleyici(), n = +(a ?? 1000), ilk = +(b ?? 1), t = performance.now(), hatalar = new Map();
    let kötü = 0, geçerli = 0, sınır = 0;
    for (let i = ilk; i < ilk + n; i++) {
      const kaynak = üret(i), sonuç = {};
      const sına = bozuk ? (k, iç, sonuç) => derleyicileriKarşılaştır(k, iç, sonuç, i % 4 ? null : ALT) : programıSına;
      let fark = sına(kaynak, iç, sonuç);
      if (!fark && !bozuk && sonuç.makine && i % 3 === 0) fark = katmanlıSına(kaynak, iç, sonuç);
      if (sonuç.yorum?.çıktı !== undefined) geçerli++;
      if (sonuç.yorum?.sınır) sınır++;
      const ileti = sonuç.ilk?.hata?.ileti.replace(/^"[^"]*" /, '"…" ') ?? 'hata yok';
      hatalar.set(ileti, (hatalar.get(ileti) ?? 0) + 1);
      if (fark) {
        if (++kötü > 10) continue;
        const önek = kaynak.startsWith(KÜTÜK) ? KÜTÜK : '', kısa = küçült(kaynak.slice(önek.length), (k) => { try { return tür(sına(önek + k, iç)) === tür(fark); } catch { return false; } });
        console.log(`tohum ${i}: ${fark}\n${kısa.replace(/^/gm, '    ')}\n    → ${sına(önek + kısa, iç)}`);
      } else if (!bozuk && sonuç.ilk.hata) console.log(`tohum ${i}: üretici bozuk program üretti: ${hataMetni(sonuç.ilk.hata)}`);
    }
    if (bozuk) for (const [h, k] of [...hatalar].sort((a, b) => b[1] - a[1])) console.log(`${String(k).padStart(7)}  ${h}`);
    console.log(`${n} program, ${geçerli} yorumlandı, ${sınır} çok uzun, ${kötü} uyuşmazlık, ${((performance.now() - t) / 1000).toFixed(1)} s`);
    process.exit(kötü ? 1 : 0);
  }
}
