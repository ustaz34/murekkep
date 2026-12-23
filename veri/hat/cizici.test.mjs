// Çizicinin sınamaları:  node --test veri/hat/cizici.test.mjs
// (Makinedeki hattatla karşılaştırma testler/hat.test.mjs dosyasındadır.)

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hatYukle, hatCiz, hatOlc, hatUcu, kodla, carp16 } from './hat.mjs';
import { ac, kapat, harfiOku, HAT_TXT } from './cevir.mjs';

const metin = readFileSync(HAT_TXT, 'utf8');
hatYukle(metin);

const SUSLER = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => String.fromCharCode(k));
const HARFLER = [...'abcçdefgğhıijklmnoöprsştuüvyzqwxâîûABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZQWXÂÎÛ0123456789.,:;!?\'"-—…()~', ...SUSLER];

const tuvalAc = (en, boy) => ({ en, boy, satir: (en + 7) >> 3, veri: new Uint8Array(((en + 7) >> 3) * boy) });
const dolu = (t, x, y) => t.veri[y * t.satir + (x >> 3)] >> (x & 7) & 1;
const say = (t, fark = null) => { // boyalı noktalar; "fark" verilirse yalnızca orada boyalı olmayanlar
  let n = 0;
  t.veri.forEach((b, i) => { for (b &= ~(fark?.veri[i] ?? 0); b; b &= b - 1) n++; });
  return n;
};

const iskelet = new Map(metin.split('\n').map(harfiOku).filter(Boolean).map((h) => [h.ad[1] ? String.fromCharCode(+h.ad[1]) : h.ad, h]));

// Bir harfin çizgileri, her eğri parçasında n + 1 noktayla: [[x, y], ...] (ızgara birimi)
function* yollar(ad, n, dx = 0, dy = 0) {
  const orta = ([ax, ay], [bx, by]) => [(ax + bx) / 2, (ay + by) / 2];
  for (const c of iskelet.get(ad).cizgiler) {
    if (c.parca) { yield* yollar(c.parca, n, dx + c.x, dy + c.y); continue; }
    const p = c.map(([x, y]) => [x + dx + (y + dy) * 9 / 64, y + dy]), yol = [];
    if (p.length === 2) p.splice(1, 0, orta(p[0], p[1]));
    let a = p[0];
    for (let i = 1; i < p.length - 1; i++) {
      const b = p[i], son = i === p.length - 2 ? p[i + 1] : orta(p[i], p[i + 1]);
      for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; yol.push([0, 1].map((j) => a[j] * u * u + 2 * b[j] * u * t + son[j] * t * t)); }
      a = son;
    }
    yield yol;
  }
}

test('carp16, 64 bitlik çarpımın üst yarısıdır', () => {
  const uclar = [0, 1, -1, 65535, 65536, -65536, 0x7fffffff, -0x80000000, 0x12345678, -0x12345678];
  let t = 1206;
  const rastgele = () => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return t; };
  const ciftler = uclar.flatMap((x) => uclar.map((y) => [x, y]));
  for (let i = 0; i < 20000; i++) ciftler.push([rastgele() >> (i % 20), rastgele() >> (i % 13)]);
  for (const [x, y] of ciftler) assert.equal(carp16(x, y), Number(BigInt.asIntN(32, BigInt(x) * BigInt(y) >> 16n)), `${x} · ${y}`);
});

test('bütün harfler var, dosya küçük, açılıp kapanınca aynı', () => {
  for (const h of HARFLER) assert.ok(iskelet.has(h), `${JSON.stringify(h)} yok`);
  assert.equal(kapat(ac(metin)), metin);
  assert.ok(kodla(metin).length < 3584, `${kodla(metin).length} bayt`);
});

test('yanlış taslak, satır numarasıyla geri çevrilir', () => {
  for (const [taslak, message] of [
    ['a 5 : 0,0', /^1\. satır: .* nokta olur, burada 1 var/],
    ['# açıklama\na 5 : 0,0 70,0', /^2\. satır: 70 yerine -16 ile 69 arası/],
    ['a 5 : 0,0 1', /^1\. satır: /],
    ['a 5 0,0 1,1', /^1\. satır: anlaşılmadı/],
    [`a 5 :${' 0,0'.repeat(65)}`, /burada 65 var/],
    ['b 5 : 0,0 1,1\na 5 : &c 0,0', /^2\. satır: .* c yok/],
    ['a 5 : &b 0,0\nb 5 : &a 0,0', /kendi kendinin parçası/],
    ['a 5 : 0,0 1,1\na 5 : 0,0 1,1', /^2\. satır: a ikinci kez/],
    ['ə 5 : 0,0 1,1', /Windows-1254/],
  ]) assert.throws(() => kapat(taslak), { message }, taslak);
  assert.equal(kapat(ac(metin).replaceAll('\n', '\r\n')), metin);          // satır sonları Windows'taki gibi de olabilir
});

