// olc.mjs — Şair'in ölçümleri (geliştirme aracı; makineye girmez).
//
//   node olc.mjs [--sozluk büyük_sözcük_listesi.txt] [--ornek 200] [--yaz]
//
// Ölçülenler:
//   1. Sınama kıtalarında bit/harf: tamsayı ağın kendisiyle (sair.mjs), eğitimdeki ayırmanın
//      aynısıyla (şiir adının CRC-32'si, binde 80).
//   2. Üretilen şiirlerdeki sözcüklerin ne kadarının gerçek sözcük olduğu: derlemin sözcük
//      dağarcığına ve (verilirse) büyük bir Türkçe sözcük listesine göre.
//   3. Özgünlük: üretilen dizelerin derlemde aynen geçip geçmediği, derlemden kopyalanan en
//      uzun sözcük dizisi ve harf dizisi.
//   4. Harf başına işlem sayısı, dosya boyu, hız.
// --yaz verilirse ornekler.md yeniden yazılır (30 seçilmemiş mani + koşma ve ayak örnekleri).
import { readFileSync, writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { fileURLToPath } from "node:url";
import { yukle, adim, logOlasilik, siir, kodla, kafiye, ALFABE } from "./sair.mjs";

const yol = a => fileURLToPath(new URL(a, import.meta.url));
const arg = process.argv.slice(2);
const secenek = (ad, ont) => { const i = arg.indexOf("--" + ad); return i < 0 ? ont : arg[i + 1]; };
const BIN = secenek("bin", yol("sair.bin"));
const bayt = new Uint8Array(readFileSync(BIN));
const m = yukle(bayt);
const UNLU = new Set("aeıioöuü");
const hece = s => [...s].filter(c => UNLU.has(c)).length;
const TUR = { turku: 0, asik: 1, tekke: 2 };

// ------------------------------------------------------------------ derlem ve ayırma
const siirler = readFileSync(yol("derlem.txt"), "utf8").split(/^# /m).slice(1).map(p => {
  const [bas, ...g] = p.split("\n");
  const [tur, ad] = bas.split("|").map(s => s.trim());
  return { tur, ad, kitalar: g.join("\n").trim().split("\n\n").map(k => k.split("\n")) };
});
const sinamada = s => crc32(Buffer.from(s.ad, "utf8")) % 1000 < 80;
const egitimDizeleri = new Set(siirler.filter(s => !sinamada(s)).flatMap(s => s.kitalar.flat()));
const sinama = siirler.filter(sinamada).flatMap(s =>
  s.kitalar.filter(k => !k.some(d => egitimDizeleri.has(d) && d.includes(" "))).map(k => [s.tur, k]));

// ------------------------------------------------------------------ 1. bit/harf
let bit = 0, hedef = 0;
{
  const logit = new Int32Array(32), g = new Int32Array(4);
  for (const [tur, k] of sinama) {
    const h = new Int32Array(m.H);
    let onceki = 0;
    k.forEach((d, i) => {
      let kalan = Math.min(hece(d), 12);
      const yer = k.length === 4 ? i : 4;
      const harfler = kodla([...d].reverse().join(""));
      for (const c of [...harfler, i < k.length - 1 ? 1 : 0]) {
        g[0] = onceki; g[1] = kalan; g[2] = yer; g[3] = TUR[tur];
        adim(m, h, g, logit);
        bit -= logOlasilik(m, logit, c) / 65536; hedef++;
        if (c > 2 && UNLU.has(ALFABE[c])) kalan--;
        onceki = c;
      }
      onceki = 1;
    });
  }
}
const bitHarf = bit / hedef;
const islemHarf = m.islem / hedef;

