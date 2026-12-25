// Hızlı deney kitaplığı: her bağlamın tahmin akışı ayrı hesaplanır, karıştırıcı akışlar üstünde koşar.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <immintrin.h>
typedef uint32_t u32; typedef int32_t i32; typedef uint8_t u8; typedef int64_t i64; typedef uint64_t u64; typedef uint16_t u16; typedef int16_t i16;
#define NF 128
static u8 *B; static int N, TT, KOD; static u32 *F[NF];
static u8 *BIT,*DR; static u16 *NO; static u32 *C0; static i32 *BY; static i32 *ILK; // karar dizileri; ILK: baytın ilk kararı
static float ST[4096], SQ[8193], LG[4097]; static int ndug;
static int HL[256]; static u32 HK[256]; static u8 YOL[256][64]; static u16 NOD[256][64];
static u8 SNF[256],HRF[256]; static int snf_var=0;
void sinif_ver(const u8*s,const u8*h){ memcpy(SNF,s,256); memcpy(HRF,h,256); snf_var=1; }
static int harf(int by){ if(snf_var)return HRF[by]; return (by>='a'&&by<='z')||(by>='A'&&by<='Z')||by>=192||by=='_'||(by>='0'&&by<='9'); }
static u32 kar(u32 h,u32 x){ h=(h+x+1)*0x2F0B4C47u; return h^h>>15; }
static int sinif(int by){ if(snf_var)return SNF[by]; return (by>='a'&&by<='z')||by>=224||by=='_'?1:(by>='A'&&by<='Z')||by>=192?2:(by>='0'&&by<='9')?3:by==' '?4:by==10?5:by=='('||by=='['||by=='{'?6:by==')'||by==']'||by=='}'?7:0; }
static int kucuk(int c){ return (c>='A'&&c<='Z')||(c>=192&&c<=222)?c+32:c; }
#define C(k) (i>=(k)?B[i-(k)]:0)
static void eslesme(int a,int b,int enaz,int kod){ static int mh[1<<18]; memset(mh,0,sizeof mh); int mlen=0,mptr=0; 
  for(int i=0;i<N;i++){ F[a][i]=mlen>0?B[mptr]:256; F[b][i]=mlen>31?31:mlen; int by=B[i]; if(mlen>0&&B[mptr]==by){ mlen++; mptr++; } else mlen=0;
    if(i>=enaz-1){ u32 h=kod?(i&3)*0x1234567:0; for(int k=0;k<enaz;k++) h=(h+B[i-k]+1)*0x2F0B4C47u; h>>=14; if(!mlen){ mptr=mh[h]; if(mptr){ while(mlen<40&&mptr-mlen-1>=0&&B[mptr-1-mlen]==B[i-mlen])mlen++; if(mlen<enaz)mlen=0; } } mh[h]=i+1; } } }
