import { readFileSync } from 'node:fs';
import { Başsız } from '/home/user/murekkep/araclar/ortak.mjs';
const b = new Başsız(new Uint8Array(readFileSync('/home/user/murekkep/yapim/ham.img')));
b.senaryo('bekle 3; çek /tmp/claude-0/s/919849602988/scratchpad/ham.png 1');
console.log('açılış komutu:', b.komutlar.slice(0,3));
