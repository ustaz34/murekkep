// node tara.mjs motor.kalem çalgı "Uç = 9000; ..." "..." : yarım seslerle çıkan tek vuruşlar, her ayar için bir dosya
import { writeFileSync } from 'node:fs';
import { sür } from './sür.mjs';
const [yol, ç, ...ayarlar] = process.argv.slice(2);
const [a, b] = ç === '0' ? [-22, 100] : [-53, 66];
const n = Math.ceil(22050 * .5 / 36) * 36, adet = Math.ceil((b - a) / (53 / 12));
ayarlar.forEach((ek, i) => {
  const r = sür(yol, `
T = yer(${n * 4})
saz_kur(0, 1, ${ç})
Taksim = 0
${ek}
döngü j = 0 .. ${adet}
    k = ${a} * 256 + j * 53 * 256 / 12
    ezgi_çek(k, 200)
    doldur(Teller + 4 * TEL_BOYU, 0, TEL_BOYU)
    (Teller + 4 * TEL_BOYU)[T_VUR] = TEKNE
    saz_doldur(T, ${n})
    aygıt(4, T, ${n})
`);
  writeFileSync(`t_${ç}_${i}.i32`, Buffer.from(r.ses.buffer));
  let en = 0; for (const x of r.ses) en = Math.max(en, Math.abs(x));
  console.log(`t_${ç}_${i}.i32`, ek, 'tepe', en);
});