static void ozellik_metin(void){
  u32 w[8]={0},wk[3]={0}; u32 satirilk=0,oncekiilk=0,sekil=0,nokt=0; int ls=0,pls=0,girinti=0,ogirinti=0,bosluklu=1,soz=0,wl=0,ilkh=0; int kip=0; struct{u32 ad;int arg;}pr[64]; int pd=0; memset(pr,0,sizeof pr); static u32 t1[256],t2[65536]; memset(t1,0,sizeof t1); memset(t2,0,sizeof t2); u32 sonad=0; u32 esit=0; u32 HA[5]={0}; u32 isk[8]={0}; int sontur=0; static u32 ps[256],ss[256]; memset(ps,0,sizeof ps); memset(ss,0,sizeof ss);
  u32 satir=0; u32 jt=0; int ohrf=0; u32 cagri=0; int eyer=0; static int em[1<<18]; memset(em,0,sizeof em); u32 ks=0; u32 cw=0; int basta=1; u32 sonharfli=0;
  for(int i=0;i<N;i++){ u32 f[NF]={0}; for(int k=0;k<12;k++)f[k]=C(k+1); int col=i-ls;
    f[12]=w[0]; f[13]=w[1]; f[14]=w[2]; f[15]=HA[0]; f[16]=HA[1]; f[17]=HA[2]; f[18]=(pls+col<ls)?B[pls+col]:0; f[19]=(pls+col+1<ls)?B[pls+col+1]:0; f[20]=(col>0&&pls+col-1<ls)?B[pls+col-1]:0; f[21]=col>255?255:col; f[22]=girinti; f[23]=satirilk; f[24]=ilkh; f[25]=nokt&255; f[26]=nokt&0xffff; f[27]=nokt&0xffffff; f[30]=kip; f[31]=pr[pd].ad; f[32]=pd; f[33]=pr[pd].arg; f[34]=soz; f[35]=oncekiilk; f[36]=ogirinti; f[37]=sekil&7; f[38]=sekil>>3&7; f[39]=sekil>>6&7; f[40]=sekil&0x3f; f[41]=sekil&0x1ff; f[42]=sekil&0xfff; f[43]=sekil&0x7fff; f[44]=sekil&0xffffff; f[45]=t1[C(1)]&255; f[46]=t1[C(1)]&0xffff; f[47]=t2[C(1)|C(2)<<8]&255; f[48]=t2[C(1)|C(2)<<8]&0xffff; f[49]=wl; f[50]=bosluklu; f[51]=wk[0]; f[52]=esit; f[53]=sonad; f[54]=C(1)>>4; f[55]=C(2)>>4; f[56]=C(3)>>4; f[57]=C(1)>>5; f[58]=w[3]; f[59]=w[4];
    f[64]=isk[0]*77+isk[1]; f[65]=(isk[0]*77+isk[1])*77+isk[2]; f[66]=f[65]*77+isk[3]; f[67]=(f[66]*77+isk[4])*77+isk[5]; f[68]=ps[soz&255]; f[69]=satir; f[70]=isk[0]; f[71]=isk[1]; f[72]=HA[3]; f[73]=col&3; f[74]=C(1)==C(2); f[75]=wk[1]; f[76]=i&1; f[77]=pr[pd>0?pd-1:0].ad;
    f[80]=jt&255; f[81]=jt&0xffff; f[82]=jt&0xffffff; f[83]=jt; f[84]=cagri; f[85]=ks&0xfff; f[86]=ks&0x3ffff; f[87]=eyer?B[eyer]:0; f[88]=ks&0x3f; f[89]=ks&0x1ff; f[90]=ks&0x7fff; f[91]=ks&0xffffff; f[92]=basta; f[93]=kip*2+basta; f[94]=sekil; f[95]=ks;
    for(int k=0;k<NF;k++) if(k<28||(k>=30&&k<60)||k>=64) F[k][i]=f[k];
    int by=B[i]; t1[C(1)]=t1[C(1)]<<8|by; t2[C(1)|C(2)<<8]=t2[C(1)|C(2)<<8]<<8|by;
    if(harf(by)&&!harf(C(1))){ for(int k=4;k>0;k--)HA[k]=HA[k-1]; HA[0]=0; } for(int k=0;k<5;k++)HA[k]=kar(HA[k],by); satir=kar(satir,by);
    if(harf(by)){ w[0]=(w[0]+by+1)*0x2F0B4C47u; wk[0]=(wk[0]+kucuk(by)+1)*0x2F0B4C47u; wl++; } else { if(w[0]){ if(!satirilk)satirilk=w[0]; for(int k=5;k>0;k--)w[k]=w[k-1]; wk[1]=wk[0]; ss[soz&255]=w[0]; soz++; sonad=w[1]; } w[0]=0; wk[0]=0; wl=0; if(by!=' ')nokt=nokt<<8|by; }
    int sn=sinif(by); sekil=sekil<<3|sn;
    { int hh=harf(by); if(!(hh&&ohrf)&&!(by==' '&&(jt&255)==' ')) jt=jt<<8|(hh?sn:by); if(sn!=(ks&7)) ks=ks<<3|sn; if(by=='('||by=='['||by=='{')cagri=w[1]*31+by; if(by==')'||by==']'||by=='}'||by==10)cagri=0; ohrf=hh; if(by!=' ')basta=0; if(by==10)basta=1; }
    { if(eyer){ if(B[eyer]==by)eyer++; else eyer=0; } if(i>=4){ u32 h=0; for(int k=0;k<5;k++)h=(h+B[i-k])*0x2F0B4C47u; h>>=14; if(!eyer)eyer=em[h]; em[h]=i+1; } }
    { int rk=by>='0'&&by<='9'; int tur=(harf(by)&&!rk)||(rk&&sontur=='a')?'a':rk?'0':by; if(!((tur=='a'||tur=='0'||tur==' ')&&tur==sontur)){ for(int k=7;k>0;k--)isk[k]=isk[k-1]; isk[0]=tur; } sontur=tur; }
    if(by=='='&&!esit)esit=w[1];
    int ac=by=='('||by=='['||by=='{', kap=by==')'||by==']'||by=='}'; if(ac&&pd<63){ pd++; pr[pd].ad=(C(1)!=' '&&harf(C(1))?w[1]:0)*31+by; pr[pd].arg=0; } if(kap&&pd>0)pd--; if(by==',')pr[pd].arg++;
    if(kip==0&&by=='#')kip=1; else if(kip==0&&by=='"')kip=2; else if(kip==2&&by=='"')kip=0;
    if(bosluklu&&by!=' '&&by!=10)ilkh=by;
    if(by==10){ pls=ls; ls=i+1; ogirinti=girinti; girinti=0; bosluklu=1; oncekiilk=satirilk; satirilk=0; pd=0; pr[0].arg=0; soz=0; kip=0; ilkh=0; esit=0; satir=0; memcpy(ps,ss,sizeof ps); memset(ss,0,sizeof ss); } else if(bosluklu){ if(by==' ')girinti++; else bosluklu=0; }
  }
  eslesme(28,29,5,0); eslesme(60,61,8,0); eslesme(62,63,3,0);
}
static void ozellik_kod(void){ u32 kg=0; u32 songor[32]={0}; u32 yazan[256]={0}; u32 oncekiuzun=0; int sonetiket=0;
  for(int i=0;i<N;i++){ u32 f[NF]={0}; int p=i&3; f[0]=p; for(int q=0;q<3;q++)f[1+q]=q<p?C(p-q):0; for(int q=0;q<5;q++)for(int z=0;z<4;z++)f[4+q*4+z]=C(p+4*(q+1)-z);
    // f[1..3]=k0 a0 b0; f[4..7]=k1 a1 b1 c1; 8..11 k2.. ; 12..15 k3..; 16..19 k4..; 20..23 k5..
    int k0=p?C(p)&31:0; f[24]=kg; f[25]=kg&0xffff; f[26]=kg&0xffffff; f[27]=oncekiuzun; f[30]=p?songor[k0]>>8&255:0; f[31]=p?songor[k0]>>16&255:0; f[32]=p?songor[k0]>>24:0; f[33]=f[4]&31; f[34]=f[8]&31; f[35]=f[1]&31; f[36]=yazan[f[5]]; f[37]=p>=2?yazan[f[2]]:0; f[38]=p>=3?yazan[f[3]]:0; 
    f[39]=f[5]-f[9]; f[40]=p>=2?f[2]-f[5]:0; f[41]=p>=3?f[3]-f[2]:0; f[42]=p>=3?f[3]==f[5]:0; f[43]=f[4]>>7; f[44]=(f[1]&31)>=24&&(f[1]&31)<=26; f[45]=C(1); f[46]=C(2); f[47]=C(3); f[48]=C(4); f[49]=C(5); f[50]=C(6); f[51]=C(8);
    int s=0; for(int q=0;q<5;q++){ int a=f[5+q*4]; if(a>s)s=a; } f[52]=s; f[53]=f[5]>f[9]?f[5]:f[9];
    for(int k=0;k<54;k++) if(k!=28&&k!=29) F[k][i]=f[k];
    if(p==3){ u32 v=C(3)|C(2)<<8|C(1)<<16|(u32)B[i]<<24; if(oncekiuzun){ oncekiuzun=0; } else { int k=v&31; kg=kg<<8|(v&255); songor[k]=v; yazan[v>>8&255]=k+1; oncekiuzun=k==2; } }
  } eslesme(28,29,4,1); eslesme(60,61,8,1); eslesme(62,63,6,1); }
