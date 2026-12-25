import { readFileSync, readdirSync } from 'node:fs';
const d = process.argv[2] ?? 'prof'; const f = readdirSync(d).filter((x) => x.endsWith('.cpuprofile')).pop(); const p = JSON.parse(readFileSync(`${d}/${f}`)); const dt = p.timeDeltas; const self = new Map(); const id = new Map(p.nodes.map((n) => [n.id, n]));
p.samples.forEach((s, i) => { const n = id.get(s).callFrame; const ad = `${n.functionName}:${n.lineNumber + 1}`; self.set(ad, (self.get(ad) ?? 0) + dt[i]); });
const top = [...self.values()].reduce((a, b) => a + b, 0); for (const [a, b] of [...self].sort((x, y) => y[1] - x[1]).slice(0, +(process.argv[3] ?? 22))) console.log((b / 1000).toFixed(0).padStart(7), 'ms', (100 * b / top).toFixed(1).padStart(5) + '%', a);
