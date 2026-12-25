// Deney 2: önce "aday harf mi?" kararı, sonra sekiz bit. Esnek deney tezgâhı.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
typedef uint32_t u32; typedef int32_t i32; typedef uint8_t u8; typedef int64_t i64;
#define NF 32
#define MX 40
static u8 *B; static int N; static u32 (*F)[NF]; static u8 *TIP;
static int basla[8], nseg; static char *segad[8]; static float *HM;
static int LOG=22, LIM=127, LR=1400, DUR=5, INIW=28, SMR=6, SMLIM=127, APM=1, SECIM=3, CHK=1, ONCE=0, APMR=6, GIR=0, SMB=0, INIB=0; static double DLT=0.4;
static u32 mt[MX], mk[MX]; static int nt, nk;
static i32 ST[4096]; static i32 SQ[8192];
static inline int squash(int x){ x+=4096; if(x<1)x=1; if(x>8191)x=8191; return SQ[x]; }
static inline i32 mf(i32 x,i32 y){ return (i32)(((i64)x*y)>>16); }
static int harf(int by){ return (by>='a'&&by<='z')||(by>='A'&&by<='Z')||by>=192||by=='_'||(by>='0'&&by<='9'); }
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
static int maskeoku(char*s,u32*m){ int n=0; while(*s){ u32 x=0; while(*s&&*s!=','){ if(*s=='.'||*s=='-'){s++;continue;} x|=1u<<strtol(s,&s,10); } m[n++]=x; if(*s==',')s++; } return n; }
static int ORTAK=0, AGAC=0, ESIK=0, ESIK2=0; static i64 atla2;  static i64 atla_;  static int HK[256],HL[256]; // kod ve boy
static void huffman(void){ double fr[512]; int ust[512],kul[512]; int n=256; for(int i=0;i<256;i++)fr[i]=0; for(int i=0;i<N;i++) if(TIP[i]!=1) fr[B[i]]++; for(int i=0;i<256;i++){ if(!fr[i])fr[i]=0.01; kul[i]=0; }
  while(n<511){ int a=-1,b=-1; for(int i=0;i<n;i++) if(!kul[i]){ if(a<0||fr[i]<fr[a]){b=a;a=i;} else if(b<0||fr[i]<fr[b])b=i; } fr[n]=fr[a]+fr[b]; kul[a]=kul[b]=1; kul[n]=0; ust[a]=ust[b]=n; n++; }
  int say[64]={0}; for(int i=0;i<256;i++){ int L=0,j=i; while(j<510){ j=ust[j]; L++; } HL[i]=L; say[L]++; }
  // kanonik kod: kısa kodlar önce; aynı boyda harf sırasıyla
  int kod=0; for(int L=1;L<64;L++){ kod<<=1; for(int i=0;i<256;i++) if(HL[i]==L){ HK[i]=kod++; } if(kod>(1<<30))break; }
}
static i32 W[4][1<<16][MX*2+1]; static u32 *T; static u32 SM[MX][65536]; static i32 AP[2][1<<16][33]; static double maliyet[8]; static i64 karar;
static u8 NEX[65536]; // DUR 5: durum*2+bit -> yeni durum
static int gun(int s,int bit){
  if(DUR<=3){ if(!s)s=1; s=s*2+bit; if(s>255)s=(s&127)|128; return s; }
  int n0=s>>4,n1=s&15; int *a=bit?&n1:&n0,*b=bit?&n0:&n1; if(*a<15)++*a; if(*b>2){ int y=(*b+3)>>1; *b=y<*b?y:*b-1; }
  return n0<<4|n1; }
