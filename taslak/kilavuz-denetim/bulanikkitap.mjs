// node bulanikkitap.mjs [kare] [tohum…]: bütün sistemde kılavuzu açar, rastgele dokunur, çeker, tuşlar
import { pathToFileURL } from 'node:url';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { metne } = await import(pathToFileURL(kok + '/js/harfler.js'));
const KARE = +(process.argv[2] ?? 3000);
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: `
iş günlüğe(m): döngü m{0}: aygıt(10, m{0}); m += 1
iş döner()
    kılavuz(); günlüğe("[kitaptan çıktı]")
    döngü Tutuyor: kare()
    önsöz(); günlüğe("[önsözden çıktı]")
    döngü Tutuyor: kare()` });
const d = O.derleYaDaHata(metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + `döngü: Boş = Taban; döner()\n`);
const TUŞLAR = ['sol', 'sağ', 'yukarı', 'aşağı', ' ', 'giriş', 'giriş', 'çık', 'a', 'sil'];
for (const T of process.argv.slice(3).map(Number)) {
  let t = T * 7919; const r = (n) => { t = Math.imul(t ^ t >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const u = Math.imul(t ^ t >>> 12, 0x297a2d39); return ((u ^ u >>> 15) >>> 0) % n; };
  const b = new O.Başsız(d, {});
  let basılı = false, x = 0, y = 0, en = 0, top = 0, enK = 0, dur = 0; const iz = [];
  try {
    for (let i = 0; i < KARE; i++) {
      if (r(60) === 0) dur = r(3);
      b.kareMs = [16.7, 33, 4 + r(130)][dur];
      const k = r(100);
      if (basılı) {
        if (k < 55) { x = Math.max(0, Math.min(359, x + r(81) - 42)); y = Math.max(0, Math.min(511, y + r(41) - 21)); b.dokun(4, x, y); iz.push(`t${x},${y}`); }
        else if (k < 72) { b.dokun(5, x, y); basılı = false; iz.push('k'); }
      } else if (k < 22) { x = r(360); y = r(40) ? 24 + r(488) : r(24); b.dokun(3, x, y); basılı = true; iz.push(`b${x},${y}`); if (r(2) === 0) { b.dokun(5, x, y); basılı = false; iz.push('k'); } }
      if (r(100) < 10) { const h = TUŞLAR[r(TUŞLAR.length)]; b.tuş(h); if (r(2)) b.tuş(h, 2); iz.push(`T${h}`); }
      const n = b.kareYürüt(200e6); if (i > 0) { top += n; if (n > en) { en = n; enK = i; } }
      if (process.env.CEK && i % +process.env.CEK === 0) b.çek(`tmp/bk${T}_${i}.png`, 1);
    }
    const g = metne(b.günlük);
    console.log(`tohum ${T}: ort ${Math.round(top / KARE / 1000)} bin, en çok ${Math.round(en / 1000)} bin (kare ${enK}); kitaptan ${(g.match(/kitaptan/g) ?? []).length}, önsözden ${(g.match(/önsözden/g) ?? []).length} çıkış; başka günlük: ${g.replace(/\[.*?\]/g, '').slice(0, 200)}`);
  } catch (e) { console.log(`!!! tohum ${T}: ${e.message.slice(0, 300)} (kare ${b.kare}) son: ${iz.slice(-14).join(' ')}`); }
}
