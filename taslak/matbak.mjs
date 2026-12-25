// Matbaa'nın ekranları: giriş sayfası, arka yüz basılırken, sonunda
const K = '/tmp/claude-0/s/919849602988/scratchpad/agac/', S = '/tmp/claude-0/s/919849602988/scratchpad/';
const { sistemiDerle, Başsız, dolapYap, ekranBit, renkliPng } = await import(K + 'araclar/ortak.mjs');
import { writeFileSync, readFileSync } from 'node:fs';
const çek = (b, ad) => writeFileSync(S + ad, renkliPng(ekranBit(b.makine.bayt, b.adres), 360, 512, 2));
const sistem = sistemiDerle({ sessiz: true });
const aç = (dolap) => { const b = new Başsız(sistem, { saklanan: dolapYap(dolap) }); b.senaryo('bekle 130; tuş giriş; bekle 60'); for (let i = 0; i < 6; i++) b.senaryo('tuş aşağı'); b.senaryo('tuş giriş; bekle 50'); return b; };
çek(aç({}), 'mb0.png');
const b = aç({ şair: readFileSync('/home/user/murekkep/veri/sair/sair.bin'), notlar: new Uint8Array([65, 66, 67]) });
çek(b, 'mb1.png');
b.senaryo('tuş sekme; tuş giriş');
let n = 0; while (b.kâğıtlar.length < 1 && n++ < 4000) b.kareYürüt();
for (let i = 0; i < 60 && b.kâğıtlar.length < 2; i++) b.kareYürüt();
çek(b, 'mb2.png');
while (b.kâğıtlar.length < 2 && n++ < 4000) b.kareYürüt();
for (let i = 0; i < 5; i++) b.kareYürüt();
çek(b, 'mb3.png');
