// Hattatın sınamaları:  node --test veri/hat/hat.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hatYukle, hatCiz, hatOlc, hatUcu, kodla, carp16 } from './hat.mjs';
import { ac, kapat, HAT_TXT } from './cevir.mjs';

const metin = readFileSync(HAT_TXT, 'utf8');
hatYukle(metin);

const SUSLER = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => String.fromCharCode(k));
const HARFLER = [...'abcçdefgğhıijklmnoöprsştuüvyzqwxâîûABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZQWXÂÎÛ0123456789.,:;!?\'"-—…()~', ...SUSLER];

const tuvalAc = (en, boy) => ({ en, boy, satir: (en + 7) >> 3, veri: new Uint8Array(((en + 7) >> 3) * boy) });
const dolu = (t, x, y) => t.veri[y * t.satir + (x >> 3)] >> (x & 7) & 1;

// Açık biçimdeki hat.txt'ten okunan iskeletler
const iskelet = new Map(ac(metin).split('\n').filter((s) => s && s[0] !== '#').map((s) => {
  const [, ad, en, govde] = /^(\^\d|.) (\d+) :(.*)$/u.exec(s);
  return [ad[1] ? String.fromCharCode(+ad[1]) : ad, { en: +en, cizgiler: govde.split('/').map((c) => c.trim()).filter(Boolean) }];
}));

