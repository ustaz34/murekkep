// Deneme bilgisayarını derler: kâğıda sığan, okuyucunun bütün aygıtlarını yoklayan küçük bir
// açılış görüntüsü. Sistemin uygulamalarından bağımsızdır; okuyucunun sınamaları onu kullanır.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KÖK, birleştir, derleYaDaHata } from '../../araclar/ortak.mjs';

export function denemeGörüntüsü() {
  const adlar = ['cekirdek', 'derleyici', 'sayilar', 'cizim', 'yazi', 'hurufat'];
  const metin = birleştir(adlar.map((a) => ({ yol: join(KÖK, 'kaynak', `${a}.kalem`), ad: a })))
    + `#: deneme\n${readFileSync(join(KÖK, 'okuyucu/araclar/deneme.kalem'), 'utf8')}`;
  // İlk derleme boyları ölçer, ikincisi her şeyi 0 adresinden başlayarak boşluksuz dizer.
  const { derleyici: ö } = derleYaDaHata(metin), kod = ö.Genel * 4 + 15 & -16, veri = kod + (ö.Kod - ö.başlangıç.kod) * 4;
  const { derleyici: d, giriş } = derleYaDaHata(metin, { kod, veri, genel: 16 });
  const g = d.bellek.slice(0, d.Veri + 3 & -4);
  new DataView(g.buffer).setInt32(0, 27 | giriş << 16, true);       // ÇAĞIR
  return g;
}
