#!/bin/bash
# kullanım: prof.sh ad [tekrar]
cd /tmp/claude-0/s/919849602988/scratchpad/yaprak-kod; rm -rf prof
cat > prof-is.mjs <<'E2'
import { oku } from './korpus.mjs'; import { yapraklariBul } from '/home/user/murekkep/js/yaprak-oku.js';
const f = oku(process.argv[2]); const n = +process.argv[3] || 8; for (let i = 0; i < 3; i++) yapraklariBul(f.gri, f.en, f.boy, JSON.parse(process.argv[4] || '{}')); const t = performance.now(); for (let i = 0; i < n; i++) yapraklariBul(f.gri, f.en, f.boy, JSON.parse(process.argv[4] || '{}')); console.log('ort duvar ms', ((performance.now() - t) / n).toFixed(0));
E2
node --cpu-prof --cpu-prof-dir=prof prof-is.mjs $1 $2 "$3"
node -e "
const fs=require('fs');const d='prof/'+fs.readdirSync('prof')[0];const p=JSON.parse(fs.readFileSync(d));const self={};const id=new Map(p.nodes.map(n=>[n.id,n]));let top=0;const n=(+process.argv[1]||8)+3;p.samples.forEach((s,i)=>{const q=id.get(s);const k=q.callFrame.functionName+':'+(q.callFrame.lineNumber+1);const v=p.timeDeltas[i]/1000/n;self[k]=(self[k]||0)+v;top+=v});console.log('toplam/kosu',top.toFixed(0));console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,26).map(([k,v])=>v.toFixed(1).padStart(7)+'  '+k).join('\n'))" "$2"
rm -rf prof
