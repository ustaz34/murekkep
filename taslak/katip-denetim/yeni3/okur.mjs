// Deneme sürücüsü: Kâtip'i okur gibi kullanır.
import { readFileSync, writeFileSync } from 'node:fs';
import { sistemiDerle, Başsız, sıra, dolapYap, ekranGri, png } from '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/kopya3/araclar/ortak.mjs';
import { bayta, metne, harfKodu } from '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/kopya3/js/harfler.js';
export { sistemiDerle, Başsız, sıra, dolapYap, bayta, metne, harfKodu, readFileSync, writeFileSync };
export const D = '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/c/';
export const KÂTİP = process.env.KATIP ?? '/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/kopya3/kaynak/katip.kalem';
export const kaynak = (ad) => readFileSync(`/tmp/claude-0/s/919849602988/scratchpad/katip-denetim/kopya3/kaynak/${ad}.kalem`, 'utf8').replace(/\n*$/, '\n');
export const dolap = (dosyalar) => dolapYap(Object.fromEntries(Object.entries(dosyalar).map(([ad, m]) => [ad, bayta(m)])));
export const derle = (o = {}) => sistemiDerle({ sessiz: true, uygulama: 'kâtip', ek: [KÂTİP], ...o });
export const [ÇALIŞTIR, GERİ_AL, YİNELE, SEÇ, KES, KOPYALA, YAPIŞTIR, BUL, KLAVYE] = Array.from({ length: 9 }, (_, i) => i);
export class Okur extends Başsız {
  constructor(derlenmiş, seçenek) { super(derlenmiş, seçenek); this.simge = derlenmiş.derleyici.simgeler; this.bekle(2); }
  bekle(n = 1) { for (let i = 0; i < n; i++) this.kareYürüt(4e8); }
  değer(ad) { return this.makine.sözcük[this.simge.get(ad).değer]; }
  yazı(adres, n = 256) { return metne(this.makine.bayt.slice(adres, adres + n)); }
  sözü(adres) { return this.yazı(adres).replace(/\0.*/s, ''); }
  get metin() { return this.yazı(this.değer('Metin'), this.değer('Metin_sonu') - this.değer('Metin')); }
  get dipnot() { return this.sözü(this.değer('Dipnot')).replace(/\n/g, ' '); }
  get açılan() { return this.sözü(this.değer('Açılan')); }
  get seçili() { const [a, b] = [this.değer('Çapa'), this.değer('İmleç')].sort((x, y) => x - y); return this.yazı(a, b - a); }
  get imleç() { const ö = this.yazı(this.değer('Metin'), this.değer('İmleç') - this.değer('Metin')).split('\n'); return [ö.length, ö.at(-1).length]; }
  get dolap() {
    const d = {}, b = Buffer.from(this.saklanan ?? dolap({}));
    for (let r = 8; r < b.readInt32LE(4); r += b.readInt32LE(r)) d[metne(b.subarray(r + 8, r + 32)).replace(/\0.*/s, '')] = metne(b.subarray(r + 32, r + 32 + b.readInt32LE(r + 4)));
    return d;
  }
  bas(...tuşlar) { for (const t of tuşlar) { this.tuş(t); this.bekle(); this.tuş(t, 2); this.bekle(); } }
  yaz(metin) { for (const h of metin) { this.tuş(h === '\n' ? 10 : h); this.bekle(); } }
  denetim(harf) { this.olaylar.push(7 << 24 | harfKodu(harf)); this.bekle(2); }
  değ(x, y) { this.dokun(3, x, y); this.bekle(2); this.dokun(5, x, y); this.bekle(2); }
  uzun(x, y, n = 30) { this.dokun(3, x, y); this.bekle(n); this.dokun(5, x, y); this.bekle(2); }
  çubuk(i) { this.değ(i * 40 + 20, this.değer('Görünen') - 13); }
  dur() { this.makine.kes(); this.bekle(2); }
  yeri(satır, sütun) {
    const m = this.metin.split('\n'), p = this.değer('Metin') + m.slice(0, satır - 1).join('\n').length + (satır > 1) + sütun;
    const S = this.değer('Satırlar') >> 2, w = this.makine.sözcük;
    let r = 0; while (r + 1 < this.değer('Satır_sayısı') && w[S + r * 2 + 2] <= p) r++;
    return [6 + (w[S + r * 2 + 1] + p - w[S + r * 2]) * 6, 27 + r * 12 - this.değer('Kaydı') + 6];
  }
  sürü(x0, y0, x1, y1) {
    this.dokun(3, x0, y0); this.bekle(2);
    for (let i = 1; i <= 10; i++) { this.dokun(4, Math.round(x0 + (x1 - x0) * i / 10), Math.round(y0 + (y1 - y0) * i / 10)); this.bekle(); }
    this.dokun(4, x1, y1 + 1); this.dokun(4, x1, y1); this.bekle(30);
    this.dokun(5, x1, y1); this.bekle(2);
  }
  çekilen(ad, ölçek = 2) { this.çek(D + ad + '.png', ölçek); }
}
// Birkaç ekranı yan yana koyar
export function yanyana(yol, kareler, ölçek = 2, ara = 8) {
  const g = kareler.map((o) => o.en !== undefined ? o : ekranGri(o.makine.bayt, o.adres, ölçek));
  const en = g.reduce((a, r) => a + r.en + ara, -ara), boy = Math.max(...g.map((r) => r.boy)), ç = new Uint8Array(en * boy).fill(150);
  let x = 0; for (const r of g) { for (let y = 0; y < r.boy; y++) ç.set(r.gri.subarray(y * r.en, (y + 1) * r.en), y * en + x); x += r.en + ara; }
  writeFileSync(yol.startsWith('/') ? yol : D + yol + '.png', png(ç, en, boy));
}
export const kare = (o, ölçek = 2) => ekranGri(o.makine.bayt, o.adres, ölçek);
// Ekranın bir parçasını büyüterek al: {gri,en,boy}
export function kes(o, x0, y0, g, b, ö = 6) {
  const { gri } = ekranGri(o.makine.bayt, o.adres, 1), r = new Uint8Array(g * ö * b * ö);
  for (let y = 0; y < b * ö; y++) for (let x = 0; x < g * ö; x++) r[y * g * ö + x] = gri[(y0 + (y / ö | 0)) * 360 + x0 + (x / ö | 0)];
  return { gri: r, en: g * ö, boy: b * ö };
}
export function altalta(yol, kareler, ara = 8) {
  const en = Math.max(...kareler.map((r) => r.en)), boy = kareler.reduce((a, r) => a + r.boy + ara, -ara), ç = new Uint8Array(en * boy).fill(150);
  let y0 = 0; for (const r of kareler) { for (let y = 0; y < r.boy; y++) ç.set(r.gri.subarray(y * r.en, (y + 1) * r.en), (y0 + y) * en); y0 += r.boy + ara; }
  writeFileSync(D + yol + '.png', png(ç, en, boy));
}
