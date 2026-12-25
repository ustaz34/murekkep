// Örnekleme: makinenin saniyede 22.050 örneklik sesini hoparlörün hızına çevirir.
//
// Aradaki değerler pencereli sinc süzgeciyle bulunur: çıkan her örnek, çevresindeki 24 örneğin
// ağırlıklı toplamıdır. Böylece ne cızırtı (ayna frekansları) eklenir ne de tizler boğulur.
// Aynı kod hem AudioWorklet'te hem de onun bulunmadığı tarayıcıda sayfanın içinde çalışır.

export const ÖRNEKLEME = 22050;
const UÇ = 24, FAZ = 128, HALKA = 1 << 16;

const SÜZGEÇ = new Float32Array((FAZ + 2) * UÇ);
for (let f = 0; f <= FAZ + 1; f++) {
  let toplam = 0;
  for (let i = 0; i < UÇ; i++) {
    const x = i - UÇ / 2 + 1 - f / FAZ, a = Math.PI * x * 0.94;
    const pencere = Math.abs(x) >= UÇ / 2 ? 0 : 0.42 + 0.5 * Math.cos(2 * Math.PI * x / UÇ) + 0.08 * Math.cos(4 * Math.PI * x / UÇ);
    toplam += SÜZGEÇ[f * UÇ + i] = (Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a) * pencere;
  }
  for (let i = 0; i < UÇ; i++) SÜZGEÇ[f * UÇ + i] /= toplam;
}

export class Çevirici {
  constructor(hız) {
    this.adım = ÖRNEKLEME / hız;
    this.halka = new Float32Array(HALKA);
    this.yazılan = 0;           // baştan beri gelen örnek
    this.yer = 0;               // baştan beri çalınan örnek (kesirli)
  }

  ekle(örnekler) {
    // Halkaya sığmayan ses atılır; makine zaten 0,1 saniyeden çok biriktirmez.
    const n = Math.min(örnekler.length, HALKA - UÇ - Math.ceil(this.yazılan - this.yer));
    for (let i = 0; i < n; i++) this.halka[this.yazılan++ & HALKA - 1] = örnekler[i];
  }

  boşalt() { this.yer = this.yazılan; }

  get çalınan() { return Math.min(this.yazılan, Math.floor(this.yer)); }

  doldur(çıkış) {
    const { halka, yazılan, adım } = this;
    let { yer } = this;
    for (let i = 0; i < çıkış.length; i++) {
      if (yer >= yazılan) { çıkış[i] = 0; continue; }
      const t = Math.floor(yer), f = (yer - t) * FAZ, a = f | 0, k = f - a;
      let s = 0;
      for (let u = 0, p = a * UÇ, j = t - UÇ / 2 + 1; u < UÇ; u++, p++, j++) {
        if (j < 0 || j >= yazılan) continue;      // sesin öncesi ve sonrası sessizliktir
        s += halka[j & HALKA - 1] * (SÜZGEÇ[p] + (SÜZGEÇ[p + UÇ] - SÜZGEÇ[p]) * k);
      }
      çıkış[i] = s;
      yer += adım;
    }
    this.yer = Math.min(yer, yazılan);
  }
}
