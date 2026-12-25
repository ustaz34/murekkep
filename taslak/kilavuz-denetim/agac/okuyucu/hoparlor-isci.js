// Hoparlörün ses iş parçacığında çalışan yarısı (AudioWorklet).
import { Çevirici } from './ornekleme.js';

registerProcessor('hoparlor', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.çevirici = new Çevirici(sampleRate);
    this.tur = 0;
    this.port.onmessage = ({ data }) => (data ? this.çevirici.ekle(data) : this.çevirici.boşalt());
  }

  process(_, [kanallar]) {
    this.çevirici.doldur(kanallar[0]);
    for (let i = 1; i < kanallar.length; i++) kanallar[i].set(kanallar[0]);
    if (++this.tur % 8 === 0) this.port.postMessage([this.çevirici.çalınan, currentTime]);
    return true;
  }
});
