import { readFileSync } from 'node:fs';
const w = new WebAssembly.Module(readFileSync('/home/user/murekkep/yapim/makine.wasm'));
const i = new WebAssembly.Instance(w, { a: { a: () => 0 } }); const e = i.exports;
const k=(op,a,b,c,s=0)=>(op|(s?128:0))|a<<8|(b&255)<<16|(c&255)<<24, kn=(op,a,n)=>op|a<<8|(n&65535)<<16;
const p=[ kn(1,0,0), kn(1,1,0), k(2,2,0,0), 100000000, k(3,1,1,0), k(3,0,0,1,1), k(16,3,0,2), kn(26,3,-4), k(29,0,0,1)];
for (let j=0;j<3;j++){ e.ac(); new Int32Array(e.memory.buffer, e.bellek(), p.length).set(p); const t=performance.now(); let r; while((r=e.yurut(5e6))===0); const dt=performance.now()-t; console.log(r,(e.sayac()/dt/1000).toFixed(0)+' M komut/s'); }
