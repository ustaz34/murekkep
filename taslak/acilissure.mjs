const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/';
const { sistemiDerle, Başsız } = await import(K + 'araclar/ortak.mjs');
const b = new Başsız(sistemiDerle());
for (let i = 0; i < 3; i++) { const t = performance.now(), n = b.kareYürüt(); console.log(`kare ${i}: ${(n / 1e6).toFixed(1)} milyon komut, ${(performance.now() - t).toFixed(0)} ms, ${(n / (performance.now() - t) / 1000).toFixed(0)} M/sn`); }
