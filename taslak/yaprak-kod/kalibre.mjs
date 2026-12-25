// Makine yükünü ölçer: boşta 61 us/sözcük olan sendrom hesabı şimdi kaç kat yavaş?
import { rsSendrom } from '/home/user/murekkep/js/gf.js';
const c = Uint8Array.from({ length: 255 }, (_, i) => (i * 37 + 11) & 255), S = new Uint8Array(64);
export function yuk() { let en = 1e9; for (let r = 0; r < 5; r++) { const t = process.cpuUsage(); for (let i = 0; i < 400; i++) rsSendrom(c, 64, S); const u = process.cpuUsage(t); en = Math.min(en, (u.user + u.system) / 400); } return en / 61; }
if (process.argv[1].endsWith('kalibre.mjs')) for (let i = 0; i < 5; i++) console.log('yavaslama', yuk().toFixed(2));