static void agac_kur(int AGAC,const double*fr0){ double fr[512]; int ust[512],kul[512]; int n=256; for(int i=0;i<256;i++)fr[i]=0; for(int i=0;i<N;i++) fr[B[i]]++; for(int i=0;i<256;i++){ if(fr0)fr[i]=fr0[i]; if(!fr[i])fr[i]=0.01; kul[i]=0; }
  if(AGAC){ while(n<511){ int a=-1,b=-1; for(int i=0;i<n;i++) if(!kul[i]){ if(a<0||fr[i]<fr[a]){b=a;a=i;} else if(b<0||fr[i]<fr[b])b=i; } fr[n]=fr[a]+fr[b]; kul[a]=kul[b]=1; kul[n]=0; ust[a]=ust[b]=n; n++; }
   for(int i=0;i<256;i++){ int L=0,j=i; while(j<510){ j=ust[j]; L++; } HL[i]=L; }
   u32 kod=0; for(int L=1;L<40;L++){ kod<<=1; for(int i=0;i<256;i++) if(HL[i]==L) HK[i]=kod++; } }
  else for(int i=0;i<256;i++){ HL[i]=8; HK[i]=i; }
}
static void dugumler(void){ typedef struct{int d;u32 k;}DK; static DK dk[600]; ndug=0;
  for(int i=0;i<256;i++) for(int d=0;d<HL[i];d++){ u32 k=HK[i]>>(HL[i]-d); int j; for(j=0;j<ndug;j++) if(dk[j].d==d&&dk[j].k==k)break; if(j==ndug){ dk[ndug].d=d; dk[ndug++].k=k; } YOL[i][d]=HK[i]>>(HL[i]-1-d)&1; NOD[i][d]=j; } }