// Bir harfin kaleminin izlediği yol, sık noktalarla: [[x, y], ...] çizgileri (ızgara birimi)
function* yollar(ad, dx = 0, dy = 0) {
  for (const c of iskelet.get(ad).cizgiler) {
    const parcalar = c.split(' ');
    if (c[0] === '&') {
      const [x, y] = parcalar[1].split(',').map(Number);
      yield* yollar(c[1], dx + x, dy + y);
      continue;
    }
    const p = parcalar.map((q) => q.split(',').map(Number)).map(([x, y]) => [x + dx + (y + dy) * 9 / 64, y + dy]);
    const orta = ([ax, ay], [bx, by]) => [(ax + bx) / 2, (ay + by) / 2];
    if (p.length === 2) p.splice(1, 0, orta(p[0], p[1]));
    const yol = [];
    let a = p[0];
    for (let i = 1; i < p.length - 1; i++) {
      const b = p[i], son = i === p.length - 2 ? p[i + 1] : orta(p[i], p[i + 1]), n = 600;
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

// Kayan noktalı, bambaşka bir yolla: her nokta için, ucun yol boyunca ona en çok ne kadar
// yaklaştığına bakılır. Boyanan ve boyanmayan noktalar ucun sınırına en çok PAY kadar yanılabilir.
test('boyanan yer, ucun geçtiği yerdir', () => {
  const PAY = 0.13, A = 40 * Math.PI / 180, B = 400;
  for (const boyut of [14, 32, 60]) for (const h of HARFLER) {
    const t = tuvalAc(B, B);
    hatCiz(t, h, 120, 230, boyut);
    const w = hatUcu(boyut) / 256, k = Math.max(1, Math.floor((Math.round(boyut / 7) + 2) / 5)), d = k * Math.cos(A);
    const enY = w * Math.sin(A) + d * Math.cos(A), enX = w * Math.cos(A) + d * Math.sin(A), olcek = (boyut - enY) / 24;
    const ox = Math.floor(120 + enX / 2 + 0.5), oy = 230 - enY / 2;
    const uzak = new Float64Array(B * B).fill(9);
    for (const yol of yollar(h)) for (const [gx, gy] of yol) {
      const x = ox + gx * olcek, y = oy - gy * olcek;
      for (let j = Math.floor(y - enY / 2) - 1; j <= y + enY / 2 + 1; j++) for (let i = Math.floor(x - enX / 2) - 1; i <= x + enX / 2 + 1; i++) {
        const dx = i + 0.5 - x, dy = y - j - 0.5;
        const m = Math.max(Math.abs(dx * Math.cos(A) + dy * Math.sin(A)) - w / 2, Math.abs(dy * Math.cos(A) - dx * Math.sin(A)) - d / 2);
        if (m < uzak[j * B + i]) uzak[j * B + i] = m;
      }
    }
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      const m = uzak[y * B + x];
      assert.ok(dolu(t, x, y) ? m < PAY : m > -PAY, `${JSON.stringify(h)} ${boyut}: (${x}, ${y}) ${m.toFixed(3)}`);
    }
  }
});

test('düz inişler her boyda tam boyut/7 nokta kalındır', () => {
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

test('kare kare yazmakla bir çırpıda yazmak aynıdır; kalem hep mürekkebin üstündedir', () => {
  const YAZI = 'Mürekkep, İçindekiler!', tam = tuvalAc(500, 120);
  const { sure, en } = hatCiz(tam, YAZI, 20, 80, 30);
  assert.deepEqual(hatOlc(YAZI, 30), { ...hatOlc(YAZI, 30), sure, en });
  for (const adim of [1, 7, 33, 400]) {
    const t = tuvalAc(500, 120);
    let s = 0, o;
    do {
      o = hatCiz(t, YAZI, 20, 80, 30, 0, 0, s + adim, s);
      s += adim;
      if (!o.hava && o.sure > 40) assert.ok(dolu(t, o.x, o.y) || dolu(t, o.x, o.y - 1) || dolu(t, o.x - 1, o.y), `süre ${s}: kalem (${o.x}, ${o.y})`);
    } while (!o.bitti);
    assert.deepEqual(t.veri, tam.veri, `adım ${adim}`);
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

// Makinede çalışan kaynak/hat.kalem ile karşılaştırma: sistem derlenir, sorular belleğe konur,
// ekran geri okunur.
const ORTAK = new URL('../../araclar/ortak.mjs', import.meta.url), KALEM = new URL('../../kaynak/hat.kalem', import.meta.url);
test('makinedeki hattat nokta nokta aynı yazar', { skip: !existsSync(ORTAK) || !existsSync(KALEM) }, async () => {
  const { sistemiDerle, Başsız } = await import(ORTAK);
  const dizin = mkdtempSync(join(tmpdir(), 'hat-')), SORU = 0x3f0000, EKRAN = 0x0c0000;
  let m;
  try {
    writeFileSync(join(dizin, 'hatsina.kalem'), `iş hatsina()
    hat_kur(dosya("hat")[D_METİN])
    s = ${SORU}
    döngü
        doldur(EKRAN, 0, EKRAN_BOYU)
        ton(64)
        s[5] = hat_yaz(s + 64, s[0], s[1], s[2], s[3], s[4])
        s[6] = Kalem_x; s[7] = Kalem_y; s[8] = Hat_eni
        aygıt(1, EKRAN)
`);
    m = new Başsız(sistemiDerle({ ek: [join(dizin, 'hatsina.kalem')], uygulama: 'hatsina', sessiz: true }));
  } finally { rmSync(dizin, { recursive: true }); }
  const { bayt, sözcük } = m.makine;
  m.kareYürüt();
  const kiyasla = (yazi, x, y, boyut, once, ilerleme) => {
    sözcük.set([x, y, boyut, once, ilerleme], SORU >> 2);
    bayt.fill(0, SORU + 64, SORU + 256);
    bayt.set(kodla(yazi), SORU + 64);
    m.kareYürüt();
    const t = tuvalAc(384, 512), o = hatCiz({ ...t, en: 360 }, yazi, x, y, boyut, 0, 0, ilerleme, once);
    assert.deepEqual([...sözcük.subarray((SORU >> 2) + 5, (SORU >> 2) + 9)].map((v, i) => (i % 3 ? v >> 8 : v)), [+o.bitti, o.x, o.y, o.en]);
    assert.ok(Buffer.from(bayt.subarray(EKRAN, EKRAN + 24576)).equals(Buffer.from(t.veri)), `${JSON.stringify(yazi)} ${boyut} ${once}..${ilerleme}`);
  };
  for (const boyut of [9, 14, 26, 44, 100]) for (const h of HARFLER) kiyasla(h, 120, 260, boyut, 0, 0x7fffff);
  for (let s = 0; s < 2400; s += 37) kiyasla('Mürekkep', 20, 200, 44, s, s + 37);
});
