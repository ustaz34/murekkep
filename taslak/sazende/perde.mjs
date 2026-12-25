// node perde.mjs motor.kalem çalgı : tek tel, perdeler -53 .. 93 koma, 3 sn; ses dosyası + olması gereken frekanslar
import { writeFileSync } from 'node:fs';
import { sür } from './sür.mjs';
const [yol, ç] = process.argv.slice(2), n = 22050 * 3 - (22050 * 3) % 18;
const k = [-53, -31, -22, -9, 0, 9, 16, 22, 31, 40, 53, 62, 71, 84, 93];
const r = sür(yol, `
T = yer(${n * 4})
saz_kur(0, 1, ${ç})
Taksim = 0
döngü i = 0 .. ${k.length}
    ezgi_çek([${k}][i] << 8, 200)
    doldur(Teller + 4 * TEL_BOYU, 0, TEL_BOYU)
    (Teller + 4 * TEL_BOYU)[T_VUR] = TEKNE
    saz_doldur(T, ${n})
    aygıt(4, T, ${n})
`);
writeFileSync(`p_${ç}.i32`, Buffer.from(r.ses.buffer)); writeFileSync(`p_${ç}.json`, JSON.stringify({ n, k }));
