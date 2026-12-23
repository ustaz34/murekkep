// İşçi: okuma işçisine soru sorup yanıtını beklemenin kısa yolu.
//
// İşçinin metni sayfanın içindedir; bir Blob'dan başlatılır. Böylece tek dosyalık sayfa, dosya
// olarak açıldığında da çalışır.
export class İşçi {
  constructor(metin) {
    this.metin = metin;
    this.bekleyen = new Map();
    this.no = 0;
  }

  #başlat() {
    const adres = URL.createObjectURL(new Blob([this.metin], { type: 'text/javascript' }));
    this.işçi = new Worker(adres);
    this.işçi.onmessage = ({ data }) => {
      const { tamam, ara } = this.bekleyen.get(data.no) ?? {};
      if (data.ara) { ara?.(data); return; }
      this.bekleyen.delete(data.no);
      if (data.hata) console.error(data.hata);
      tamam?.(data);
    };
    this.işçi.onerror = (e) => {
      console.error(e.message);
      for (const { tamam } of this.bekleyen.values()) tamam({ hata: e.message });
      this.bekleyen.clear();
    };
  }

  get meşgul() { return this.bekleyen.size > 0; }

  // ara: iş sürerken gelen haberleri alır
  sor(soru, aktar = [], ara = null) {
    if (!this.işçi) this.#başlat();
    return new Promise((tamam) => {
      const no = ++this.no;
      this.bekleyen.set(no, { tamam, ara });
      this.işçi.postMessage({ no, ...soru }, aktar);
    });
  }

  bitir() {
    this.işçi?.terminate();
    this.işçi = null;
    for (const { tamam } of this.bekleyen.values()) tamam({ hata: 'bitirildi' });
    this.bekleyen.clear();
  }
}
