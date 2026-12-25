// Röntgen: kâğıttaki bir noktanın altında ne yatıyor?
//
// Kâğıttaki sayı açılırken her harfin hangi baytlardan çıktığı bir yere yazılır. Böylece kâğıdın
// herhangi bir noktasından, taşıdığı kaynak satırına kadar geri gidilebilir. Noktalar yazı gibi
// soldan sağa, yukarıdan aşağıya dizilidir: bir sıra göze, aşağı yukarı altı satır kaynaktır.
import { izgara, kapasite } from '/home/user/murekkep/js/yaprak-yaz.js';
import { metne } from './harfler.js';
import { aç } from './sikistir.js';

export class Röntgen {
  // görüntü: kâğıttaki baytlar; biçim: { m, n, p }. Bir iki saniye sürer.
  constructor(görüntü, { m, n, p }) {
    Object.assign(this, { m, n, boy: görüntü.length, yük: kapasite(m, n, p).yuk });
    const { S, T, harita, govdeYeri } = izgara(m, n);
    this.sıra = new Int32Array(S * T).fill(-1);              // göze → gövdenin kaçıncı biti
    govdeYeri.forEach((yer, i) => { this.sıra[yer] = i; });
    Object.assign(this, { S, T, harita });
    // Baştaki sözcükler: kaynak/tohum.kalem
    const g = new DataView(görüntü.buffer, görüntü.byteOffset), söz = (i) => g.getInt32(i * 4, true);
    this.akış = söz(9);
    const parçalar = [{ boy: söz(5) - söz(4) }, { boy: söz(6) - 0x38000, kod: true }], veri = 0x200000 - söz(4);
    // baş[b]: akışın b. baytı okunurken açılmakta olan harf
    this.baş = new Int32Array(görüntü.length - this.akış + 2).fill(-1);
    let taban = 0;
    const [yazı] = aç(görüntü.subarray(this.akış), parçalar, (parça, harf, yer) => {
      if (parça) taban = parçalar[0].boy;
      if (this.baş[yer] < 0) this.baş[yer] = taban + harf;
    });
    for (let i = this.baş.length - 1, son = taban + parçalar[1].boy; i >= 0; i--) if (this.baş[i] < 0) this.baş[i] = son; else son = this.baş[i];
    this.yazı = metne(yazı);
    this.veri = veri;
    // Dosyaların başladığı yerler
    this.dosyalar = [];
    for (const e of this.yazı.matchAll(/(?<=^|\n|\0)#: ([^\n]+)\n/g)) if (e.index >= veri) this.dosyalar.push({ ad: e[1], yer: e.index + e[0].length });
  }

  // no. yaprağın (x, y) gözesinden başlayan "adet" gözenin taşıdığı şey
  bak(no, x, y, adet = 1) {
    if (x < 0 || y < 0 || x >= this.S || y >= this.T) return { tür: 'boş' };
    const tür = this.harita[y * this.S + x];
    if (tür) return { tür: 'işaret' };
    if (no > 2) return { tür: 'eşlik' };
    const i = this.sıra[y * this.S + x];
    if (i < 0) return { tür: 'künye' };
    if (i >> 3 >= this.yük) return { tür: 'onarım' };
    const a = no * this.yük + (i >> 3), b = Math.min(no * this.yük + this.yük, a + Math.max(1, adet >> 3));
    if (a >= this.boy) return { tür: 'boş' };
    if (a < this.akış) return { tür: 'tohum', bayt: a };
    return this.harfler(this.baş[a - this.akış + 1], this.baş[Math.min(b - this.akış + 1, this.baş.length - 1)]);
  }

  // Kaynağın [a, b) harflerini, dosyası ve satırıyla
  harfler(a, b) {
    if (a >= this.yazı.length) return { tür: 'derleyici', yer: a - this.yazı.length };
    if (a < this.veri) return { tür: 'derleyici', yer: a };
    b = Math.max(a + 1, Math.min(b, this.yazı.length));
    let d = null;
    for (const f of this.dosyalar) if (f.yer <= a) d = f; else break;
    if (!d) return { tür: 'kaynak', dosya: '', satır: 0, önce: '', harfler: this.yazı.slice(a, b), sonra: '' };
    const öncesi = this.yazı.slice(d.yer, a), satır = öncesi.split('\n').length, satırBaşı = this.yazı.lastIndexOf('\n', a - 1) + 1;
    let son = this.yazı.indexOf('\n', b - 1); if (son < 0) son = this.yazı.length;
    return { tür: 'kaynak', dosya: d.ad, satır, önce: this.yazı.slice(satırBaşı, a), harfler: this.yazı.slice(a, b), sonra: this.yazı.slice(b, Math.max(b, son)) };
  }
}
