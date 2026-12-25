// Eğim: aygıtın duruşunu makineye olay olarak verir (tür 6). Sıfır noktası, aygıtın ekranı
// yukarı bakacak biçimde masada düz durmasıdır. "sağa": sağ kenar aşağı iner; "öne": üst kenar
// okurdan uzağa, aşağı iner. Birim onda bir derecedir.

const sınırla = (v) => Math.max(-2047, Math.min(2047, Math.round(v * 10)));

export class Eğim {
  constructor(ver) {
    this.ver = ver;
    this.dinle = (e) => {
      if (e.beta === null || e.gamma === null) return;
      this.var = true;
      const [sağa, öne] = this.#döndür(e.gamma, -e.beta);
      const değer = (sınırla(sağa) + 2048) << 12 | sınırla(öne) + 2048;
      if (değer !== this.son) this.ver(6, this.son = değer);
    };
  }

  // iOS bu bilgiyi yalnız okura sorarak verir; soru ancak bir dokunuşun içinden sorulabilir.
  static izinGerek() { return typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function' && /^(iP|Mac)/.test(navigator.platform); }
  static bulunabilir() { return typeof DeviceOrientationEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches; }

  async aç() {
    if (Eğim.izinGerek() && await DeviceOrientationEvent.requestPermission().catch(() => 'denied') !== 'granted') return false;
    window.addEventListener('deviceorientation', this.dinle);
    return true;
  }

  kapat() {
    window.removeEventListener('deviceorientation', this.dinle);
    if (this.son !== undefined) this.ver(6, 2048 << 12 | 2048);
    this.son = undefined;
  }

  // Aygıt yan çevrilmişse eksenler de ekranla birlikte döner. Önce eski ad sorulur: yenisi, dik
  // tutulan bir iPad'de 90 diyebilir, oysa eğim orada da dik duruşa göre ölçülür.
  #döndür(sağa, öne) {
    switch (window.orientation ?? screen.orientation?.angle ?? 0) {
      case 90: return [-öne, sağa];
      case 180: return [-sağa, -öne];
      case 270: case -90: return [öne, -sağa];
      default: return [sağa, öne];
    }
  }
}
