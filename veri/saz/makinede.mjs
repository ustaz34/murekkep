// Sazı makinenin içinde çalar: kaynak/saz.kalem bir kez derlenir, sonra içindeki her iş buradan
// çağrılabilir. dinlet, resim, sina ve testler/sazende.test.mjs bunu kullanır.
//
//   const saz = new Saz();
//   saz.çağır('saz_kur', 3, 1, 0);      // makam, tohum, çalgı
//   saz.çal(22050);                     // bir saniyelik ses: Int32Array, −32767 … 32767
//   saz.oku('Taksim');                  // bir genel değişken: taksim sürüyorsa 1

import { join } from 'node:path';
import { KÖK, birleştir, derleYaDaHata } from '../../araclar/ortak.mjs';
import { Makine, BÜTÇE, DURDU } from '../../js/makine.js';
import { metne } from '../../js/harfler.js';

export const ÖRNEKLEME = 22050, ÇALGILAR = ['tanbur', 'ud'];
const DOSYALAR = ['cekirdek', 'sayilar', 'ses', 'saz'];

// Her karede bir iş bekler, yapar, sonucunu bırakır.
const SÜRÜCÜ = `#: sürücü
Soru = yer(32)
Ses = yer(4096)
döngü
    aygıt(1, 0)
    f = Soru[0]
    Soru[0] = f(Soru[1], Soru[2], Soru[3])
`;

export class Saz {
  constructor() {
    const kaynak = birleştir(DOSYALAR.map((ad) => ({ ad, yol: join(KÖK, 'kaynak', ad + '.kalem') })));
    const { derleyici, giriş } = derleYaDaHata(kaynak + SÜRÜCÜ);
    this.adlar = derleyici.simgeler;
    this.makine = new Makine();
    this.makine.bayt.set(derleyici.bellek.subarray(0, this.makine.bayt.length));
    this.makine.pc = giriş;
    this.#yürüt();
    this.makamlar = Array.from({ length: 10 }, (_, i) => this.metin(this.dizi('Makamlar', 100)[i * 10]));
  }

  #yürüt() {
    const m = this.makine;
    let durum;
    do durum = m.yürüt(1e7); while (durum === BÜTÇE);
    if (durum === DURDU) throw new Error('makine durdu');
  }

  // Kalem'deki bir işi çağırır, döndürdüğünü verir; kaç komut sürdüğü "komut"ta kalır.
  çağır(ad, ...değerler) {
    const m = this.makine, baş = m.sayaç, soru = this.oku('Soru') >> 2;
    m.sözcük.set([this.sabit(ad), ...değerler], soru);
    m.yanıtla(0);
    this.#yürüt();
    this.komut = m.sayaç - baş;
    return m.sözcük[soru];
  }

  çal(n) {
    const ses = new Int32Array(n), yer = this.oku('Ses');
    let komut = 0;
    for (let i = 0; i < n; i += 1024) {
      const kaç = Math.min(1024, n - i);
      this.çağır('saz_doldur', yer, kaç);
      ses.set(this.makine.sözcük.subarray(yer >> 2, (yer >> 2) + kaç), i);
      komut += this.komut;
    }
    this.komut = komut;
    return ses;
  }

  // Bir taksimi baştan sona çalar.
  taksim(makam, tohum, çalgı) {
    this.çağır('saz_kur', makam, tohum, çalgı);
    const parçalar = [];
    while (this.oku('Taksim')) parçalar.push(this.çal(1024));
    const ses = new Int32Array(parçalar.length * 1024);
    parçalar.forEach((p, i) => ses.set(p, i * 1024));
    return ses;
  }

  // Bir taksimi 36'şar örnekle çalar; her adımda o anı, sesini ve o an vurulan telleri verir.
  *adımla(makam, tohum, çalgı) {
    this.çağır('saz_kur', makam, tohum, çalgı);
    const yaş = [0, 0, 0, 0];                        // son vuruştan bu yana
    for (let n = 0; this.oku('Taksim'); n += 36) {
      const ses = this.çal(36), önceki = [...yaş];
      yaş.forEach((_, t) => { yaş[t] = this.tel('T_VUR', t); });
      yield { an: n / ÖRNEKLEME, ses, vurulan: [0, 1, 2, 3].filter((t) => yaş[t] < önceki[t]) };
    }
  }

  oku(ad) { return this.makine.sözcük[this.sabit(ad)]; }
  yaz(ad, değer) { this.makine.sözcük[this.sabit(ad)] = değer; }
  sabit(ad) { return this.adlar.get(ad).değer; }      // sabitin değeri, genel değişkenin, işin yeri

  // Adı verilen göstergenin gösterdiği yerden n sözcük; ilk, eksi de olabilir.
  dizi(ad, n, ilk = 0) {
    const yer = (this.oku(ad) >> 2) + ilk;
    return this.makine.sözcük.subarray(yer, yer + n);
  }

  // Bir telin alanı: tel('T_CAN', 0), ezginin ne kadar çınladığı. Dem telleri 1, 2, 3'tür.
  tel(alan, t) { return this.dizi('Teller', 1, t * this.sabit('TEL_BOYU') / 4 + this.sabit(alan))[0]; }

  metin(yer) { const b = this.makine.bayt; return metne(b.subarray(yer, b.indexOf(0, yer))); }
}

// "Uşşak" → "ussak": dosya adları ve komut satırı için
const ŞAPKALI = 'çğıöşüâîû', SADE = 'cgiosuaiu';
export const yalın = (s) => (
  s.toLocaleLowerCase('tr').replace(/[^a-z]/g, (h) => SADE[ŞAPKALI.indexOf(h)] ?? h));

export const istenenMakam = (saz, ad = '') => saz.makamlar.findIndex((m) => yalın(m) === yalın(ad));
