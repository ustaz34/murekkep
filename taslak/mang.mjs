import { sistemiDerle, Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const S = '/tmp/claude-0/s/919849602988/scratchpad/';
const b = new Başsız(sistemiDerle({ uygulama: 'mangala', ek: ['/home/user/murekkep/kaynak/mangala.kalem'] }));
b.senaryo(`bekle 20; çek ${S}m0.png 1; tuş giriş; bekle 120; çek ${S}m1.png 1`);
