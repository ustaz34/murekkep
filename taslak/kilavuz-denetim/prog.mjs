// node prog.mjs dosya.kalem "senaryo" [--ms x] [--gunms n] [--gun n] [--profil]: programı çalışan sistemin üstünde çalıştırır
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const A = process.argv.slice(2); let kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac', o = { sesliGünlük: true }, dos = null, s = '';
for (let i = 0; i < A.length; i++) {
  if (A[i] === '--kok') kok = A[++i];
  else if (A[i] === '--ms') o.kareMs = +A[++i];
  else if (A[i] === '--gun') o.gün = +A[++i];
  else if (A[i] === '--gunms') { const t = +A[++i]; Object.defineProperty(o, 'günMs', { get() { return t + (o.b?.ms ?? 0); } }); }
  else if (A[i] === '--profil') o.profil = true;
  else if (dos === null) dos = A[i];
  else s = A[i];
}
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta, metne } = await import(pathToFileURL(kok + '/js/harfler.js'));
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: `
iş günlüğe(m): döngü m{0}: aygıt(10, m{0}); m += 1
iş sına()
    d = dosya("sınanan")
    eğer çalıştır(d[D_METİN], d[D_BOY]) >= 0: günlüğe(TAMPONLAR); aygıt(0)
    günlüğe("[çıktı]")
    döngü Tutuyor: kare()` });
const m2 = metin.replace(/^kapak\(\)\n/m, '').replace(/^çevir\(-1\)\n/m, '').replace(/^içindekiler\(0\)\n/m, '') + `döngü: Boş = Taban; sına()\n`;
const d = O.derleYaDaHata(m2);
const metinP = readFileSync(dos, 'utf8').replace(/\n*$/, '\n');
const b = new O.Başsız(d, { saklanan: O.dolapYap({ sınanan: bayta(metinP) }), ...Object.defineProperties({}, Object.getOwnPropertyDescriptors(o)), get günMs() { return o.günMs; } });
o.b = b;
try { b.senaryo(s); } catch (e) { console.error(e.kalemHatası || e.durdu ? e.message : e); process.exitCode = 1; }
const k = b.komutlar.slice(1);
console.log(`\n${metinP.length} harf; ${k.length} kare, ortalama ${Math.round(k.reduce((a, c) => a + c, 0) / k.length / 1000)} bin, en çok ${Math.round(Math.max(...k) / 1000)} bin komut/kare`);