static void kararlar(void){ int t=0; for(int i=0;i<N;i++)t+=HL[B[i]]; TT=t; BIT=realloc(BIT,t); DR=realloc(DR,t); NO=realloc(NO,2*t); C0=realloc(C0,4*t); BY=realloc(BY,4*t); ILK=realloc(ILK,4*(N+1)); t=0;
  for(int i=0;i<N;i++){ int b=B[i]; ILK[i]=t; u32 c0=1; for(int d=0;d<HL[b];d++){ BIT[t]=YOL[b][d]; DR[t]=d; NO[t]=NOD[b][d]; C0[t]=c0; BY[t]=i; c0=c0*2+YOL[b][d]; t++; } } ILK[N]=t; }
int kur(const u8*b,int n,int kod,int agac){ for(int i=0;i<4096;i++){ double p=(i+0.5)/4096; ST[i]=log(p/(1-p)); } for(int i=0;i<=8192;i++) SQ[i]=1/(1+exp(-(i-4096)/341.333)); for(int i=0;i<=4096;i++)LG[i]=-log2(i?i/4096.0:0.3/4096);
  B=realloc(B,n+16); memcpy(B,b,n); N=n; KOD=kod; for(int k=0;k<NF;k++){ F[k]=realloc(F[k],4*(size_t)(N+16)); memset(F[k],0,4*(size_t)(N+16)); } if(kod)ozellik_kod(); else ozellik_metin(); agac_kur(agac,0); dugumler(); kararlar(); return TT; }
void agac_ver(const int*boy,const u32*kod){ for(int i=0;i<256;i++){ HL[i]=boy[i]; HK[i]=kod[i]; } dugumler(); kararlar(); }
int agac_al(int*boy,u32*kod){ for(int i=0;i<256;i++){ boy[i]=HL[i]; kod[i]=HK[i]; } return ndug; }
void yeniden(void){ if(KOD)ozellik_kod(); else ozellik_metin(); }
int karar_sayisi(void){ return TT; }
void ozellik_al(int k,u32*c){ for(int i=0;i<N;i++)c[i]=F[k][i]; }
void ozellik_koy(int k,const u32*c){ for(int i=0;i<N;i++)F[k][i]=c[i]; }
void karar_al(u8*bit,u8*dr,u16*no,i32*by){ if(bit)memcpy(bit,BIT,TT); if(dr)memcpy(dr,DR,TT); if(no)memcpy(no,NO,TT*2); if(by)memcpy(by,BY,TT*4); }
static u8 NEX[512]; static float P0[256]; static int hazir,p0var; void p0_ver(const float*p){ if(p){memcpy(P0,p,1024);p0var=1;} else p0var=0; }
void durum_kur(const int*g,int enust){ // g: karşı sayacın yeni değeri
  for(int s=0;s<256;s++)for(int b=0;b<2;b++){ int n0=s>>4,n1=s&15; int*a=b?&n1:&n0,*k=b?&n0:&n1; if(*a<enust)++*a; *k=g[*k]; NEX[s+b*256]=n0<<4|n1; } hazir=1; }
