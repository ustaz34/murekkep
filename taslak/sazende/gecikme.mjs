// Dokunuştan değişen ilk örneğin çalınışına kaç ms? İki eş makine: biri dokunur, biri dokunmaz.
import { readFileSync, writeFileSync } from 'node:fs';
import { sistemiDerle, Başsız } from './araclar/ortak.mjs';
const S = '/home/user/murekkep/kaynak/';
const özgün = readFileSync('./kaynak/ses.kalem', 'utf8');
const yazdır = (a) => console.log(a.join('  '));
function dene(hedef, fps, dur, ek = '') {
  writeFileSync('./kaynak/ses.kalem', özgün.replace('küçüğü(2205 - aygıt(4, 0, 0), 1024)', hedef));
  let d; try { d = sistemiDerle({ ek: [S + 'saz.kalem', S + 'sazende.kalem'], uygulama: 'sazende' }); } finally { writeFileSync('./kaynak/ses.kalem', özgün); }
  const kur = () => {
    const o = { yazılan: 0, çalınan: 0, açlık: 0, parça: [], t: 0 };
    o.b = new Başsız(d, { kareMs: 0, aygıtlar: { ses: (yer, n) => { if (n > 0) { o.parça.push(o.b.makine.sözcük.slice(yer, yer + n)); o.yazılan += n; } return o.yazılan - o.çalınan; } } });
    o.kare = (ms) => {      // bir sonraki kareye ms geçer
      o.t += ms; const iste = ms * 22.05; const var_ = o.yazılan - o.çalınan;
      if (o.yazılan > 5000 && iste > var_) o.açlık++;
      o.çalınan += Math.min(var_, iste); o.b.kareMs = ms; o.b.kareYürüt();
    };
    return o;
  };
  const A = kur(), B = kur(); let say = 1; const rnd = () => (say = say * 16807 % 2147483647) / 2147483647;
  const ms = () => (dur && rnd() < .008 ? 100 : (1000 / fps) * (1 + (rnd() - .5) * .1));
  const gec = [];
  for (let i = 0; i < 90; i++) { const m = ms(); A.kare(m); B.kare(m); }
  let y = 200;
  // ilk dokunuş makineyi susturur, ötekiler okurun sözüdür
  for (let k = 0; k < 14; k++) {
    // dokunuş, bir sonraki kareye kadar olan sürenin rastgele bir yerinde
    const m = ms(), faz = rnd() * m; y = 150 + Math.floor(rnd() * 250);
    A.b.dokun(3, 200, y); const te = A.t + faz, ilkA = A.parça.length;
    if (k === 0) { /* B dokunmaz */ }
    // B: aynı makinenin dokunmamış eşi: A'nın o andaki hâlini kopyala
    B.b.makine.bayt.set(A.b.makine.bayt); for (const a of ['pc', 'yığın', 'sayaç', 'durum']) if (a in A.b.makine) B.b.makine[a] = A.b.makine[a];
    kopyala(A.b.makine, B.b.makine); B.yazılan = A.yazılan; B.çalınan = A.çalınan; B.parça = []; A.parça = []; B.b.ms = A.b.ms; B.b.olaylar = []; B.t = A.t;
    const taban = A.yazılan, t0 = A.t, ç0 = A.çalınan;
    let bulundu = -1; const as = [], bs = [];
    for (let i = 0; i < 24; i++) {
      const mm = i ? ms() : m; A.kare(mm); B.kare(mm); if (i === 3) { A.b.dokun(5, 200, y); }
      if (bulundu < 0) {
        const a = A.parça.flatMap((p) => [...p]), b = B.parça.flatMap((p) => [...p]);
        for (let j = 0; j < Math.min(a.length, b.length); j++) if (Math.abs(a[j] - b[j]) > 60) { bulundu = j; break; }
        if (bulundu >= 0) { gec.push(t0 + (taban + bulundu - ç0) / 22.05 - te); }
      }
    }
  }
  const r = gec.slice(1).sort((a, b) => a - b), ort = r.reduce((a, b) => a + b, 0) / r.length;
  yazdır([hedef.slice(0, 60).padEnd(60), `${fps} kare/sn`, dur ? 'takılmalı' : 'düz      ', `ilk ${gec[0]?.toFixed(0)} ms`, `sonra ort ${ort.toFixed(0)} en çok ${r.at(-1).toFixed(0)} ms`, `kuyruk boşaldı ${A.açlık}`]);
}
function kopyala(a, b) { for (const k of Object.keys(a)) { const v = a[k]; if (typeof v === 'number' || typeof v === 'boolean') b[k] = v; else if (ArrayBuffer.isView(v) && v.buffer !== a.bayt.buffer) b[k].set(v); } }
const hedefler = process.argv.slice(2);
for (const h of hedefler) for (const [f, s] of [[60, 0], [60, 1], [30, 0], [30, 1]]) dene(h, f, s);
