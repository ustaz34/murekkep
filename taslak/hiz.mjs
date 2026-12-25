import { Makine } from '/home/user/murekkep/js/makine.js';
// küçük hız ölçümü: iç içe döngü
const k=(op,a,b,c,s=0)=>(op|(s?128:0))|a<<8|(b&255)<<16|(c&255)<<24;
const kn=(op,a,n)=>op|a<<8|(n&65535)<<16;
const p=[ kn(1,0,0), kn(1,1,0), k(2,2,0,0), 100000000,
 // L: r1+=r0; r0+=1; r3=r0<r2; doluysa L
 k(3,1,1,0), k(3,0,0,1,1), k(16,3,0,2), kn(26,3,-4), k(29,0,0,1)];
const m=new Makine(); const v=new Uint8Array(new Int32Array(p).buffer); m.aç(v);
for(let i=0;i<3;i++){ m.aç(v); const t=performance.now(); let r; while((r=m.yürüt(5e6))===0); const dt=performance.now()-t; console.log(r,m.yazmaç[0],(m.sayaç/dt/1000).toFixed(1)+' M komut/s'); }