static double calistir(void){
  int top=1<<LOG; memset(T,0,(size_t)top*8); double t=0; memset(maliyet,0,sizeof maliyet); karar=0;
  for(int s=0;s<256;s++)for(int b=0;b<2;b++)NEX[s*2+b]=gun(s,b);
  for(int i=0;i<4;i++)for(int j=0;j<65536;j++)for(int k=0;k<MX*2+1;k++)W[i][j][k]=65536*INIW/100;
  for(int i=0;i<MX;i++)for(int j=0;j<65536;j++){ int s=j&255; double a=DLT,b=DLT; if(DUR<=3){ if(s>1){ int hb=31-__builtin_clz(s); for(int q=0;q<hb;q++){ double w=pow(0.8,q); if(s>>q&1)a+=w; else b+=w; } } } else { a+=s&15; b+=s>>4; } SM[i][j]=((u32)(4194303*a/(a+b))<<10)|INIB; }
  for(int m=0;m<2;m++)for(int i=0;i<65536;i++)for(int j=0;j<33;j++)AP[m][i][j]=squash((j-16)*128)*16;
  int seg=0; int isabet=0;
  for(int i=0;i<N;i++){
    while(seg+1<nseg&&i>=basla[seg+1])seg++;
    u32*f=F[i]; int kodmu=TIP[i]==1; u32*m=kodmu?mk:mt; int n=kodmu?nk:nt; int sinif=kodmu?1:0; int of=kodmu?20:0;
    u32 h[MX]; for(int j=0;j<n;j++){ u32 x=(j+of+1)*0x9E3779B1u; for(u32 q=m[j];q;q&=q-1) { x=(x+f[__builtin_ctz(q)]+1)*0x2F0B4C47u; x^=x>>15; } h[j]=x; }
    int by=B[i]; int c1=f[0]; int bekl=kodmu?f[28]:f[18], ml=kodmu?f[29]:f[19]; 
    int aday=f[30], amert=f[31]; int agac=AGAC&&!kodmu; int kl=HL[by],kk=HK[by],dr=0; int c0=(ONCE&&aday<256&&amert>=ONCE)?0:1; if(ONCE>6){ aday=bekl; c0=ml>=ONCE?0:1; } 
    while(agac?dr<kl:c0<256){
      int bit, b=c0?7-(31-__builtin_clz(c0)):8; if(agac){ bit=kk>>(kl-1-dr)&1; dr++; b=7; } else if(c0)bit=by>>b&1; else bit=aday==by;
      int dug=c0?c0:256+aday; karar++;
      i32 st[MX*2+1]; int ni=0; u32*sl[MX]; int dolu=0; u32*sm[MX];
      for(int j=0;j<n;j++){ u32 x=(h[j]+dug*0x3D4D51CBu); x^=x>>15; x*=0x9E3779B1u; x^=x>>13; u32*q=T+2*(size_t)(x>>(32-LOG)); u32 ck=(x*0x2F0B4C47u>>8)&0xffff; 
        if(CHK&&(q[1]>>16)!=ck){ q[0]=0x80000000u; q[1]=ck<<16; } else if(!q[0]) q[0]=0x80000000u; sl[j]=q; 
        int s=q[1]&0xffff; int cn=q[0]&1023; if(cn)dolu++;
        if(DUR==1||DUR==3||DUR==6) st[ni++]=cn?ST[q[0]>>20]:0;
        if(DUR>=2){ int sx=s; if(SMB==1)sx|=(c0==0)<<8; if(SMB==2)sx|=(c0?b:8)<<8; if(SMB==3)sx|=(c0==0?1+amert:0)<<8; sm[j]=&SM[j+of][sx]; int v=ST[*sm[j]>>20]; st[ni++]=v; if(GIR==1){ st[ni++]=(int)((*sm[j]>>20)-2048)>>2; } if(GIR==2){ int z=ST[*sm[j]>>20]; st[ni++]=(s>>4)==0||(s&15)==0?(s?z:0):0; } } }
      int eb=-1; u32*mp=0; if(agac?(bekl<256&&ml&&HL[bekl]>=dr&&((1<<(dr-1))|(HK[bekl]>>(HL[bekl]-dr+1)))==c0):(c0&&bekl<256&&ml&&((bekl|256)>>(b+1))==c0)){ eb=agac?HK[bekl]>>(HL[bekl]-dr)&1:bekl>>b&1; mp=&SM[of+19][ml]; int v=ST[*mp>>20]; st[ni++]=eb?v:-v; } else st[ni++]=0;
      int s1=c0, s2=c0?c1:256+c1, s3=dolu; if(kodmu) { s2=c0?f[8]*256+c0:1024+f[8]*32+(f[9]&31); s1=(f[9]&31)<<2|f[8]; if(!c0)s1+=1024; } if(!c0) s3=64+amert*16+isabet;
      int sec[4]={ (sinif<<12)|s1, (sinif<<12)|s2, (sinif<<12)|s3, 0 };
      int xs[4],ps[4],tx=0,nn=0; 
      for(int m2=0;m2<4;m2++) if(SECIM>>m2&1){ i32*w=W[m2][sec[m2]]; int d=0; for(int j=0;j<ni;j++) d+=mf(w[j],st[j]*16); xs[m2]=d; ps[m2]=squash(d>>4); tx+=d; nn++; } if(ORTAK){ for(int m2=0;m2<4;m2++)ps[m2]=squash(tx/nn>>4); }
      int x=tx/nn>>4; int p=squash(x); int pf=p;
      if(APM){ int q=x+2048; if(q<0)q=0; if(q>4095)q=4095; int lo=q>>7,wt=q&127; i32*e=AP[0][sinif<<12|(c0?c0:512+amert*16+isabet)]; i32*e2=AP[1][(c0|c1<<8)&0xffff]; int pa=(e[lo]*(128-wt)+e[lo+1]*wt)>>11; int pb=(e2[lo]*(128-wt)+e2[lo+1]*wt)>>11; pf=(p*2+pa+pb)>>2; int g=bit?1048575:0; e[lo]+=(g-e[lo])>>APMR; e[lo+1]+=(g-e[lo+1])>>APMR; e2[lo]+=(g-e2[lo])>>APMR; e2[lo+1]+=(g-e2[lo+1])>>APMR; }
      if(pf<16)pf=16; if(pf>65520)pf=65520;
      { double z=-log2(bit?pf/65536.0:1-pf/65536.0); maliyet[seg]+=z; HM[i]+=z; }
      for(int m2=0;m2<4;m2++) if(SECIM>>m2&1){ int e=((bit<<16)-ps[m2]); if(abs(e)<ESIK){ atla_++; continue; } e=e*LR>>10; i32*w=W[m2][sec[m2]]; for(int j=0;j<ni;j++) w[j]+=mf(st[j]*4,e); }
      int gunc=abs((bit<<16)-pf)>=ESIK2; if(!gunc)atla2++; if(gunc) for(int j=0;j<n;j++){ u32*q=sl[j]; int s=q[1]&0xffff; int cn=q[0]&1023; i32 p22=q[0]>>10; p22+=((bit?0x3fffff:0)-p22)*2/(2*cn+3); if(cn<LIM)cn++; q[0]=(u32)p22<<10|cn;
        if(DUR>=2){ u32 v=*sm[j]; int k=v&1023; p22=v>>10; p22+=((bit?0x3fffff:0)-p22)/(k+1.5); if(k<SMLIM)k++; *sm[j]=(u32)p22<<10|k; q[1]=(q[1]&0xffff0000u)|NEX[s*2+bit]; } }
      if(mp){ u32 v=*mp; int k=v&1023; i32 p22=v>>10; int ok=eb==bit; p22+=((ok?0x3fffff:0)-p22)/(k+1.5); if(k<255)k++; *mp=(u32)p22<<10|k; }
      if(!c0){ isabet=(isabet*2+bit)&15; if(bit)break; c0=1; } else c0=c0*2+bit; if(agac&&c0>=512) c0=256+(c0&255);
    }
  }
  for(int i=0;i<nseg;i++) t+=maliyet[i]; return t/8;
}
int main(int c,char**v){
  for(int i=0;i<4096;i++){ double p=(i+0.5)/4096; ST[i]=(int)lround(log(p/(1-p))*256); }
  for(int i=0;i<8192;i++){ double x=(i-4096)/256.0; SQ[i]=(int)(65536/(1+exp(-x))); if(SQ[i]>65535)SQ[i]=65535; if(SQ[i]<1)SQ[i]=1; }
  nt=maskeoku("0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,8,8.9,0.11",mt); nk=maskeoku("8,8.9,8.9.10,8.9.10.11,8.0,8.0.1,8.0.1.2,8.0.1.2.3,8.12,8.9.12,8.3",mk);
  B=calloc(1<<20,1); TIP=calloc(1<<20,1);
  for(int i=1;i<c;i++){ char*e=strchr(v[i],'='); if(!e)continue; *e++=0; char*a=v[i]; int x=atoi(e);
    if(!strcmp(a,"kod")||!strcmp(a,"metin")||!strcmp(a,"veri")){ FILE*f=fopen(e,"rb"); if(!f){perror(e);return 1;} basla[nseg]=N; segad[nseg++]=strdup(a); int k=fread(B+N,1,(1<<20)-N,f); memset(TIP+N,a[0]=='k'?1:a[0]=='v'?2:0,k); N+=k; fclose(f); }
    else if(!strcmp(a,"mt"))nt=maskeoku(e,mt); else if(!strcmp(a,"mk"))nk=maskeoku(e,mk);
    #define A(ad,d) else if(!strcmp(a,ad))d=x;
    A("log",LOG) A("lim",LIM) A("lr",LR) A("dur",DUR) A("w",INIW) A("smr",SMR) A("smlim",SMLIM) A("apm",APM) A("apmr",APMR) A("sec",SECIM) A("chk",CHK) A("once",ONCE) A("gir",GIR) A("smb",SMB) A("inib",INIB) A("agac",AGAC) A("esik",ESIK) A("ortak",ORTAK) A("esik2",ESIK2) else if(!strcmp(a,"dlt"))DLT=atof(e); else { printf("? %s\n",a); return 1; }
  }
  F=calloc(N+1,sizeof*F); HM=calloc(N+1,4); T=malloc((size_t)8<<LOG); ozellikler(); huffman();
  double t=calistir(); printf("%.0f :",t); for(int i=0;i<nseg;i++)printf(" %s %.0f",segad[i],maliyet[i]/8); printf("  karar/bayt %.2f atlanan %.3f %.3f\n",(double)karar/N,(double)atla_/karar/(__builtin_popcount(SECIM)),(double)atla2/karar);
  if(getenv("DOK")){ FILE*f=fopen(getenv("DOK"),"wb"); fwrite(HM,4,N,f); fclose(f);}
}
