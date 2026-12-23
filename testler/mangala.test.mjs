// Mangala'nın kuralı: makinede çalışan hamle_yap (kaynak/mangala.kalem), resmî talimatın 22. maddesinin
// aşağıdaki bağımsız yazımıyla rastgele konumlarda aynı sonucu veriyor mu? Kaynak: belgeler/kaynakca.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sistemiDerle, Başsız } from '../araclar/ortak.mjs';

const TUR = 200, N = 128, TAHTALAR = 0xC6000, EKRAN = 0xC0000;
const kaynak = readFileSync(new URL('../kaynak/mangala.kalem', import.meta.url), 'utf8');
const baş = kaynak.indexOf('iş boşaldı'), kural = kaynak.slice(baş, kaynak.indexOf('# ----', baş));

// k = { ben: altı kuyum, hazinem, o: rakibin altı kuyusu, hazinesi }; i, oynanan kuyu (0 .. 5).
function madde22({ ben, hazinem, o, hazinesi }, i) {
  ben = [...ben]; o = [...o];
  let avuç = ben[i], yer = i, boştu = false, yine = false;
  ben[i] = 0;
  if (avuç > 1) { ben[i] = 1; avuç--; }              // c, ç: ilk taş alındığı kuyuya; d: tek taş yandakine
  for (; avuç > 0; avuç--) {                         // e: sağa doğru; rakibin hazinesi atlanır
    yer = (yer + 1) % 13;                            // 0-5 kuyularım, 6 hazinem, 7-12 rakibin kuyuları
    if (yer < 6) { boştu = ben[yer] === 0; ben[yer]++; } else if (yer === 6) hazinem++; else o[yer - 7]++;
  }
  if (yer === 6) yine = true;                        // f/1: son taş hazineme düştü
  else if (yer < 6) {                                // f/2: son taş boş kuyuma düştü, karşısı dolu
    if (boştu && o[5 - yer]) { hazinem += o[5 - yer] + ben[yer]; o[5 - yer] = ben[yer] = 0; }
  } else if (o[yer - 7] % 2 === 0) { hazinem += o[yer - 7]; o[yer - 7] = 0; }   // f/3: çift yaptı
  const top = (d) => d.reduce((x, y) => x + y, 0);
  if (!top(ben)) { hazinem += top(o); o.fill(0); }   // ı: kalanlar, taşı biten oyuncunundur
  else if (!top(o)) { hazinesi += top(ben); ben.fill(0); }
  return { ben, hazinem, o, hazinesi, yine };
}

let tohum = 1;
const rast = (n) => { tohum = Math.imul(tohum, 1664525) + 1013904223 | 0; return (tohum >>> 8) % n; };
const dolu = (d) => d.some((x) => x);
const açılış = () => ({ ben: Array(6).fill(4), hazinem: 0, o: Array(6).fill(4), hazinesi: 0 });
let oyun = açılış();

// Konumların yarısı baştan oynanan oyunlardan, yarısı gelişigüzel dağıtılmış 48 taştan gelir.
function konum(sıra) {
  if (sıra & 1) {
    if (!dolu(oyun.ben) || !dolu(oyun.o)) oyun = açılış();
    const bu = oyun, olur = [0, 1, 2, 3, 4, 5].filter((i) => bu.ben[i]), s = madde22(bu, olur[rast(olur.length)]);
    oyun = s.yine ? s : { ben: s.o, hazinem: s.hazinesi, o: s.ben, hazinesi: s.hazinem };
    return bu;
  }
  for (;;) {
    const y = { ben: Array(6).fill(0), hazinem: 0, o: Array(6).fill(0), hazinesi: 0 }, az = 1 + rast(6);
    for (let i = 0; i < 48; i++) {
      const j = rast(4 + az * 2);
      if (j < az) y.ben[(j * 5 + az) % 6]++; else if (j < 2 * az) y.o[(j * 5 + 1) % 6]++;
      else if (j & 1) y.hazinem++; else y.hazinesi++;
    }
    if (dolu(y.ben) && dolu(y.o)) return y;
  }
}

test('mangala, resmî talimattaki gibi oynar', () => {
  const b = new Başsız(sistemiDerle({ sessiz: true, uygulama: 'sınama', ekMetin: kural + `
iş sınama()
    q = yer(64)
    döngü
        döngü a = 0 .. ${N}
            döngü i = 1 .. 7
                r = EKRAN + (a * 6 + i - 1) * 32
                eğer ${TAHTALAR}{a * 16 + i}
                    r{16} = hamle_yap(${TAHTALAR} + a * 16, i, q)
                    kopyala(r, q, 16)
        aygıt(1, EKRAN)
` }));
  let sayı = 0;
  for (let tur = 0; tur <= TUR; tur++) {
    const konumlar = Array.from({ length: N }, (_, sıra) => konum(sıra)), bayt = b.makine.bayt;
    konumlar.forEach((k, a) => bayt.set([0, ...k.ben, k.hazinem, 8, ...k.o, k.hazinesi], TAHTALAR + a * 16));
    b.kareYürüt();
    if (!tur) continue;                              // ilk karede sistem açılır
    konumlar.forEach((k, a) => k.ben.forEach((taş, i) => {
      if (!taş) return;
      const p = EKRAN + (a * 6 + i) * 32, s = madde22(k, i);
      const ben = [0, ...s.ben, s.hazinem], o = [8, ...s.o, s.hazinesi];
      assert.deepEqual([...bayt.subarray(p, p + 17)], [...s.yine ? [...ben, ...o] : [...o, ...ben], +s.yine],
        `${JSON.stringify(k)}, ${i + 1}. kuyu`);
      sayı++;
    }));
  }
  assert.ok(sayı > 90000, `yalnız ${sayı} hamle denendi`);
});
