// Röntgen: bir noktanın taşıdığı söylenen harfler, gerçekten o noktanın taşıdığı harfler mi?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sistemiDerle } from '../araclar/ortak.mjs';
import { görüntü } from '../araclar/yap.mjs';
import { kâğıtBiçimi } from '../okuyucu/araclar/bas.mjs';
import { yaprakla } from '../js/yaprak-yaz.js';
import { filmÇek, bak, bayt, çevre, dosyanınYeri, dosyaBul } from '../js/rontgen.js';

const biçim = kâğıtBiçimi(), sistem = sistemiDerle({ sessiz: true }), g = new Uint8Array(görüntü(sistem)), film = filmÇek(g, biçim);
// Her sınamada aynı "rastgele" gözeler
let tohum = 1;
const rasgele = (n) => { tohum = Math.imul(tohum, 1103515245) + 12345 & 0x7fffffff; return (tohum >> 8) % n; };

test('film, kâğıttaki bütün kaynağı harfi harfine çıkarır', () => {
  assert.ok(film.metin.endsWith(sistem.metin + '\0') || film.metin.includes(sistem.metin), 'kaynak filmde yok');
  assert.ok(film.bitler.every((b, i) => !i || b >= film.bitler[i - 1]), 'basamaklar geri gidiyor');
  assert.equal(film.modelinBitleri[0], 0);
  assert.ok(film.modelinBitleri.at(-1) <= film.bitler[0]);
});

test('göze ile bayt: görüntüde değişen bayt, yalnız söylenen gözeleri değiştirir', () => {
  for (let i = 0; i < 12; i++) {
    const adres = rasgele(g.length), no = Math.floor(adres / film.yük), j = adres % film.yük, başka = g.slice();
    assert.equal(bayt(film, no, j), g[adres]);
    başka[adres] ^= 255;
    const [eski, yeni] = [g, başka].map((v) => yaprakla(v, biçim)[no].gozeler);
    const { S, T, k, B } = film;
    for (let y = 0; y < T; y++) for (let x = 0; x < S; x++) {
      if (eski[y * S + x] === yeni[y * S + x]) continue;
      const b = bak(film, no, x, y);
      // Bozulan baytın kendisi, öbeğinin onarım baytları ve sağlamayı taşıyan künye
      assert.ok(b.tür === 'künye' || (b.öbek === j % B && (b.bayt === j || b.yeri >= k)), `${no} ${x} ${y}: ${b.tür}`);
    }
  }
});

test('bayt ile harf: bozulan bir baytın öncesindeki harfler değişmez, kendi harfleri değişir', () => {
  for (let i = 0; i < 6; i++) {
    const adres = film.akış + 100 + rasgele(g.length - film.akış - 200), b = bak(film, Math.floor(adres / film.yük), ...gözesi(adres));
    assert.equal(b.adres, adres);
    if (b.tür !== 'kaynak' || b.harf >= film.metin.length) continue;       // kaynaktan önce derleyicinin verisi gelir
    const bozuk = g.slice(), basamak = (adres - film.akış) * 8;
    bozuk[adres] ^= 128;                                        // baytın en değerli basamağı
    const öteki = filmÇek(bozuk, biçim).metin;
    let ilk = 0;
    while (öteki[ilk] === film.metin[ilk]) ilk++;
    // Değişen sayı en geç o basamak harcanınca başka bir harfe düşer. Dilimin tam kıyısındaysa
    // birkaç basamak önce de düşebilir; her basamak geride bunun olasılığı yarıya iner.
    assert.ok(film.bitler[ilk] <= basamak + 1.1 && film.bitler[ilk + 1] >= basamak - 12, `${adres}: harfler ${b.harf}…${b.son}, ilk değişen ${ilk}`);
  }
});

function gözesi(adres) {
  const yer = film.govdeYeri[(adres % film.yük) * 8];
  return [yer % film.S, Math.floor(yer / film.S)];
}

test('dosyalar kâğıtta sırayla, aralarında boşluk kalmadan durur', () => {
  let son = null;
  for (const f of film.dosyalar) {
    const yerler = dosyanınYeri(film, f), baş = yerler[0].no * film.yük + yerler[0].baş;
    if (son !== null) assert.ok(Math.abs(baş - son) <= 1, `${f.ad}: ${son} yerine ${baş}`);
    son = yerler.at(-1).no * film.yük + yerler.at(-1).son;
    assert.equal(dosyaBul(film, f.metin), f);
  }
});

test('çevre: satır numarası, dosyadaki satırın numarasıdır', () => {
  const metinler = new Map(film.dosyalar.map((f) => [f.ad, film.metin.slice(f.baş, f.son).split('\n')]));
  for (let i = 0; i < 200; i++) {
    const adres = film.akış + rasgele(g.length - film.akış), b = bak(film, Math.floor(adres / film.yük), ...gözesi(adres)), ç = çevre(film, b);
    if (b.tür !== 'kaynak' || film.metin[b.harf] === '\0') continue;       // arşivin son baytı satır değil
    ç.satırlar.forEach((s, n) => assert.equal(s.metin, metinler.get(ç.ad)[ç.no + n], `${ç.ad} ${ç.no + n}`));
    assert.ok(ç.satırlar.some((s) => b.harf >= s.yer && b.harf <= s.yer + s.metin.length), 'seçilen harf gösterilen satırlarda yok');
  }
});