void durum_ver(const u8*nex){ memcpy(NEX,nex,512); hazir=1; }
// Bir bağlamın akışı: out = stretch(p)*256 (int16), vur = grup daha önce görüldü mü
typedef struct { u32 ck; u8 s[4]; } Yuva; static u8*EKS; void eks_ver(u8*e){ EKS=e; }
static Yuva *TB; static u32 *HH,*HG; static int HN;
void akis(const int*fl,int nf,float smlim,float dlt,i16*out,u8*vur,int adim){ if(!hazir){ int g[16]; for(int k=0;k<16;k++){ int y=(k+3)>>1; g[k]=k>2?(y<k?y:k-1):k; } durum_kur(g,15); }
  int LOG=16; while((1<<LOG)<TT*(adim==1?2:1))LOG++; if(!TB)TB=aligned_alloc(64,sizeof(Yuva)<<22); memset(TB,0,sizeof(Yuva)<<LOG); static float P[256*64],K[256*64]; for(int ss_=0;ss_<256*64;ss_++){ int s=ss_&255; P[ss_]=p0var?P0[s]:(dlt+(s&15))/(2*dlt+(s&15)+(s>>4)); K[ss_]=1.5f; }
  if(HN<N){ HN=N; HH=realloc(HH,4*(N+16)); HG=realloc(HG,4*(N+16)); } for(int i=0;i<N;i++){ HH[i]=0x9E3779B1u; HG[i]=77; }
  for(int q=0;q<nf;q++){ const u32*f=F[fl[q]]; for(int i=0;i<N;i++){ u32 h=(HH[i]+f[i]+1)*0x2F0B4C47u; HH[i]=h^h>>15; u32 g=(HG[i]^f[i])*0x9E3779B1u+13; HG[i]=g^g>>16; } }
  int t=0; u32 msk=(1u<<LOG)-1;
  for(int i=0;i<N;i++){ u32 h=HH[i],h2=HG[i]; int L=ILK[i+1]; Yuva*y=0; int nd=1,vr=0; if(i+6<N){ u32 x=(HH[i+6]^0x3D4D51CBu); x^=x>>15; x*=0x9E3779B1u; x^=x>>13; __builtin_prefetch(TB+(x>>(32-LOG))); }
    for(;t<L;t++){ if(DR[t]%adim==0){ u32 x=(h^C0[t]*0x3D4D51CBu); x^=x>>15; x*=0x9E3779B1u; x^=x>>13; u32 ck=(h2+C0[t]*0x85EBCA6Bu)|1; u32 id=x>>(32-LOG); while(TB[id].ck&&TB[id].ck!=ck)id=(id+1)&msk; y=TB+id; vr=y->ck!=0; y->ck=ck; nd=1; }
      int s0=y->s[nd]; int s=EKS?s0|EKS[t]<<8:s0; float p=P[s]; int q=p*4096; out[t]=(i16)lrintf(ST[q>4095?4095:q]*256); vur[t]=vr; int b=BIT[t]; P[s]+=(b-p)/K[s]; if(K[s]<smlim)K[s]+=1; y->s[nd]=NEX[b*256+s0]; nd=nd*2+b; if(adim==1)nd=1; } } }
// eşleşme akışı: beklenen harf özelliği a, uzunluğu b
void akis_eslesme(int a,int b,float smlim,i16*out,u8*vur){ float P[64],K[64]; for(int s=0;s<64;s++){ P[s]=0.75; K[s]=1.5f; } int t=0;
  for(int i=0;i<N;i++){ int L=ILK[i+1]; int e=F[a][i],l=F[b][i]; int es=e<256&&l>0; for(int d=0;t<L;t++,d++){ if(es&&d<HL[e]&&NOD[e][d]==NO[t]){ int eb=YOL[e][d]; int q=P[l]*4096; float v=ST[q>4095?4095:q]; out[t]=(i16)lrintf((eb?v:-v)*256); vur[t]=1; int ok=eb==BIT[t]; P[l]+=(ok-P[l])/K[l]; if(K[l]<smlim)K[l]+=1; if(!ok)es=0; } else { out[t]=0; vur[t]=0; } } } }
