// model.kalem'i kendi başına derleyip kod + veri baytlarını çıkarır (ikinci aşama adayı)
import { readFileSync, writeFileSync } from 'node:fs';
import { açıcıyıDerle } from '/tmp/claude-0/s/919849602988/scratchpad/sikistirma/kopya/araclar/yap.mjs';
const { derleyici: d } = açıcıyıDerle(); const w = d.işler; console.log(w.map((x) => x.join(' ')).join(' | '), 'Kod', d.Kod, 'Veri', d.Veri);
const m = w.find(([a]) => a === 'model'); const kod = d.bellek.slice(m[1] * 4, (m[2] + 1) * 4), dizgi = d.bellek.slice(d.Kod * 4, d.Veri);
writeFileSync('ikinci.bin', Buffer.concat([kod, dizgi])); writeFileSync('ikinci_kod.bin', kod); console.log('ikinci aşama', kod.length, '+', dizgi.length);
