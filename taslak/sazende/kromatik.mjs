// node kromatik.mjs motor.kalem çıktı.i32 çalgı eski|yeni : yarım seslerle çıkan tek vuruşlar, 0,5 sn arayla
import { writeFileSync } from 'node:fs';
import { sür } from './sür.mjs';
const [yol, çıktı, ç, api] = process.argv.slice(2);
const [a, b] = ç === '0' ? [-22, 100] : [-53, 66];
const n = Math.ceil(22050 * .5 / 36) * 36, adet = Math.ceil((b - a) / (53 / 12));
const çek = { eski: 'tel_çek(0, (RAST << 8) + k, 200, 0, 0)', yeni: 'tel_çek(0, (RAST << 8) + k, 200, 0, 0)', son: 'tel_çek(0, k, 200)' }[api];
const r = sür(yol, `
T = yer(${n * 4})
${api === 'son' ? '' : 'saz_aç()'}
saz_kur(0, 1, ${ç})
Taksim = 0
döngü j = 0 .. ${adet}
    k = ${a} * 256 + j * 53 * 256 / 12
    ${çek}
    saz_doldur(T, ${n})
    aygıt(4, T, ${n})
`);
writeFileSync(çıktı, Buffer.from(r.ses.buffer));
let en = 0; for (const x of r.ses) en = Math.max(en, Math.abs(x));
console.log(çıktı, r.ses.length, 'tepe', en);