// Karıştırıcı. X: TT x 32 int16. sel[k]: TT u16. Dönüş: bit cinsinden toplam. apm: 0/1. dolu[t]: seçici olarak kullanılacaksa sel içinde verilir.
typedef float v16 __attribute__((vector_size(64)));
static double REF[1<<14], CUR[1<<14]; static int refv=0; static double PAY=0; void ref_ver(int var,double pay){ if(var)memcpy(REF,CUR,sizeof REF); refv=var; PAY=pay*8; }
double karistir(const i16*X,int n,int nsel,const u16**sel,float lr,float w0,float esik,int apm,float apmr,const u16*as0,const u16*as1,float*bayt,double sinir,float lrson,float lrT){
  int nv=n>16?2:1; static v16*W[6]; static float*A0,*A1; for(int k=0;k<nsel;k++){ if(!W[k])W[k]=aligned_alloc(64,64*2*65536); int m=0; for(int t=0;t<TT;t++)if(sel[k][t]>m)m=sel[k][t]; for(int j=0;j<(m+1)*2;j++) W[k][j]=_mm512_set1_ps(w0/nsel); }
  if(apm){ if(!A0){ A0=malloc(4*33*65536); A1=malloc(4*33*65536); } int m=0; for(int t=0;t<TT;t++)if(as0[t]>m)m=as0[t]; for(int a=0;a<=m;a++)for(int j=0;j<33;j++)A0[a*33+j]=1/(1+exp(-(j-16)*0.5)); m=0; for(int t=0;t<TT;t++)if(as1[t]>m)m=as1[t]; for(int a=0;a<=m;a++)for(int j=0;j<33;j++)A1[a*33+j]=1/(1+exp(-(j-16)*0.5)); }
  double top=0; __mmask16 mk=n>=16?0xffff:(1<<n)-1; if(bayt)memset(bayt,0,4*N); sinir*=8; v16 olc=_mm512_set1_ps(1/256.0f); float lr0=lr;
  for(int t=0;t<TT;t++){ const i16*x=X+t*32; v16 a=_mm512_mul_ps(_mm512_cvtepi32_ps(_mm512_maskz_cvtepi16_epi32(n>16?0xffff:mk,_mm256_loadu_si256((void*)x))),olc),b; if(nv>1) b=_mm512_mul_ps(_mm512_cvtepi32_ps(_mm512_maskz_cvtepi16_epi32((1<<(n-16))-1,_mm256_loadu_si256((void*)(x+16)))),olc);
    v16*w[6]; v16 s=_mm512_setzero_ps(),s2=s; for(int k=0;k<nsel;k++){ w[k]=W[k]+sel[k][t]*2; s+=w[k][0]; if(nv>1)s2+=w[k][1]; }
    float d=_mm512_reduce_add_ps(s*a); if(nv>1)d+=_mm512_reduce_add_ps(s2*b); float xx=d; if(xx>11.99f)xx=11.99f; if(xx<-11.99f)xx=-11.99f; float p=SQ[(int)(xx*341.333f+4096)]; int bit=BIT[t]; float pf=p; float*e0=0,*e1=0; float wt=0;
    if(apm){ float q=xx*2+16; if(q<0)q=0; if(q>31.99f)q=31.99f; int lo=q; wt=q-lo; e0=A0+as0[t]*33+lo; e1=A1+as1[t]*33+lo; pf=(p*2+(e0[0]*(1-wt)+e0[1]*wt)+(e1[0]*(1-wt)+e1[1]*wt))*0.25f; }
    float pb=bit?pf:1-pf; float z=pb>0.9f?-1.442695f*__builtin_logf(pb):LG[(int)(pb*4096)]; top+=z; if(bayt)bayt[BY[t]]+=z; 
    float er=bit-p; float er2=bit-pf; if(er2<0)er2=-er2; if(er2>=esik){ v16 g=_mm512_set1_ps(er*lr); v16 da=a*g; for(int k=0;k<nsel;k++) w[k][0]+=da; if(nv>1){ v16 db=b*g; for(int k=0;k<nsel;k++) w[k][1]+=db; }
      if(apm){ float r=apmr; e0[0]+=(bit-e0[0])*r*(1-wt)*1.5f; e0[1]+=(bit-e0[1])*r*wt*1.5f; e1[0]+=(bit-e1[0])*r*(1-wt)*1.5f; e1[1]+=(bit-e1[1])*r*wt*1.5f; } }
    if(!(t&4095)){ int q=t>>12; CUR[q]=top; if(top>sinir)return 1e18; if(refv&&t>TT/6&&top>REF[q]+PAY)return 1e18; if(lrT>0) lr=lrson+(lr0-lrson)*exp(-t/lrT); }
  } return top/8; }
