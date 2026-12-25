// node oyna.mjs kareMs "senaryo" [makam] [no] : son/ içindekini istenen kare süresiyle oynatır; "bitene N": sayfa kendiliğinden açılana dek
import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/sazende/son/';
const [ms, senaryo, günMs = '43200000'] = process.argv.slice(2);
const d = sistemiDerle({ ek: [S + 'saz.kalem', S + 'sazende.kalem'], uygulama: 'sazende' });
const b = new Başsız(d, { sesliGünlük: true, kareMs: +ms, günMs: +günMs });
const yer = (ad) => d.derleyici.simgeler.get(ad)?.değer;
for (const k of senaryo.split(';').map((s) => s.trim())) {
  if (k.startsWith('bitene')) { let n = 0; const T = yer('Taksim'); while (b.makine.sözcük[T] && n < 9000) { b.kareYürüt(); n++; } console.log('bitti', n, 'kare', (n * ms / 1000).toFixed(1), 'sn'); }
  else if (k.startsWith('yazdır')) console.log(k.slice(7).split(' ').map((a) => a + '=' + b.makine.sözcük[yer(a)]).join(' '));
  else b.senaryo(k);
}
