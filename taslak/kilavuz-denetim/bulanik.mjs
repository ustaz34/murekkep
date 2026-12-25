// node bulanik.mjs [kare] [tohum] [ad…]: her programa rastgele dokunur, sürükler, tuşlar; takılan, duran, ağırlaşan var mı?
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { basename, join } from 'node:path';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta, metne } = await import(pathToFileURL(kok + '/js/harfler.js'));
const KARE = +(process.argv[2] ?? 2000), TOHUM = +(process.argv[3] ?? 1), SECILEN = process.argv.slice(4);
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: `
iş günlüğe(m): döngü m{0}: aygıt(10, m{0}); m += 1
iş sına()
    d = dosya("sınanan")
    eğer çalıştır(d[D_METİN], d[D_BOY]) >= 0: günlüğe(TAMPONLAR); aygıt(0)
    günlüğe("*")
    döngü Tutuyor: kare()` });
const d = O.derleYaDaHata(metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + `döngü: Boş = Taban; sına()\n`);
const kaynak = (ad) => O.kaynağıOku(join(kok, 'kaynak', ad));
const KILAVUZ = kaynak('kilavuz.txt');
const prog = [...KILAVUZ.matchAll(/^ {4}# (.*)\n(?: {4}.*\n|\n(?= {4}))*/gm)].map((e) => [e[1], e[0].replace(/^ {4}/gm, '')]);
for (const { yol, ad } of O.sıra().dolap.filter(({ yol }) => yol.includes('ornekler'))) prog.push([ad, O.kaynağıOku(yol)]);
const TUŞLAR = ['sol', 'sağ', 'yukarı', 'aşağı', ' ', 'giriş', 'a', 'ş', '7', 'sil'];
let hatalı = 0;
for (const [ad, p] of prog) {
  if (SECILEN.length && !SECILEN.includes(ad)) continue;
  let t = TOHUM * 7919 + ad.length; const r = (n) => { t = Math.imul(t ^ t >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const u = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((u ^ u >>> 15) >>> 0) % n; };
  const b = new O.Başsız(d, { saklanan: O.dolapYap({ sınanan: bayta(p) }) });
  let basılı = false, x = 0, y = 0, en = 0, top = 0, enK = 0, son = '', dur = 0;
  const iz = [];
  try {
    for (let i = 0; i < KARE; i++) {
      if (r(50) === 0) dur = r(3);
      b.kareMs = [16.7, 33, 4 + r(130)][dur];
      const k = r(100);
      if (basılı) {
        if (k < 55) { x = Math.max(0, Math.min(359, x + r(61) - 30)); y = Math.max(0, Math.min(511, y + r(61) - 30)); b.dokun(4, x, y); iz.push(`t${x},${y}`); }
        else if (k < 60) { x = r(360); y = r(512); b.dokun(4, x, y); iz.push(`z${x},${y}`); }
        else if (k < 72) { b.dokun(5, x, y); basılı = false; iz.push('k'); }
      } else if (k < 25) { x = r(360); y = r(20) ? 24 + r(488) : r(512); b.dokun(3, x, y); basılı = true; iz.push(`b${x},${y}`); if (r(3) === 0) { b.dokun(5, x, y); basılı = false; iz.push('k'); } }
      if (r(100) < 12) { const h = TUŞLAR[r(TUŞLAR.length)]; b.tuş(h); if (r(2)) b.tuş(h, 2); iz.push(`T${h}`); }
      const n = b.kareYürüt(80e6); if (i > 0) { top += n; if (n > en) { en = n; enK = i; } }
    }
  } catch (e) { hatalı++; console.log(`!!! ${ad}: ${e.message.slice(0, 200)} (kare ${b.kare}) son: ${iz.slice(-12).join(' ')}`); continue; }
  const g = metne(b.günlük);
  if (/[^*]/.test(g)) { hatalı++; console.log(`!!! ${ad}: günlük: ${g.slice(0, 200)}`); }
  console.log(`${ad.padEnd(12)} ort ${String(Math.round(top / KARE / 1000)).padStart(5)} bin, en çok ${String(Math.round(en / 1000)).padStart(6)} bin (kare ${enK}), çıkış ${g.length}`);
}
console.log(hatalı ? `${hatalı} HATA` : 'hepsi sağlam');
