const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/';
const { sistemiDerle } = await import(K + 'araclar/ortak.mjs');
const s = sistemiDerle({ sessiz: true }); const d = s.derleyici;
console.log(Object.keys(d).join(' '));
console.log('kod', d.Kod * 4 - 0x4000, 'veri', d.Veri - 0x40000, 'genel', d.Genel, 'simge', d.Simge_sonu - 0x80000, 'simge alanı', 0x40000);
