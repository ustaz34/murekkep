const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/';
const { sistemiDerle, Başsız } = await import(K + 'araclar/ortak.mjs');
import { Gif } from '/home/user/murekkep/araclar/gif.mjs';
import { writeFileSync } from 'node:fs';
const b = new Başsız(sistemiDerle({ sessiz: true }), { kareMs: 20 }), g = new Gif(360, 512);
const al = () => { const n = new Uint8Array(360 * 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 360; x++) n[y * 360 + x] = b.makine.bayt[b.adres + y * 48 + (x >> 3)] >> (x & 7) & 1; g.kare(n, 4); };
const sür = (n) => { for (let i = 0; i < n; i++) { b.kareYürüt(); b.kareYürüt(); al(); } };
sür(90); b.tuş('giriş'); sür(80); b.tuş('aşağı'); sür(6); b.tuş('giriş'); sür(40); b.tuş('çık'); sür(50);
const v = g.bitir(); writeFileSync('/tmp/claude-0/s/919849602988/scratchpad/a.gif', v); console.log(v.length, 'bayt');
