// Saklama: tarayıcının belleğinde kalıcı duran iki şey vardır; makinenin dolabı (SAKLA ve GETİR
// aygıtları) ve en son okunan bilgisayar. Makine yanıtı hemen istediği için dolap açılışta bir
// kez okunur, yazmalar arkadan gider. IndexedDB kapalıysa localStorage, o da yoksa sayfa açık
// kaldığı sürece bellek kullanılır.
import { metne } from '../js/harfler.js';

const VT = 'murekkep', MASA = 'saklanan';

let bağlantı = null;
function vt() {
  return bağlantı ??= new Promise((tamam, olmadı) => {
    const i = indexedDB.open(VT, 1);
    i.onupgradeneeded = () => i.result.createObjectStore(MASA);
    i.onsuccess = () => tamam(i.result);
    i.onerror = () => olmadı(i.error);
    i.onblocked = () => olmadı(new Error('veritabanı meşgul'));
  });
}

async function işlem(kip, iş) {
  const d = await vt();
  return new Promise((tamam, olmadı) => {
    const t = d.transaction(MASA, kip), i = iş(t.objectStore(MASA));
    t.oncomplete = () => tamam(i.result);
    t.onerror = t.onabort = () => olmadı(t.error);
  });
}

const dizgiye = (b) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};

export async function yaz(ad, bayt) {
  try {
    await işlem('readwrite', (m) => (bayt ? m.put(bayt, ad) : m.delete(ad)));
  } catch {
    try {
      if (bayt) localStorage.setItem(`${VT}.${ad}`, dizgiye(bayt));
      else localStorage.removeItem(`${VT}.${ad}`);
    } catch { return false; }
  }
  return true;
}

export async function oku(ad) {
  try {
    const b = await işlem('readonly', (m) => m.get(ad));
    if (b) return new Uint8Array(b);
  } catch { /* aşağıya bak */ }
  try {
    const s = localStorage.getItem(`${VT}.${ad}`);
    return s === null ? null : Uint8Array.from(s, (h) => h.charCodeAt(0));
  } catch { return null; }
}

export class Dolap {
  async aç() { this.veri = await oku('dolap'); }
  getir() { return this.veri; }
  sakla(bayt) {
    if (!this.veri) navigator.storage?.persist?.().catch(() => {});
    this.veri = bayt;
    yaz('dolap', bayt);
    return true;
  }
  async boşalt() { this.veri = null; await yaz('dolap', null); }
  // Dolaptaki dosyanın kaydı: [başı, boyu, içi]. Kayıtların biçimini kaynak/dolap.kalem anlatır.
  kayıt(ad) {
    const v = this.veri, boylar = v && new DataView(v.buffer, v.byteOffset, v.byteLength);
    for (let i = 8, boy; v && i + 32 <= v.length; i += boy) {
      if ((boy = boylar.getInt32(i, true)) < 32) break;
      if (metne(v.subarray(i + 8, i + 32)).split('\0')[0] === ad) return [i, boy, v.subarray(i + 32, i + 32 + boylar.getInt32(i + 4, true))];
    }
    return null;
  }
  içinde(ad) { return !!this.kayıt(ad); }

  // Sayfanın eskiden verdiği, okurun hiç dokunmadığı dosyayı kaldırır: yenisi yerine gelebilsin.
  // Değiştirilmiş olanın özeti tutmaz, o kalır.
  eskiyseKaldır(ad, eskiler) {
    const k = this.kayıt(ad);
    if (!k || !eskiler.includes(özet(k[2]))) return false;
    const [i, boy] = k, v = new Uint8Array(this.veri.length - boy);
    v.set(this.veri.subarray(0, i)); v.set(this.veri.subarray(i + boy), i);
    new DataView(v.buffer).setInt32(4, v.length, true);
    return this.sakla(v);
  }
}

export function özet(bayt) {
  let h = 0x811c9dc5;
  for (const x of bayt) h = Math.imul(h ^ x, 0x01000193);
  return (h >>> 0).toString(16);
}

// Küçük tercihler (dil, negatif, ses)
export const tercih = {
  al(ad) { try { return localStorage.getItem(`${VT}.${ad}`); } catch { return null; } },
  koy(ad, değer) { try { localStorage.setItem(`${VT}.${ad}`, değer); } catch { /* önemli değil */ } },
};
