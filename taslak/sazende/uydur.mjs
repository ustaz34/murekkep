// node uydur.mjs motor.kalem çalgı tur "ek ayar" ["başlangıç harfleri"] : gövdenin kiplerini yayımlanmış tayfa uydurur
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { sür } from './sür.mjs';
const PY = '/tmp/claude-0/s/919849602988/scratchpad/saz/venv/bin/python';
const [yol, ç, tur, ek = '', baş] = process.argv.slice(2);
const [a, b] = ç === '0' ? [-22, 100] : [-53, 66];
const n = Math.ceil(22050 * .5 / 36) * 36, adet = Math.ceil((b - a) / (53 / 12));
let harf = baş ?? readFileSync(yol, 'utf8').match(/Gövdeler = \[\s*"([^"]+)",\s*"([^"]+)"/)[1 + +ç];
let g = [...harf].map((c) => c.charCodeAt(0) - 65);
const yaz = (g) => g.map((x) => { let c = Math.round(Math.max(0, Math.min(25, x))); return String.fromCharCode(65 + c); }).join('');
let en = { f: 99 };
for (let t = 0; t < +tur; t++) {
  const h = yaz(g);
  const r = sür(yol, `
T = yer(${n * 4})
Gövdeler[${ç}] = "${h.replace('"', '')}"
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
  writeFileSync(`u_${ç}.i32`, Buffer.from(r.ses.buffer));
  const j = JSON.parse(execFileSync(PY, ['-c', `
import sys, json, numpy as np
sys.argv=['x']; sys.path.insert(0,'.')
from ltas import *
x=oku32('u_${ç}.i32'); fr,P=ltas(x); D=yumusak(fr,P,hz); T=np.array(d['${ç === '0' ? 'tanbur' : 'ud'}_ltas'])
D+=(T-D)[m].mean(); e=(D-T); print(json.dumps(dict(hz=hz.tolist(),e=e.tolist(),f=float(np.sqrt((e[m]**2).mean())))))`]).toString());
  if (j.f < en.f) en = { f: j.f, h, e: j.e };
  console.log(t, j.f.toFixed(2), h);
  // düzelt
  for (let k = 0; k < 48; k++) {
    const f = 107.7 * 2 ** (k / 8); let i = j.hz.findIndex((x) => x > f); if (i < 0) i = j.hz.length - 1; if (i === 0) i = 1;
    const u = Math.min(1, Math.max(0, Math.log(f / j.hz[i - 1]) / Math.log(j.hz[i] / j.hz[i - 1])));
    let e = j.e[i - 1] * (1 - u) + j.e[i] * u; if (f < 170) e *= .5;
    g[k] += e / 1.5 * (t < 6 ? .6 : .35);
  }
  const alt = Math.min(...g); g = g.map((x) => x - alt);
}
console.log('EN İYİ', en.f.toFixed(2), en.h, en.e.map((x) => x.toFixed(0)).join(' '));
