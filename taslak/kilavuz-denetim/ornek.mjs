// Örnekler sayfasından n. örneği açıp senaryoyu oynatır.  node ornek.mjs n "senaryo" [kok] [ms]
import { pathToFileURL } from 'node:url';
const kok = process.argv[4] ?? '/tmp/claude-0/s/919849602988/scratchpad/kilavuz-denetim/agac';
const O = await import(pathToFileURL(kok + '/araclar/ortak.mjs'));
const n = +process.argv[2];
const o = { sesliGünlük: true };
if (process.argv[5]) o.kareMs = +process.argv[5];
if (process.env.GUNMS) { const t = +process.env.GUNMS; Object.defineProperty(o, 'günMs', { get() { return t + (o.b?.ms ?? 0); } }); }
if (process.env.GUN) o.gün = +process.env.GUN;
const d = O.sistemiDerle({ sessiz: true });
if (process.env.PROFIL) o.profil = true;
const b = new O.Başsız(d, o); o.b = b;
try {
b.senaryo('bekle 200; dokun 180 400; bekle 190; dokun 150 ' + (104 + 7 * 34 + 17) + '; bekle 120');
if (n >= 0) b.senaryo(`dokun 100 ${104 + n * 36 + 10}`);
b.senaryo(process.argv[3]);
} catch (e) { console.error(e.message); process.exitCode = 1; }
