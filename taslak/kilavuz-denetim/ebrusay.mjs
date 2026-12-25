import { pathToFileURL } from 'node:url'; import { readFileSync } from 'node:fs';
const kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const { bayta, metne } = await import(pathToFileURL(kok + '/js/harfler.js'));
const { metin } = O.sistemiDerle({ sessiz: true, ekMetin: `
iş günlüğe(m): döngü m{0}: aygıt(10, m{0}); m += 1
iş sına()
    d = dosya("sınanan")
    eğer çalıştır(d[D_METİN], d[D_BOY]) >= 0: günlüğe(TAMPONLAR); aygıt(0)
    döngü Tutuyor: kare()` });
const d = O.derleYaDaHata(metin.replace(/^(kapak|çevir|içindekiler)\(.*\)\n/gm, '') + 'döngü: Boş = Taban; sına()\n');
let p = readFileSync(process.argv[2], 'utf8').replace(/    eğer Tutuyor veya t < 580: çiz\(\)/, (m) => m + '\n    eğer t % 60 == 0 veya t == 541 veya t == 579\n        tampona(TAMPONLAR); yaz "{t}: {(Son - Su) / 12}  ",; tampondan()\n        m = TAMPONLAR\n        döngü m{0}: aygıt(10, m{0}); m += 1');
const b = new O.Başsız(d, { saklanan: O.dolapYap({ sınanan: bayta(p) }) });
b.senaryo(process.argv[3] ?? 'bekle 600');
console.log(metne(b.günlük));