// ------------------------------------------------------------------ 2-3. üretim
const derlemSozler = new Set(siirler.flatMap(s => s.kitalar.flat().flatMap(d => d.split(" "))));
let buyukSozluk = null;
if (secenek("sozluk", null)) buyukSozluk = new Set(readFileSync(secenek("sozluk"), "utf8").split("\n"));
const derlemDizeler = new Set(siirler.flatMap(s => s.kitalar.flat()));
// derlemdeki bütün sözcük dizileri (bir dize içinde, 2..8 sözcük)
const diziler = new Set();
for (const d of derlemDizeler) {
  const s = d.split(" ");
  for (let i = 0; i < s.length; i++) for (let j = i + 2; j <= Math.min(s.length, i + 8); j++) diziler.add(s.slice(i, j).join(" "));
}
// harf düzeyinde en uzun ortak alt dizi için sonek özdevinirlisi
const derlemMetni = [...derlemDizeler].join("\n");
const SA = { gec: [new Map()], bag: [-1], boy: [0] };
{
  let son = 0;
  for (const ch of derlemMetni) {
    const cur = SA.gec.length; SA.gec.push(new Map()); SA.boy.push(SA.boy[son] + 1); SA.bag.push(0);
    let p = son;
    while (p !== -1 && !SA.gec[p].has(ch)) { SA.gec[p].set(ch, cur); p = SA.bag[p]; }
    if (p !== -1) {
      const q = SA.gec[p].get(ch);
      if (SA.boy[p] + 1 === SA.boy[q]) SA.bag[cur] = q;
      else {
        const kl = SA.gec.length; SA.gec.push(new Map(SA.gec[q])); SA.boy.push(SA.boy[p] + 1); SA.bag.push(SA.bag[q]);
        while (p !== -1 && SA.gec[p].get(ch) === q) { SA.gec[p].set(ch, kl); p = SA.bag[p]; }
        SA.bag[q] = SA.bag[cur] = kl;
      }
    }
    son = cur;
  }
}
function enUzunOrtak(s) {
  let v = 0, l = 0, en = 0, enS = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    while (v && !SA.gec[v].has(ch)) { v = SA.bag[v]; l = SA.boy[v]; }
    if (SA.gec[v].has(ch)) { v = SA.gec[v].get(ch); l++; } else { v = 0; l = 0; }
    if (l > en) { en = l; enS = s.slice(i - l + 1, i + 1); }
  }
  return [en, enS];
}
function enUzunSozDizisi(d) {
  const s = d.split(" ");
  let en = 1;
  for (let i = 0; i < s.length; i++) for (let j = i + 2; j <= s.length; j++) if (diziler.has(s.slice(i, j).join(" "))) en = Math.max(en, j - i);
  return en;
}

const N = +secenek("ornek", 200);
const sayac = { soz: 0, derlemde: 0, sozlukte: 0, birinde: 0, dize: 0, aynen: 0, sozDizisi3: 0, mani: 0, bos: 0,
  olcu: 0, durak: 0, kafiye: 0 };
const durakVar = d => { let n = 0; for (const w of d.split(" ").slice(0, -1)) { n += hece(w); if (n === 4) return true; } return false; };
const kopyaDagilim = new Map();
let enUzunHarf = [0, ""], enUzunSoz = [0, ""], sure = 0, islem = 0, yazilan = 0;
for (let t = 1; t <= N; t++) {
  const bas = Date.now();
  const s = siir(m, { bicim: "mani", tohum: t });
  sure += Date.now() - bas; islem += s.islem;
  yazilan += s.kitalar.flat().join("\n").length + 1;
  if (!s.kitalar.length) { sayac.bos++; continue; }
  sayac.mani++;
  const k = s.kitalar[0], kd = k.map(kodla);
  if (kafiye(kd[1], kd[0]) >= 0 && kafiye(kd[3], kd[0]) >= 0 && kafiye(kd[3], kd[1]) >= 0) sayac.kafiye++;
  for (const d of k) {
    if (hece(d) === 7) sayac.olcu++;
    if (durakVar(d)) sayac.durak++;
    sayac.dize++;
    if (derlemDizeler.has(d)) sayac.aynen++;
    const n = enUzunSozDizisi(d);
    kopyaDagilim.set(n, (kopyaDagilim.get(n) || 0) + 1);
    if (n >= 3) sayac.sozDizisi3++;
    if (n > enUzunSoz[0]) enUzunSoz = [n, d];
    const h = enUzunOrtak(d);
    if (h[0] > enUzunHarf[0]) enUzunHarf = h;
    for (const w of d.split(" ")) {
      sayac.soz++;
      const a = derlemSozler.has(w), b = buyukSozluk ? buyukSozluk.has(w) : false;
      if (a) sayac.derlemde++;
      if (b) sayac.sozlukte++;
      if (a || b) sayac.birinde++;
    }
  }
}
// bütün kıtaların kopya denetimi: 4 dizenin hepsi aynen derlemde mi?
const yuzde = (a, b) => "%" + (100 * a / b).toFixed(1).replace(".", ",");
const rapor = {
  dosya: { bayt: bayt.length, H: m.H },
  sinamaBitHarf: +bitHarf.toFixed(4), sinamaHarf: hedef, sinamaKita: sinama.length,
  islemHarf: Math.round(islemHarf),
  uretim: {
    mani: sayac.mani, bos: sayac.bos, ortalamaMs: Math.round(sure / N), ortalamaIslem: Math.round(islem / N),
    yazilanHarfBasinaIslem: Math.round(islem / yazilan),
    sozDerlemde: yuzde(sayac.derlemde, sayac.soz),
    sozBuyukSozlukte: buyukSozluk ? yuzde(sayac.sozlukte, sayac.soz) : null,
    sozBirinde: buyukSozluk ? yuzde(sayac.birinde, sayac.soz) : null,
    yediHeceliDize: yuzde(sayac.olcu, sayac.dize), aabaKafiyeliMani: yuzde(sayac.kafiye, sayac.mani),
    dortArtiUcDuraklıDize: yuzde(sayac.durak, sayac.dize),
    dizeAynenDerlemde: yuzde(sayac.aynen, sayac.dize),
    dizeUcSozcukKopya: yuzde(sayac.sozDizisi3, sayac.dize),
    kopyaDagilimi: Object.fromEntries([...kopyaDagilim].sort((a, b) => a[0] - b[0])),
    enUzunSozDizisi: enUzunSoz, enUzunHarfDizisi: enUzunHarf,
  },
};
console.log(JSON.stringify(rapor, null, 1));

