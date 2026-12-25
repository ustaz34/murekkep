// Meddah: beyni kâğıdın arkasından gelir; makinede söylediği şiir, ilk örneğinin (veri/sair/sair.mjs)
// aynı numarayla yazdığının harfi harfine aynısı mı?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, sıra, sistemiDerle, Başsız } from '../araclar/ortak.mjs';
import { bayta, metne } from '../js/harfler.js';
import { yukle, siir } from '../veri/sair/sair.mjs';

const beyin = new Uint8Array(readFileSync(join(KÖK, 'veri/sair/sair.bin'))), örnek = yukle(beyin);
const BİÇİMLER = ['mani', 'kosma', 'semai', 'ilahi'], DİZE = 312;          // DİZE: kaynak/meddah.kalem
const DÜĞMELER = ['Mani', 'Koşma', 'Semai', 'İlahi', 'Ayak ver', 'Bir daha', 'Sakla', 'Cönk'];

// Ek yaprağın içindeki: ad, eksi boy (sıkıştırılmamış demektir), dosyanın kendisi
function paket(ad, veri) {
  const p = Buffer.alloc(28 + veri.length);
  p.set(bayta(ad)); p.writeInt32LE(-veri.length, 24); p.set(veri, 28);
  return new Uint8Array(p);
}

function meddahıAç(taranacak) {
  const çekirdekte = sıra().çekirdek.map(({ yol }) => yol);
  const ek = ['kaynak/katip', 'kaynak/okuma', 'veri/gravur/gravur', 'kaynak/matbaa', 'kaynak/hattat', 'kaynak/meddah']
    .map((y) => join(KÖK, y + '.kalem')).filter((y) => !çekirdekte.includes(y));
  const d = sistemiDerle({ sessiz: true, ek, uygulama: 'meddah' }), b = new Başsız(d, { kareMs: 100 });
  b.taranacak.push(...taranacak);
  b.kareYürüt();
  b.komutlar.length = 0;                                 // sistemin açılışı bütçeye girmez
  const { bayt, sözcük } = b.makine;
  const genel = (ad) => sözcük[d.derleyici.simgeler.get(ad).değer];
  const metin = (p) => metne(bayt.subarray(p, bayt.indexOf(0, p)));
  const o = {
    b, genel,
    bekle(koşul) { for (let n = 0; !koşul(); n++) { assert.ok(n < 4000, 'takıldı'); b.kareYürüt(); } },
    düğmesiHazır: () => bayt[0xC0000 + 466 * 48 + 22] === 255,       // beynini isteyen düğmenin üst kenarı
    düğme(ad) { const i = DÜĞMELER.indexOf(ad); b.senaryo(`dokun ${52 + i % 4 * 85} ${467 + (i >> 2) * 27}; bekle 3`); },
    dizeler() {
      return [...metin(genel('Düzeni'))].map((_, i) => {
        let p = genel('Dizeler') + (i + 1) * DİZE - 1;
        while (bayt[p - 1]) p--;
        return metin(p);
      });
    },
    // Şiirin bitmesini bekler, ilk örneğin aynı numarayla yazdığıyla karşılaştırır.
    şiir(ayak) {
      o.bekle(() => genel('Aşama') === 1);
      o.bekle(() => genel('Aşama') === 2);
      const seçim = { bicim: BİÇİMLER[genel('Biçim')], tohum: genel('Şiir_no'), ayak }, ş = siir(örnek, seçim);
      assert.ok(ş.kitalar.length, `ilk örnek vazgeçti: ${JSON.stringify(seçim)}`);
      // Uygun söz bulamayan ilk örnek şiiri yarıda keser, makine bulana dek arar.
      const ilk = ş.kitalar.flat(), bu = o.dizeler();
      assert.deepEqual(bu.slice(0, ilk.length), ilk, JSON.stringify(seçim));
      return { ...seçim, dizeler: ş.metin.split(/\n+/) };
    },
    dosya(ad) {
      const s = Buffer.from(b.saklanan ?? []), i = s.indexOf(Buffer.from([...bayta(ad), 0]));
      return i < 0 ? null : s.subarray(i + 24, i + 24 + s.readInt32LE(i - 4));
    },
  };
  return o;
}

test('beynini kâğıdın arkasında bulur, numarası verilen şiiri söyler, saklar', () => {
  const o = meddahıAç([paket('kedi', new Uint8Array(500)), paket('şair', beyin)]), { b } = o;
  o.bekle(o.düğmesiHazır);
  b.senaryo('tuş sekme; tuş giriş; bekle 5');            // yanlış yaprak: "Bu kimin?"
  o.bekle(o.düğmesiHazır);
  assert.equal(o.dosya('şair'), null);
  b.senaryo('tuş sekme; tuş giriş');
  const ilk = o.şiir();
  assert.deepEqual([ilk.bicim, ilk.tohum], ['mani', 1206]);
  assert.ok(Buffer.from(o.dosya('şair')).equals(Buffer.from(beyin)));

  o.düğme('Ayak ver');
  b.senaryo('yaz Zeynep; tuş giriş');                    // büyük harf küçülür
  const adlı = o.şiir('zeynep');
  assert.match(adlı.dizeler[0], / zeynep$/);
  o.düğme('Sakla');
  assert.equal(metne(o.dosya('şiirler')),
    ['= Cönk', 'Sakladığın şiirler:', '= Zeynep', `*Mani ${adlı.tohum}*`, '*', ...adlı.dizeler].join('\n\n'));
  o.düğme('Cönk');
  b.senaryo('bekle 20; tuş çık; bekle 2');               // cönkten sayfasına döner
  assert.equal(o.genel('Aşama'), 3);

  o.düğme('Koşma');
  o.şiir('zeynep');
  o.düğme('Semai');
  o.düğme('Ayak ver');
  b.senaryo('tuş sil; '.repeat(6) + 'yaz 34; tuş giriş');
  assert.equal(o.şiir().tohum, 34);
  o.düğme('İlahi');
  o.şiir();
  // Beynin yaprağının sayfaya serildiği tek kare dışında hiçbir kare 1,5 milyon komutu aşmaz.
  const ağır = b.komutlar.filter((n) => n > 1.5e6);
  assert.ok(ağır.length === 1 && ağır[0] < 8e6, `ağır kareler: ${ağır}`);
});

test('dar ayaktan vazgeçer', () => {
  const o = meddahıAç([paket('şair', beyin)]), ayak = () => o.b.makine.bayt[o.genel('Ayak') + 1];
  o.bekle(o.düğmesiHazır);
  o.b.senaryo('dokun 180 477; bekle 60');
  // Bunlara kafiye bulmak zordur; üçünden birinde olsun pes edip kendi kafiyesiyle söylemeli.
  for (const söz of ['şiir', 'dua', 'yol']) {
    o.düğme('Ayak ver');
    o.b.senaryo('tuş sil; '.repeat(4) + `yaz ${söz}; tuş giriş`);
    o.bekle(() => o.genel('Aşama') === 1);
    assert.ok(ayak());
    o.bekle(() => o.genel('Aşama') === 2);
    assert.ok(o.dizeler().every((d) => d.length > 10), o.dizeler().join('/'));
    if (!ayak()) return;
  }
  assert.fail('hiçbirinden vazgeçmedi');
});
