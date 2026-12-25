// node kos.mjs [--kok dizin] [--ms 16.7] [--gun n] [--gunms n] [--sakla dosya] "senaryo"  — bütün sistem, içindekilerden
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const A = process.argv.slice(2); let kok = '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac', s = '', o = { sesliGünlük: true }, sakla = null, ug = null, ek = [];
for (let i = 0; i < A.length; i++) {
  if (A[i] === '--kok') kok = A[++i];
  else if (A[i] === '--ms') o.kareMs = +A[++i];
  else if (A[i] === '--gun') o.gün = +A[++i];
  else if (A[i] === '--gunms') o.günMs = +A[++i];
  else if (A[i] === '--sakla') sakla = A[++i];
  else if (A[i] === '--klavye') o.klavyeBoyu = +A[++i];
  else if (A[i] === '--profil') o.profil = true;
  else if (A[i] === '-u') ug = A[++i];
  else if (A[i].endsWith('.kalem')) ek.push(A[i]);
  else s = A[i];
}
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
if (sakla && existsSync(sakla)) o.saklanan = new Uint8Array(readFileSync(sakla));
try {
  const d = O.sistemiDerle({ sessiz: true, ek, uygulama: ug });
  const b = new O.Başsız(d, o);
  b.senaryo(s);
  if (sakla && b.saklanan) writeFileSync(sakla, b.saklanan);
} catch (e) { console.error(e.kalemHatası || e.durdu ? e.message : e); process.exit(1); }
