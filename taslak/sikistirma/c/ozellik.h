static u32 kar(u32 h,u32 x){ h=(h+x+1)*0x2F0B4C47u; return h^h>>15; }
static void ozellikler(void){
  u32 w0=0,w1=0,w2=0,satirilk=0,sekil=0; int ls=0,pls=0; int kodbas=0; int girinti=0; int bosluklu=1; u32 noktalama=0; static int mh[1<<18]; int mlen=0,mptr=0; u32 parantez[64]; int pd=0; memset(parantez,0,sizeof parantez);
  static u32 A[7][1<<18]; // aday tabloları
  for(int i=0;i<N;i++){
    u32*f=F[i]; 
    #define C(k) (i>=(k)?B[i-(k)]:0)
    if(i==0||TIP[i]!=TIP[i-1]) kodbas=i;
    for(int k=0;k<8;k++) f[k]=C(k+1);
    int kod=TIP[i]==1; 
    // aday harf: en uzun bağlamda en son görülen
    { u32 h=kod?(i-kodbas&3)*77+99:0; int s=-1; for(int o=1;o<=6;o++){ h=kar(h,C(o)); u32 e=A[o][h>>14]; if((e>>8)==(h&0x3fff)+1) s=(e&255)|o<<8; } f[30]=s<0?256:s&255; f[31]=s<0?0:s>>8; 
      h=kod?(i-kodbas&3)*77+99:0; for(int o=1;o<=6;o++){ h=kar(h,C(o)); A[o][h>>14]=((h&0x3fff)+1)<<8|B[i]; } }
    if(kod){ int p=(i-kodbas)&3; for(int k=0;k<4;k++) f[k+8]=0; 
      f[8]=p; f[9]=p>0?C(p):0; f[10]=p>1?C(p-1):0; f[11]=p>2?C(p-2):0;
      for(int q=0;q<4;q++) for(int z=0;z<4;z++) f[12+q*4+z]=C(p+4*(q+1)-z);
      f[28]=mlen>0?B[mptr]:256; f[29]=mlen>31?31:mlen;
    } else {
      int col=i-ls; int ab=(pls+col<ls)?B[pls+col]:0;
      f[8]=w0; f[9]=w1; f[10]=w2; f[11]=ab; f[12]=col>255?255:col; f[13]=girinti; f[14]=satirilk; f[15]=sekil&0xfff; f[16]=noktalama&255; f[17]=noktalama&0xffff; 
      f[18]=mlen>0?B[mptr]:256; f[19]=mlen>31?31:mlen; f[20]=(pls+col+1<ls)?B[pls+col+1]:0; f[21]=sekil&0xffffff; f[22]=parantez[pd]; f[23]=pd; f[24]=C(1)>>5; f[25]=C(2)>>5; f[26]=C(3)>>5; f[27]=bosluklu;
    }
    int by=B[i];
    if(harf(by)){ w0=(w0+by+1)*0x2F0B4C47u; } else { if(w0){ if(!satirilk)satirilk=w0; w2=w1; w1=w0; } w0=0; if(by!=' '){ noktalama=noktalama<<8|by; } }
    int sn=(by>='a'&&by<='z')||by>=224||by=='_'?1:(by>='A'&&by<='Z')||by>=192?2:(by>='0'&&by<='9')?3:by==' '?4:by==10?5:by=='('||by=='['||by=='{'?6:by==')'||by==']'||by=='}'?7:0;
    sekil=sekil<<3|sn;
    if(sn==6&&pd<63){ pd++; parantez[pd]=w1*31+by; } if(sn==7&&pd>0)pd--;
    if(by==10){ pls=ls; ls=i+1; girinti=0; bosluklu=1; satirilk=0; pd=0; } else if(bosluklu){ if(by==' ')girinti++; else bosluklu=0; }
    if(mlen>0&&B[mptr]==by){ mlen++; mptr++; } else mlen=0;
    if(i>=4){ u32 h=0; for(int k=0;k<5;k++) h=(h+B[i-k]+1)*0x2F0B4C47u; h>>=14; if(!mlen){ mptr=mh[h]; if(mptr){ while(mlen<32&&mptr-mlen-1>=0&&B[mptr-1-mlen]==B[i-mlen])mlen++; } } mh[h]=i+1; }
  }
}
