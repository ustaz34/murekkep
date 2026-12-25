// Kamera: arka kamerayı en yüksek işe yarar çözünürlükte açar; kare verir, fotoğraf çeker.

// Bir yaprağın gözesi okunabilmek için iki pikselden büyük görünmelidir. Kâğıdın tamamı ancak
// 4K görüntüde ya da fotoğrafta bu kadar iri çıkar; daha azı tek tek yapraklar için yeter.
const İSTEK = {
  facingMode: { ideal: 'environment' },
  width: { ideal: 3840 }, height: { ideal: 2160 },
  frameRate: { ideal: 30 },
  resizeMode: 'none',                      // kırpılmasın, küçültülmesin
};
export const EN_ÇOK_ALAN = 14e6;           // işlenecek en büyük resim (piksel)

const NEDENLER = {
  NotAllowedError: 'izinYok', SecurityError: 'güvensiz', NotFoundError: 'kameraYok',
  OverconstrainedError: 'kameraYok', NotReadableError: 'kameraMeşgul', AbortError: 'kameraMeşgul',
};

export class Kamera {
  constructor(video) { this.video = video; this.açılış = 0; }

  // Açılamazsa nedenini fırlatır: izinYok, kameraYok, kameraMeşgul, güvensiz. Açılırken kapatılmışsa
  // ya da yeniden açılmışsa "geçti" fırlatır; o görüntü açık bırakılmaz.
  async aç() {
    const açılış = ++this.açılış;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error(isSecureContext ? 'kameraYok' : 'güvensiz');
    let akış;
    try {
      akış = await navigator.mediaDevices.getUserMedia({ audio: false, video: İSTEK });
    } catch (e) {
      throw new Error(açılış === this.açılış ? NEDENLER[e.name] ?? 'kameraYok' : 'geçti');
    }
    if (açılış !== this.açılış) { akış.getTracks().forEach((t) => t.stop()); throw new Error('geçti'); }
    this.akış = akış;
    this.iz = akış.getVideoTracks()[0];
    const y = this.iz.getCapabilities?.() ?? {};
    this.ışıklı = !!y.torch;
    if (y.focusMode?.includes('continuous')) this.iz.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    this.fotoğrafçı = typeof ImageCapture === 'function' ? new ImageCapture(this.iz) : null;
    // Fotoğraf çekilemeyecekse görüntünün kendisi olabildiğince ayrıntılı olsun.
    const { width: w, height: h } = y;
    if (!this.fotoğrafçı && w?.max * h?.max > 9e6) {
      await this.iz.applyConstraints({ width: { ideal: Math.min(4096, w.max) }, height: { ideal: Math.min(4096, h.max) }, frameRate: { ideal: 30, min: 15 } }).catch(() => {});
    }
    if (açılış !== this.açılış) throw new Error('geçti');
    this.video.srcObject = akış;
    await this.video.play().catch(() => {});
    if (!this.video.videoWidth) await Promise.race([new Promise((r) => this.video.addEventListener('loadeddata', r, { once: true })), bekle(5000)]);
    if (açılış !== this.açılış) throw new Error('geçti');
    if (!this.video.videoWidth) { this.kapat(); throw new Error('kameraMeşgul'); }
  }

  get açık() { return !!this.akış; }
  get en() { return this.video.videoWidth; }
  get boy() { return this.video.videoHeight; }

  kapat() {
    this.açılış++;
    this.akış?.getTracks().forEach((t) => t.stop());
    this.akış = this.iz = this.fotoğrafçı = null;
    this.video.srcObject = null;
  }

  async ışık(yak) {
    try { await this.iz.applyConstraints({ advanced: [{ torch: yak }] }); return yak; } catch { return false; }
  }

  // Görüntünün o anki karesi, en çok "alan" piksel
  kare(alan) { return resimAl(this.video, this.en, this.boy, alan); }

  // Gerçek bir fotoğraf (destekleyen telefonlarda görüntüden çok daha ayrıntılı); olmazsa kare
  async çek() {
    if (this.fotoğrafçı && !this.fotoğrafBozuk) {
      try {
        const y = await this.fotoğrafçı.getPhotoCapabilities().catch(() => null);
        const en = y?.imageWidth?.max ? Math.min(4608, y.imageWidth.max) : undefined;
        const f = await süreli(this.fotoğrafçı.takePhoto(en ? { imageWidth: en } : undefined), 5000);
        return await dosyadanAl(f);
      } catch { this.fotoğrafBozuk = true; }
    }
    return this.kare();
  }

  get fotoğrafÇekebilir() { return !!this.fotoğrafçı && !this.fotoğrafBozuk; }
}

const bekle = (ms) => new Promise((r) => { setTimeout(r, ms); });
const süreli = (söz, ms) => Promise.race([söz, new Promise((_, r) => setTimeout(() => r(new Error('zaman doldu')), ms))]);

const işçiÇizer = typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function';

// Bir görüntüden işçiye gönderilecek { resim, en, boy }. İşçide tuval yoksa pikseller burada alınır.
export async function resimAl(kaynak, en, boy, alan = EN_ÇOK_ALAN) {
  const k = Math.min(1, Math.sqrt(alan / (en * boy)));
  const w = Math.round(en * k), h = Math.round(boy * k);
  if (işçiÇizer) {
    try {
      const resim = await createImageBitmap(kaynak, ...(k < 1 ? [{ resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }] : []));
      return { resim, en: w, boy: h };
    } catch { /* aşağıdaki yola düş */ }
  }
  const t = resimAl.tuval ??= document.createElement('canvas'), ç = t.getContext('2d', { willReadFrequently: true });
  t.width = w;
  t.height = h;
  ç.drawImage(kaynak, 0, 0, w, h);
  return { resim: ç.getImageData(0, 0, w, h).data.buffer, en: w, boy: h };
}

// Seçilen ya da çekilen dosyadan resim. Açılamazsa 'heic' ya da 'bozuk' fırlatır.
export async function dosyadanAl(dosya) {
  const g = new Image(), adres = URL.createObjectURL(dosya);
  try {
    await new Promise((tamam, olmadı) => { g.onload = tamam; g.onerror = olmadı; g.src = adres; });
    if (!g.naturalWidth) throw new Error('bozuk');
    return { ...await resimAl(g, g.naturalWidth, g.naturalHeight), öğe: g };
  } catch {
    const b = new Uint8Array(await dosya.slice(0, 16).arrayBuffer()), tür = String.fromCharCode(...b.subarray(4, 12));
    throw new Error(/^ftyp(hei|hev|mif|msf)/.test(tür) || /\.hei[cf]$/i.test(dosya.name ?? '') ? 'heic' : 'bozuk');
  } finally {
    setTimeout(() => URL.revokeObjectURL(adres), 60000);
  }
}