// ------------------------------------------------------------------ ornekler.md
if (arg.includes("--yaz")) {
  const b = [];
  b.push("# Şair'in örnekleri\n");
  b.push("**Bunlar seçilmemiş örneklerdir.** Aşağıdaki şiirlerin hepsi `olc.mjs --yaz` tarafından, " +
    "önceden belirlenmiş tohumlarla (1, 2, 3, …) tek seferde üretildi; hiçbiri ayıklanmadı, düzeltilmedi, " +
    "yeniden üretilmedi. Aynı tohumla `node sair.mjs --tohum N` her makinede aynı şiiri verir.\n");
  b.push(`Ağ: ${bayt.length} baytlık \`sair.bin\` (H = ${m.H}). Sınama kıtalarında ${bitHarf.toFixed(3).replace(".", ",")} bit/harf. ` +
    "Ayarlar öntanımlı olanlardır: sözcüğün ilk seçilen harfi sıcaklık 1,0, öbürleri 0,8; en olası harfin " +
    "%10'undan az olası harfler atılır; dize başına 8 aday.\n");
  const u = rapor.uretim;
  b.push(`Bu ayarlarla üretilen ${N} manide (tohum 1–${N}): gerçek sözcük oranı ` +
    (buyukSozluk ? `${u.sozBirinde} (derlemde ya da büyük bir Türkçe sözcük listesinde geçenler)` :
      `${u.sozDerlemde} (derlemde geçenler)`) +
    `; derlemden aynen alınmış dize oranı ${u.dizeAynenDerlemde}. Ayrıntılar BENIOKU.md'de.\n`);
  b.push("## Otuz mani (tohum 1–30)\n");
  for (let t = 1; t <= 30; t++) {
    const s = siir(m, { bicim: "mani", tohum: t });
    b.push(`**${t}.**\n\n` + s.metin.split("\n").map(x => x + "  ").join("\n") + "\n");
  }
  b.push("## Ayak verilen maniler (tohum 1)\n");
  b.push("Ayak (söz) önceden seçildi: ilk dize bu sözle biter, ikinci ve dördüncü dize ona kafiyelidir.\n");
  for (const ayak of ["kalem", "mürekkep", "kâğıt", "deniz", "yol", "gurbet", "elma", "zaman"]) {
    const s = siir(m, { bicim: "mani", tohum: 1, ayak });
    b.push(`**ayak: ${ayak}**\n\n` + s.metin.split("\n").map(x => x + "  ").join("\n") + "\n");
  }
  for (const [bicim, ad] of [["kosma", "Koşma (11 hece)"], ["semai", "Semai (8 hece)"], ["ilahi", "İlahi (8 hece, tekke ağzı)"]]) {
    b.push(`## ${ad}, tohum 1\n`);
    const s = siir(m, { bicim, tohum: 1 });
    b.push(s.metin.split("\n").map(x => x + "  ").join("\n") + "\n");
  }
  writeFileSync(yol("ornekler.md"), b.join("\n"));
  console.log("ornekler.md yazıldı");
}
