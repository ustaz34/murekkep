// Deney 4: son biçime yakın motor + bağlam araması
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <time.h>
typedef uint32_t u32; typedef int32_t i32; typedef uint8_t u8; typedef int64_t i64; typedef uint64_t u64; typedef uint16_t u16;
#define NF 32
#define MX 32
static u8 *B; static int N; static u32 (*F)[NF]; static u8 *TIP;
static int basla[8], nseg; static char *segad[8]; static float *HM;
static int LOG=22, LR=1000, INIW=20, SMLIM=255, APM=1, SETS=7, APMR=6, AGAC=1, ESIK=512, SMI=0, CIFT=1, APMP=2; static double DLT=0.4;
static u32 mt[MX], mk[MX]; static int nt, nk;
static i32 ST[4096]; static i32 SQ[8192]; static float LG[65537];
static inline int squash(int x){ x+=4096; if(x<1)x=1; if(x>8191)x=8191; return SQ[x]; }
static inline i32 mf(i32 x,i32 y){ return (i32)(((i64)x*y)>>16); }
static int harf(int by){ return (by>='a'&&by<='z')||(by>='A'&&by<='Z')||by>=192||by=='_'||(by>='0'&&by<='9'); }
#include "ozellik.h"
static int maskeoku(char*s,u32*m){ int n=0; while(*s){ u32 x=0; while(*s&&*s!=','){ if(*s=='.'||*s=='-'){s++;continue;} x|=1u<<strtol(s,&s,10); } m[n++]=x; if(*s==',')s++; } return n; }
static void maskeyaz(FILE*f,u32*m,int n){ for(int j=0;j<n;j++){ if(j)fputc(',',f); int ilk=1; for(int q=0;q<32;q++) if(m[j]>>q&1){ fprintf(f,ilk?"%d":".%d",q); ilk=0; } } }
// ---- ağaç
static int HL[256]; static u32 HK[256]; static u8 YOL[256][64]; static u16 NOD[256][64]; // her harfin kararları ve düğüm numaraları
static int ndug;
static void agac_kur(void){ double fr[512]; int ust[512],kul[512]; int n=256; for(int i=0;i<256;i++)fr[i]=0; for(int i=0;i<N;i++) if(TIP[i]!=1) fr[B[i]]++; for(int i=0;i<256;i++){ if(!fr[i])fr[i]=0.01; kul[i]=0; }
  if(AGAC){ while(n<511){ int a=-1,b=-1; for(int i=0;i<n;i++) if(!kul[i]){ if(a<0||fr[i]<fr[a]){b=a;a=i;} else if(b<0||fr[i]<fr[b])b=i; } fr[n]=fr[a]+fr[b]; kul[a]=kul[b]=1; kul[n]=0; ust[a]=ust[b]=n; n++; }
   for(int i=0;i<256;i++){ int L=0,j=i; while(j<510){ j=ust[j]; L++; } HL[i]=L; }
   u32 kod=0; for(int L=1;L<40;L++){ kod<<=1; for(int i=0;i<256;i++) if(HL[i]==L) HK[i]=kod++; } }
  else for(int i=0;i<256;i++){ HL[i]=8; HK[i]=i; }
  // düğüm numaraları: (derinlik, önek) -> sıra
  typedef struct{int d;u32 k;}DK; static DK dk[600]; ndug=0;
  for(int i=0;i<256;i++) for(int d=0;d<HL[i];d++){ u32 k=HK[i]>>(HL[i]-d); int j; for(j=0;j<ndug;j++) if(dk[j].d==d&&dk[j].k==k)break; if(j==ndug){ dk[ndug].d=d; dk[ndug++].k=k; } YOL[i][d]=HK[i]>>(HL[i]-1-d)&1; NOD[i][d]=j; }
}
static i32 W[4][4096][MX+2]; static u32 *T; static i32 SMP[MX*2][256]; static u8 SMN[MX*2][256]; static i32 SM0[MX*2][256]; static i32 AP[2][1<<16][33]; static double maliyet[8]; static i64 karar,guncel,atlaw;
static u8 NEX[512]; static int REC[1024];
static int gun(int s,int bit){ int n0=s>>4,n1=s&15; int *a=bit?&n1:&n0,*b=bit?&n0:&n1; if(*a<15)++*a; if(*b>2){ int y=(*b+3)>>1; *b=y<*b?y:*b-1; } return n0<<4|n1; }
static double calistir(double sinir){
  u32 tm=(1u<<LOG)-1; memset(T,0,(size_t)4<<LOG); double t=0; memset(maliyet,0,sizeof maliyet); karar=guncel=0;
  for(int s=0;s<256;s++)for(int b=0;b<2;b++)NEX[s+b*256]=gun(s,b);
  int nset=__builtin_popcount(SETS); for(int i=0;i<4;i++)for(int j=0;j<4096;j++)for(int k=0;k<MX+2;k++)W[i][j][k]=65536*INIW/100/nset;
  for(int i=0;i<MX*2;i++)for(int s=0;s<256;s++){ double a=DLT+(s&15),b=DLT+(s>>4); SMP[i][s]=(i32)(a/(a+b)*(1<<28)); SMN[i][s]=0; }
  if(APM) for(int m=0;m<2;m++)for(int i=0;i<65536;i++)for(int j=0;j<33;j++)AP[m][i][j]=squash((j-16)*128)*16;
  int seg=0; double top=0;
  for(int i=0;i<N;i++){
    while(seg+1<nseg&&i>=basla[seg+1])seg++;
    u32*f=F[i]; int kodmu=TIP[i]==1; u32*m=kodmu?mk:mt; int n=kodmu?nk:nt; int of=kodmu?MX:0;
    u32 h[MX]; for(int j=0;j<n;j++){ u32 x=(j+1)*0x9E3779B1u; for(u32 q=m[j];q;q&=q-1) { x=(x+f[__builtin_ctz(q)]+1)*0x2F0B4C47u; x^=x>>15; } h[j]=x; }
    int by=B[i]; int c1=f[0]; int bekl=kodmu?f[28]:f[18], ml=kodmu?f[29]:f[19]; int dolu=0;
    int boy=kodmu?8:HL[by]; int c0=1; u32*g[MX]; int nd=1; 
    int bb=kodmu?8:HL[bekl&255]; int es=bekl<256&&ml>0;
    for(int d=0;d<boy;d++){
      int bit=kodmu?by>>(7-d)&1:YOL[by][d]; int no=kodmu?c0:NOD[by][d]; karar++;
      if(!(d&1)){ dolu=0; nd=1; u32 ek=c0*0x3D4D51CBu; for(int j=0;j<n;j++){ u32 x=h[j]+ek; u32*q=T+(x>>(32-LOG)); if((*q^x)&255){ *q=x&255; } else dolu++; g[j]=q; } }
      i32 st[MX+2]; u8*sp[MX]; int ss[MX]; int ni=n;
      i32*w0=W[0][(kodmu?512:0)|no],*w1=W[1][kodmu?1024|f[8]<<8|c0:c1],*w2=W[2][(kodmu?512:0)|dolu<<1|(d&1)],*w3=W[3][(kodmu?512:0)|ml];
      int dt=0; for(int j=0;j<n;j++){ u8*q=(u8*)g[j]+nd; sp[j]=q; int s=*q; ss[j]=s; int v=ST[SMP[of+j][s]>>16]; st[j]=v; int w=0; if(SETS&1)w+=w0[j]; if(SETS&2)w+=w1[j]; if(SETS&4)w+=w2[j]; if(SETS&8)w+=w3[j]; dt+=mf(w,v<<4); }
      int eb=-1; int ms=0; if(es){ int e2=kodmu?bekl>>(7-d)&1:(d<bb?YOL[bekl][d]:0); int uy=kodmu?((bekl|256)>>(8-d))==c0:(d<bb&&NOD[bekl][d]==no); if(uy){ eb=e2; ms=ST[SMP[of+MX-1][ml]>>16]; if(!eb)ms=-ms; } else es=0; }
      st[ni]=ms; { int w=0; if(SETS&1)w+=w0[ni]; if(SETS&2)w+=w1[ni]; if(SETS&4)w+=w2[ni]; if(SETS&8)w+=w3[ni]; dt+=mf(w,ms<<4); } ni++;
      int x=dt>>4; int p=squash(x); int pf=p; i32*e=0,*e2=0; int wt=0;
      if(APM){ int q=x+2048; if(q<0)q=0; if(q>4095)q=4095; int lo=q>>7; wt=q&127; e=AP[0][(kodmu?512:0)|no]+lo; e2=AP[1][(no|c1<<8)&0xffff]+lo; int pa=(e[0]*(128-wt)+e[1]*wt)>>11; int pb=(e2[0]*(128-wt)+e2[1]*wt)>>11; pf=(p*2+pa+pb)>>2; }
      if(pf<16)pf=16; if(pf>65520)pf=65520;
      { float z=LG[bit?pf:65536-pf]; maliyet[seg]+=z; top+=z; if(HM)HM[i]+=z; }
      int er=(bit<<16)-p; if(abs((bit<<16)-pf)>=ESIK){ guncel++; er=er*LR>>10; 
        for(int j=0;j<ni;j++){ int dl=mf(st[j]*4,er); if(SETS&1)w0[j]+=dl; if(SETS&2)w1[j]+=dl; if(SETS&4)w2[j]+=dl; if(SETS&8)w3[j]+=dl; }
        int hd=bit<<28; for(int j=0;j<n;j++){ i32*q=&SMP[of+j][ss[j]]; u8*k=&SMN[of+j][ss[j]]; *q+=(hd-*q)/(*k+1.5); if(*k<SMLIM)++*k; *sp[j]=NEX[bit*256+ss[j]]; }
        if(eb>=0){ i32*q=&SMP[of+MX-1][ml]; u8*k=&SMN[of+MX-1][ml]; *q+=((eb==bit?1<<28:0)-*q)/(*k+1.5); if(*k<SMLIM)++*k; }
        if(APM){ int gg=bit?1048575:0; e[0]+=(gg-e[0])>>APMR; e[1]+=(gg-e[1])>>APMR; e2[0]+=(gg-e2[0])>>APMR; e2[1]+=(gg-e2[1])>>APMR; } }
      nd=2+bit; c0=c0*2+bit;
    }
    if(top>sinir*8)return 1e9;
  }
  for(int i=0;i<nseg;i++) t+=maliyet[i]; return t/8;
}
static u64 rs=88172645463325252ull; static u32 rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return rs>>16; }
int main(int c,char**v){
  for(int i=0;i<4096;i++){ double p=(i+0.5)/4096; ST[i]=(int)lround(log(p/(1-p))*256); }
  for(int i=0;i<8192;i++){ double x=(i-4096)/256.0; SQ[i]=(int)(65536/(1+exp(-x))); if(SQ[i]>65535)SQ[i]=65535; if(SQ[i]<1)SQ[i]=1; }
  for(int i=0;i<=65536;i++) LG[i]=i?-log2(i/65536.0):20;
  nt=maskeoku("0,0.1,0.1.2,0.1.2.3,0.1.2.3.4.5,8,8.9,0.11",mt); nk=maskeoku("8,8.9,8.9.10,8.9.10.11,8.0,8.0.1,8.0.1.2,8.0.1.2.3,8.12,8.9.12,8.3",mk);
  B=calloc(1<<20,1); TIP=calloc(1<<20,1); int ara=0; char*cik=0; int hedefn=0; char*yasak="";
  for(int i=1;i<c;i++){ char*e=strchr(v[i],'='); if(!e)continue; *e++=0; char*a=v[i]; int x=atoi(e);
    if(!strcmp(a,"kod")||!strcmp(a,"metin")||!strcmp(a,"veri")){ FILE*f=fopen(e,"rb"); if(!f){perror(e);return 1;} basla[nseg]=N; segad[nseg++]=strdup(a); int k=fread(B+N,1,(1<<20)-N,f); memset(TIP+N,a[0]=='k'?1:a[0]=='v'?2:0,k); N+=k; fclose(f); }
    else if(!strcmp(a,"mt"))nt=maskeoku(e,mt); else if(!strcmp(a,"mk"))nk=maskeoku(e,mk);
    #define A(ad,d) else if(!strcmp(a,ad))d=x;
    A("log",LOG) A("lr",LR) A("w",INIW) A("smlim",SMLIM) A("apm",APM) A("apmr",APMR) A("set",SETS) A("agac",AGAC) A("esik",ESIK) A("ara",ara) A("n",hedefn) A("tohum",rs) else if(!strcmp(a,"cik"))cik=e; else if(!strcmp(a,"yasak"))yasak=e; else if(!strcmp(a,"dlt"))DLT=atof(e); else { printf("? %s\n",a); return 1; }
  }
  F=calloc(N+1,sizeof*F); T=malloc((size_t)4<<LOG); ozellikler(); agac_kur(); if(getenv("DOK"))HM=calloc(N+1,4);
  if(ara){ // bağlam araması: ara=saniye; hem metin hem kod varsa hangisi bozulursa o maskeler
    int kodmu=0; for(int i=0;i<nseg;i++) if(segad[i][0]=='k'&&nseg==1)kodmu=1; u32*m=kodmu?mk:mt; int*n=kodmu?&nk:&nt; u32 izin=~0u; { u32 y[1]; if(*yasak){ maskeoku(yasak,y); izin=~y[0]; } } if(kodmu)izin&=(1u<<28)-1;
    if(cik){ FILE*f=fopen(cik,"r"); if(f){ static char sat[4096]; if(fgets(sat,4096,f)){ sat[strcspn(sat,"\n ")]=0; if(*sat)*n=maskeoku(sat,m); } fclose(f);} }
    time_t t0=time(0); 
    double en=calistir(1e9); printf("başlangıç n=%d %.0f\n",*n,en); fflush(stdout); int den=0;
    while(time(0)-t0<ara){
      u32 yed[MX]; int yn=*n; memcpy(yed,m,sizeof yed); int tur=rnd()%10; int j=rnd()%*n; char*ad="";
      if(*n<hedefn){ // yeni bağlam: var olanın türevi ya da rastgele
        u32 y=m[rnd()%*n]; int k=1+rnd()%3; if(rnd()%4==0)y=kodmu?1u<<8:0; while(k--){ int q; do q=rnd()%32; while(!(izin>>q&1)); y^=1u<<q; } m[(*n)++]=y&izin; ad="ekle"; }
      else if(tur<6){ int k=1+(rnd()%3==0); while(k--){ int q; do q=rnd()%32; while(!(izin>>q&1)); m[j]^=1u<<q; } ad="çevir"; }
      else if(tur<8){ // bir özelliği başkasıyla değiştir
        int q,r; if(!m[j])continue; do q=rnd()%32; while(!(m[j]>>q&1)); do r=rnd()%32; while(!(izin>>r&1)||(m[j]>>r&1)); m[j]^=1u<<q|1u<<r; ad="değiş"; }
      else { u32 y=m[rnd()%*n]; int k=1+rnd()%2; while(k--){ int q; do q=rnd()%32; while(!(izin>>q&1)); y^=1u<<q; } m[j]=y; ad="yerine"; }
      int ayni=0; for(int a=0;a<*n;a++)for(int b=0;b<a;b++)if(m[a]==m[b])ayni=1; 
      if(ayni){ memcpy(m,yed,sizeof yed); *n=yn; continue; }
      double t=calistir(yn<*n?en-15:en); den++;
      if(t<en-(yn<*n?15:0)){ en=t; printf("%5ld %5d %s n=%d %.1f ",time(0)-t0,den,ad,*n,en); maskeyaz(stdout,m,*n); printf("\n"); fflush(stdout); if(cik){ FILE*f=fopen(cik,"w"); maskeyaz(f,m,*n); fprintf(f,"\n%.0f\n",en); fclose(f);} }
      else { memcpy(m,yed,sizeof yed); *n=yn; }
    }
    return 0; }
  double t=calistir(1e9); printf("%.0f :",t); for(int i=0;i<nseg;i++)printf(" %s %.0f",segad[i],maliyet[i]/8); printf("  karar/bayt %.2f güncelleme %.3f\n",(double)karar/N,(double)guncel/karar);
  if(getenv("DOK")){ FILE*f=fopen(getenv("DOK"),"wb"); fwrite(HM,4,N,f); fclose(f);}
}
