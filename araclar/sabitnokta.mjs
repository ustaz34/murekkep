// Sabit nokta: JavaScript ile yazılmış ilk derleyicinin ürettiği kod ile Kalem ile yazılmış
// derleyicinin (makinenin içinde çalışarak) ürettiği kod bayt bayt aynı mı?
import { Başsız, birleştir, sıra, kaynağıOku } from './ortak.mjs';
import { Derleyici } from '../js/derleyici.js';
import { bayta, metne } from '../js/harfler.js';
import { basename } from 'node:path';

const KAYNAK = 0x500000, KAYMA = 0x200000;

const SINAMA = `
#: sınama
iş başla()
    derleyici_kur(0x4000 >> 2, 0x40000, 16)
    Kayma = ${KAYMA}
    g = derle(${KAYNAK}, uzunluk(${KAYNAK}))
    (0x4ff000)[0] = g; (0x4ff000)[1] = Kod; (0x4ff000)[2] = Veri; (0x4ff000)[3] = Genel
    eğer Hata
        eğer Hata_adı: günlüğe(Hata_adı + S_AD); aygıt(10, ' ')
        günlüğe(Hata); aygıt(10, ' ')
        tampona(0x4fe000); yaz "{Hata_yeri - ${KAYNAK}}. harfte",; tampondan(); günlüğe(0x4fe000)
    aygıt(1, EKRAN)
    aygıt(0)
iş günlüğe(m)
    döngü m{0}: aygıt(10, m{0}); m += 1
başla()
`;

// Verilen kaynağı makinenin içindeki derleyiciyle derler.
export function içeridenDerle(kaynak, derleyenSistem) {
  const d = new Derleyici();
  const giriş = d.derle(derleyenSistem + SINAMA);
  if (d.Hata) throw new Error(`${d.Hata.dosya}:${d.Hata.satır}: ${d.Hata.ileti}`);
  const b = new Başsız({ metin: derleyenSistem + SINAMA });
  b.makine.bayt.set(bayta(kaynak), KAYNAK);
  b.kareYürüt(2e9);
  const w = b.makine.sözcük, y = 0x4ff000 >> 2;
  return {
    giriş: w[y], Kod: w[y + 1], Veri: w[y + 2], Genel: w[y + 3], günlük: metne(b.günlük), komut: b.makine.sayaç,
    kod: w.slice((0x4000 + KAYMA) >> 2, w[y + 1] + (KAYMA >> 2)),
    veri: b.makine.bayt.slice(0x40000 + KAYMA, w[y + 2] + KAYMA),
  };
}

export function sistemKaynağı() { return birleştir(sıra().sistem); }
export function derleyenKaynak() { return birleştir(sıra().sistem.filter((d) => /^(cekirdek|sayilar|cizim|yazi|derleyici)/.test(basename(d.yol)))); }

export function karşılaştır(kaynak) {
  const d = new Derleyici();
  const giriş = d.derle(kaynak);
  const i = içeridenDerle(kaynak, derleyenKaynak());
  if (d.Hata) return { aynı: i.giriş === -1, not: `ilk derleyici: ${d.Hata.ileti} (satır ${d.Hata.satır}); içerideki: ${i.günlük}`, i };
  if (i.giriş === -1) return { aynı: false, not: `içerideki derleyici hata verdi: ${i.günlük}`, i };
  const kod = d.sözcük.slice(0x1000, d.Kod), veri = d.bellek.slice(0x40000, d.Veri);
  let fark = -1;
  for (let k = 0; k < Math.max(kod.length, i.kod.length); k++) if (kod[k] !== i.kod[k]) { fark = k; break; }
  let vfark = -1;
  for (let k = 0; k < Math.max(veri.length, i.veri.length); k++) if (veri[k] !== i.veri[k]) { vfark = k; break; }
  const aynı = fark < 0 && vfark < 0 && giriş === i.giriş && d.Genel === i.Genel;
  return { aynı, fark, vfark, d, i, not: aynı ? 'aynı' : `kod farkı ${fark} (iş: ${d.işler.find(([, a, b]) => fark + 0x1000 >= a && fark + 0x1000 <= b)?.[0]}), veri farkı ${vfark}, boylar ${kod.length}/${i.kod.length} ${veri.length}/${i.veri.length}` };
}

if (process.argv[1].endsWith('sabitnokta.mjs')) {
  const kaynak = sistemKaynağı();
  const s = karşılaştır(kaynak);
  console.log(s.not, `— ${kaynak.length} harf, ${(s.i.komut / 1e6).toFixed(1)} milyon komut`);
  process.exit(s.aynı ? 0 : 1);
}