// Kayan noktalı, bambaşka bir yolla: her nokta için, ucun yol boyunca ona en çok ne kadar
// yaklaştığına bakılır. Boyanan ve boyanmayan noktalar ucun sınırında en çok PAY kadar yanılabilir.
test('boyanan yer, ucun geçtiği yerdir', () => {
  const PAY = 0.06, C = Math.cos(40 * Math.PI / 180), S = Math.sin(40 * Math.PI / 180), B = 400;
  for (const boyut of [14, 32, 60]) for (const h of HARFLER) {
    if (boyut !== 32 && iskelet.get(h).cizgiler.some((c) => c.parca)) continue;       // parçalarını sınamak yeter
    const t = tuvalAc(B, B);
    hatCiz(t, h, 120, 230, boyut);
    const w = hatUcu(boyut) / 512, d = Math.max(1, Math.floor((Math.round(boyut / 7) + 2) / 5)) * C / 2;
    const uy = w * S + d * C, ux = w * C + d * S, olcek = (boyut - 2 * uy) / 24;
    const ox = Math.floor(120.5 + ux), oy = 230 - uy;
    const uzak = new Float64Array(B * B).fill(9);
    for (const yol of yollar(h, boyut * 7)) for (const [gx, gy] of yol) {
      const x = ox + gx * olcek - 0.5, y = oy - gy * olcek - 0.5;
      for (let j = Math.ceil(y - uy - 1); j <= y + uy + 1; j++) for (let i = Math.ceil(x - ux - 1); i <= x + ux + 1; i++) {
        const dx = i - x, dy = y - j, m = Math.max(Math.abs(dx * C + dy * S) - w, Math.abs(dy * C - dx * S) - d);
        if (m < uzak[j * B + i]) uzak[j * B + i] = m;
      }
    }
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      const m = uzak[y * B + x];
      if (dolu(t, x, y) ? m > PAY : m < -PAY) assert.fail(`${JSON.stringify(h)} ${boyut}: (${x}, ${y}) ${m.toFixed(3)}`);
    }
  }
});

test('düz inişler her boyda boyutun yedide biri kadar, tam sayıda nokta kalındır', () => {
  for (let boyut = 10; boyut <= 120; boyut++) {
    const t = tuvalAc(300, 300);
    hatCiz(t, 'ı', 100, 200, boyut);
    const iz = Math.max(2, Math.round(boyut / 7));
    for (let y = 200 - (boyut * 0.58 | 0); y < 200 - boyut * 0.42; y++) {
      let n = 0;
      for (let x = 0; x < 300; x++) n += dolu(t, x, y);
      assert.equal(n, iz, `boyut ${boyut}, satır ${200 - y}`);
    }
  }
});

// Yarıda kesilen parçanın ucu 1/256 noktaya yuvarlandığından sınırda tek tük nokta fazladan boyanır.
test('kare kare yazmakla bir çırpıda yazmak birdir; kalem hep mürekkebin üstündedir', () => {
  const YAZI = 'Mürekkep, İçindekiler!', tam = tuvalAc(560, 120);
  const { sure, en } = hatCiz(tam, YAZI, 20, 80, 30);
  assert.deepEqual(hatOlc(YAZI, 30), { ...hatOlc(YAZI, 30), sure, en });
  for (const adim of [1, 7, 33, 400]) {
    const t = tuvalAc(560, 120);
    let s = 0, o;
    do {
      o = hatCiz(t, YAZI, 20, 80, 30, 0, 0, s + adim, s);
      s += adim;
      if (!o.hava) assert.ok([-1, 0, 1].some((j) => dolu(tam, o.x, o.y + j)), `süre ${s}: kalem (${o.x}, ${o.y})`);
    } while (!o.bitti);
    assert.equal(say(tam, t), 0, `adım ${adim}: eksik nokta var`);
    assert.ok(say(t, tam) <= say(tam) / 400, `adım ${adim}: ${say(t, tam)} nokta fazla`);
    assert.ok(s >= sure && s < sure + 2 * adim + 2);
  }
});

test('kenardan taşan yazı kırpılır, başka yere bulaşmaz', () => {
  const genis = tuvalAc(600, 600), dar = tuvalAc(150, 90);
  for (const [x, y] of [[-40, 30], [60, 5], [100, 80], [10, 130], [-200, -50]]) {
    genis.veri.fill(0); dar.veri.fill(0);
    hatCiz(genis, 'Ağaç', 200 + x, 200 + y, 40);
    hatCiz(dar, 'Ağaç', x, y, 40);
    for (let j = 0; j < 90; j++) for (let i = 0; i < 152; i++) assert.equal(dolu(dar, i, j), i < 150 ? dolu(genis, 200 + i, 200 + j) : 0, `(${i}, ${j})`);
  }
});

test('eksi boyut yazıyı yarım tur döndürür', () => {
  const duz = tuvalAc(400, 200), donuk = tuvalAc(400, 200), ters = tuvalAc(400, 200);
  hatCiz(duz, 'Sıra sende', 40, 90, 24);
  hatCiz(donuk, 'Sıra sende', 360, 110, -24);
  for (let y = 0; y < 200; y++) for (let x = 0; x < 400; x++) if (dolu(donuk, 399 - x, 199 - y)) ters.veri[y * 50 + (x >> 3)] |= 1 << (x & 7);
  assert.ok(say(duz, ters) + say(ters, duz) < say(duz) / 50, 'dönük yazı aynı değil');       // sınırdaki yuvarlamalar
});
