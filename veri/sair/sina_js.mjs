// sina_js.mjs — sina.py'nin JavaScript yarısı: aynı girdilerle sair.mjs'yi çalıştırıp çıktıyı yazar.
//   node sina_js.mjs [sair.bin]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { yukle, adim, logOlasilik, ornekle, rastgeleKur, ALFABE } from "./sair.mjs";

const yol = process.argv[2] || fileURLToPath(new URL("sair.bin", import.meta.url));
const m = yukle(new Uint8Array(readFileSync(yol)));
const out = [], h = new Int32Array(m.H), logit = new Int32Array(32);
const metin = "kaşların karasına gül koydum arasına";
let onceki = 0;
[...[...metin].reverse(), "\n"].forEach((ch, i) => {
  const c = ALFABE.indexOf(ch);
  adim(m, h, [onceki, 7, 0, 0], logit);
  out.push(`${i} ${c} ${logOlasilik(m, logit, c)} ${h.reduce((a, b) => a + b, 0) >>> 0} ${logit[c]}`);
  onceki = c;
});
const r = rastgeleKur(12345), izin = new Uint8Array(32).fill(1);
let harfler = "";
for (let i = 0; i < 300; i++) {
  adim(m, h, [onceki, i % 13, i % 5, i % 3], logit);
  const c = ornekle(m, logit, izin, 80, r);
  harfler += ALFABE[c]; onceki = c;
}
out.push(harfler.replace(/\n/g, "/"));
out.push([...h].join(" "));
console.log(out.join("\n"));
