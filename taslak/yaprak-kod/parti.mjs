// Toplu değerlendirme: node parti.mjs [-v] [-h] dizin [süzgeç]   (dokum.json + jpg; gri kopyalar gri/ altında saklanır)
import { readFileSync, existsSync, mkdirSync, appendFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const { yapraklariBul, Toplayici } = await import(process.env.OKU ?? '/home/user/murekkep/js/yaprak-oku.js');
let a = process.argv.slice(2); const v = a.includes('-v'), h = a.includes('-h'); a = a.filter((x) => x[0] !== '-'); const [diz, suzgec = ''] = a;
const dokum = JSON.parse(readFileSync(`${diz}/dokum.json`)); mkdirSync(`${diz}/gri`, { recursive: true });
const eksik = dokum.fotograflar.map((f) => f.dosya).filter((d) => !existsSync(`${diz}/gri/${d.replace(/\..*/, '')}.y.bin`));
if (eksik.length) execFileSync('python3', ['jpg2bin.py', `${diz}/gri`, ...eksik.map((d) => `${diz}/${d}`)]);
const KAYIT = process.env.KAYIT; if (KAYIT) writeFileSync(KAYIT, '');
const ozet = {}; const G = (ad) => (ozet[ad] ??= { foto: 0, tam: 0, yaprak: 0, kahin: 0, coz: 0, kahinsizCoz: 0, kacan: 0, ms: [] });
for (const f of dokum.fotograflar) {
  if (!new RegExp(suzgec).test(f.dosya)) continue;
  const ad = f.dosya.replace(/\..*/, ''); const gri = new Uint8Array(readFileSync(`${diz}/gri/${ad}.y.bin`)); const g = G(f.on_ayar);
  const uz = new Map(), sc = []; let sonAile = null; const kunyesiz = []; const t = process.cpuUsage(); const r = yapraklariBul(gri, f.en, f.boy, { hizli: h, izle: (k, s) => { if (k === 'coz') { const no = s.bulgu.kunye.no; (uz.get(no) ?? uz.set(no, []).get(no)).push([+s.govde.uzaklik.toFixed(1), s.govde.cozulen]); } if (k === 'soncare') sc.push([!!s.bulgu, +s.kor.toFixed(2), s.kafes.m, s.kafes.n, s.kafes.bulunan, s.kafes.toplam]); if (k === 'aile') sonAile = s[0].d; if (k === 'kunyesiz') kunyesiz.push({ m: s.m, n: s.n, pul: `${s.bulunan}/${s.toplam}`, kor: sonAile }); } }); const u = process.cpuUsage(t); const ms = (u.user + u.system) / 1000;
  const T = new Toplayici(); T.ekle(r); const b = T.bitti(); g.foto++; if (b) g.tam++; g.ms.push(ms);
  if (KAYIT) appendFileSync(KAYIT, JSON.stringify({ ad, ms: Math.round(ms), uz: [...uz], sc }) + '\n');
  const satir = [];
  for (const y of f.yapraklar) {
    if (y.gorunen < 0.9) continue; g.yaprak++;
    const k = (f.kahin || []).find((q) => q.no === y.no); const okunur = !!k?.denk.okunur; if (okunur) g.kahin++;
    const s = r.find((q) => q.kunye?.no === y.no); const tam = !!s && s.cozulen === s.B; if (tam) { g.coz++; if (!okunur) g.kahinsizCoz++; } else if (okunur) g.kacan++;
    const mrk = [0, 1].map((e) => y.gozler.reduce((p, q) => p + q[e], 0) / 4); const kz = r.find((q) => !q.kunye && Math.hypot(q.orta.x - mrk[0], q.orta.y - mrk[1]) < 40);
    satir.push(`${y.no}:${tam ? 'TAM' : s ? s.cozulen + '/' + s.B : kz ? 'kunyesiz' : 'YOK'}(k${(100 * (k?.denk.bit_hatasi ?? NaN)).toFixed(1)}%${okunur ? '' : '!'}${s?.istatistik.bitHatasi != null ? ' b' + (100 * s.istatistik.bitHatasi).toFixed(1) : ''} ${y.goze_px[0]}px)`);
  }
  if (v || satir.some((x) => !x.includes('TAM'))) console.log(ad.padEnd(14), `${ms.toFixed(0)}ms`.padStart(7), b ? 'VERI ' : '     ', satir.join(' '), (f.hasarlar || []).map((q) => q.hasar).join(','), kunyesiz.length ? `[kunyesiz ${kunyesiz.map((q) => `${q.m}x${q.n} ${q.pul} ${q.kor?.toFixed(2)}`).join('; ')}]` : '');
}
for (const [ad, g] of Object.entries(ozet)) { g.ms.sort((p, q) => p - q); console.log(`${ad.padEnd(9)} foto ${g.foto} veri tam ${g.tam} | yaprak ${g.yaprak} kahin okur ${g.kahin} cozulen ${g.coz} (kahinin okuyamadigi ${g.kahinsizCoz}) kacan ${g.kacan} | cpu ort ${g.ms[g.ms.length >> 1].toFixed(0)} ms en cok ${g.ms[g.ms.length - 1].toFixed(0)}`); }
