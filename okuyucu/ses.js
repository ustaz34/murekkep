// Ses: makinenin SES aygıtı. Tarayıcılar sesi ancak bir dokunuştan sonra açar; o zamana kadar
// (ya da ses hiç yoksa) kuyruk, çalıyormuş gibi kendi hızında tükenir ve makine bir fark görmez.
import { Çevirici, ÖRNEKLEME } from './ornekleme.js';

export class Ses {
  // işçiMetni: hoparlor-isci.js'in bağlanmış metni
  constructor(işçiMetni) {
    this.işçiMetni = işçiMetni;
    this.açık = true;
    this.gönderilen = 0;
    this.çalınan = 0;           // en son bildirilen
    this.an = 0;                // bildirildiği an (saniye)
  }

  // Bir dokunuşun içinden çağrılmalıdır; birkaç kez çağrılması zararsızdır.
  başlat() {
    if (this.bağlam) {
      if (this.bağlam.state !== 'running' && !document.hidden) this.bağlam.resume().catch(() => {});
      return;
    }
    const Bağlam = window.AudioContext ?? window.webkitAudioContext;
    if (!Bağlam) return;
    // iPhone'un sessiz anahtarı oyun sesini kısar; "playback" müzik gibi çaldırır.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* eski Safari */ }
    const b = this.bağlam = new Bağlam({ latencyHint: 'interactive' });
    this.çıkış = b.createGain();
    this.çıkış.gain.value = this.açık ? 1 : 0;
    this.çıkış.connect(b.destination);
    b.resume().catch(() => {});
    document.addEventListener('visibilitychange', () => (document.hidden ? b.suspend() : b.resume()).catch(() => {}));
    // Telefon araya girip sesi durdurduysa (arama, kilit, başka uygulama) ilk dokunuş geri açar.
    // Parmakta izin, değince değil kalkınca doğar.
    for (const o of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(o, () => this.başlat(), { capture: true, passive: true });
    this.#kur(b);
  }

  async #kur(b) {
    try {
      const adres = URL.createObjectURL(new Blob([this.işçiMetni], { type: 'text/javascript' }));
      await b.audioWorklet.addModule(adres);
      URL.revokeObjectURL(adres);
      const d = new AudioWorkletNode(b, 'hoparlor', { numberOfInputs: 0, outputChannelCount: [2] });
      d.port.onmessage = ({ data }) => this.#bildir(...data);
      d.connect(this.çıkış);
      this.#devral((örnekler) => d.port.postMessage(örnekler));
    } catch {
      // AudioWorklet yok: sesi sayfanın kendisi üretir.
      const ç = new Çevirici(b.sampleRate), d = b.createScriptProcessor(1024, 0, 2);
      d.onaudioprocess = ({ outputBuffer: o }) => {
        ç.doldur(o.getChannelData(0));
        o.getChannelData(1).set(o.getChannelData(0));
        this.#bildir(ç.çalınan, b.currentTime);
      };
      d.connect(this.çıkış);
      this.düğüm = d;             // çöp toplayıcı silmesin
      this.#devral((örnekler) => (örnekler ? ç.ekle(örnekler) : ç.boşalt()));
    }
  }

  #devral(gönder) {
    this.gönder = gönder;
    this.gönderilen = this.çalınan = 0;
    this.an = this.#şimdi();
  }

  #şimdi() { return this.gönder ? this.bağlam.currentTime : performance.now() / 1000; }

  #bildir(çalınan, an) { this.çalınan = çalınan; this.an = an; }

  // Kuyrukta bekleyen örnek sayısı
  bekleyen() {
    const t = this.#şimdi(), geçen = Math.max(0, t - this.an) * ÖRNEKLEME;
    const çalınan = Math.min(this.gönderilen, this.çalınan + geçen);
    if (!this.gönder) { this.çalınan = çalınan; this.an = t; }
    return Math.max(0, Math.round(this.gönderilen - çalınan));
  }

  // SES aygıtı: örnekleri kuyruğa ekler, bekleyen sayısını döndürür.
  ekle(örnekler) {
    if (örnekler) {
      if (this.gönder) this.gönder(Float32Array.from(örnekler, (v) => Math.max(-1, Math.min(1, v / 32768))));
      this.gönderilen += örnekler.length;
    }
    return this.bekleyen();
  }

  // Yeni açılan makine sessizlikle başlar.
  boşalt() {
    this.gönder?.(null);
    this.gönderilen = this.çalınan;
  }

  aç(açık) {
    this.açık = açık;
    if (this.çıkış) this.çıkış.gain.setTargetAtTime(açık ? 1 : 0, this.bağlam.currentTime, 0.01);
  }
}
