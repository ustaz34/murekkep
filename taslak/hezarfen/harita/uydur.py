import sys; sys.dont_write_bytecode=True
import numpy as np, math, time
from olc import *
N=10
class Izgara:
    def __init__(s,XL,YL,suK,karaH,alfabe=None,alfa=1.0,beta=1/225,dis=0.12):
        s.XL,s.YL=np.array(XL,float),np.array(YL,float); s.nx,s.ny=len(XL),len(YL)
        s.Kd=np.array([-32.0]+list(suK)+[1.0]*len(karaH)); s.Hd=np.array([0.0]*(1+len(suK))+list(karaH)); s.ns=len(s.Kd)
        s.nsu=1+len(suK); s.alfa,s.beta=alfa,beta
        u=(np.arange(N)+.5)/N; U,V=np.meshgrid(u,u); s.U,s.V=U.ravel(),V.ravel()
        up=s.U>=s.V
        # üçgen ağırlıkları: a(00) b(10) c(11) d(01)
        s.wa=np.where(up,1-s.U,1-s.V); s.wb=np.where(up,s.U-s.V,0); s.wd=np.where(up,0,s.V-s.U); s.wc=np.where(up,s.V,s.U)
        s.T={}
        for j in range(s.ny-1):
            for i in range(s.nx-1):
                x=s.XL[i]+s.U*(s.XL[i+1]-s.XL[i]); y=s.YL[j]+s.V*(s.YL[j+1]-s.YL[j])
                r,c=ix(x,y); w=su[r,c]; z=Z[r,c]
                cx,cy=(s.XL[i]+s.XL[i+1])/2,(s.YL[j]+s.YL[j+1])/2
                A=(s.XL[i+1]-s.XL[i])*(s.YL[j+1]-s.YL[j])/9e4
                ic=bolge[0]<cx<bolge[1] and bolge[2]<cy<bolge[3]
                yk=-4200<cx<6000 and -4500<cy<3500
                s.T[j,i]=(w,z,A*(1 if ic else .35 if yk else dis/ max(1,(max(abs(cx-900),abs(cy+400))/6000)**2)))
        # başlangıç
        s.F=np.zeros((s.ny,s.nx),int)
        r,c=ix(*np.meshgrid(s.XL,s.YL)); w=su[r,c]; z=Z[r,c]
        kara=np.abs(z[...,None]-s.Hd[s.nsu:]).argmin(-1)+s.nsu
        from scipy import ndimage as nd
        s.F=np.where(w,0,kara)
        yan=nd.binary_dilation(~w,np.ones((3,3)))
        s.F=np.where(w&yan,min(2,s.nsu-1),s.F)
    def hata(s,j,i,F=None):
        F=s.F if F is None else F
        w,z,A=s.T[j,i]
        a,b,c,d=F[j,i],F[j,i+1],F[j+1,i+1],F[j+1,i]
        K=s.Kd[a]*s.wa+s.Kd[b]*s.wb+s.Kd[c]*s.wc+s.Kd[d]*s.wd
        H=s.Hd[a]*s.wa+s.Hd[b]*s.wb+s.Hd[c]*s.wc+s.Hd[d]*s.wd
        su_=K<=0; k=~su_&~w
        return A*(s.alfa*np.mean(su_!=w)+s.beta*np.sum((H-z)[k]**2)/len(w))
    def çevre(s,j,i): return [(a,b) for a in (j-1,j) for b in (i-1,i) if 0<=a<s.ny-1 and 0<=b<s.nx-1]
    def bit(s):
        n=s.ns; C=np.full((n,n),0.05); G=np.bincount(s.F.ravel(),minlength=n)+.5
        for r in s.F[::-1]:
            for a,b in zip(r,r[1:]): C[a,b]+=1
        P=(C+3*(G/G.sum()))/(C.sum(1,keepdims=True)+3); return -np.log2(P)
    def uydur(s,lam,tur=8):
        rng=np.random.default_rng(1)
        for t in range(tur):
            B=s.bit(); deg=0
            for q in rng.permutation(s.nx*s.ny):
                j,i=divmod(q,s.nx); eski=s.F[j,i]; hc=s.çevre(j,i); en=None
                for v in range(s.ns):
                    if v>=s.nsu and eski>=s.nsu and abs(v-eski)>2: continue
                    s.F[j,i]=v
                    e=sum(s.hata(a,b) for a,b in hc)
                    if i>0: e+=lam*B[s.F[j,i-1],v]
                    if i<s.nx-1: e+=lam*B[v,s.F[j,i+1]]
                    if en is None or e<en[0]-1e-12: en=(e,v)
                s.F[j,i]=en[1]; deg+=en[1]!=eski
            if deg==0: break
        return s
    def ölç(s): return ölç(s.XL,s.YL,s.Kd[s.F],s.Hd[s.F])
    def metin(s,alf): return [''.join(alf[v] for v in r) for r in s.F[::-1]]
    def fiyat(s,alf):
        return pay.pay('Harita = [\n'+',\n'.join('    "'+l+'"' for l in s.metin(alf))+']\n')
def eksen(iç0,iç1,adım,sol,sağ): return sorted(set(list(range(iç0,iç1+1,adım))+sol+sağ))
ALF=" .,'`:;~-_^!i1l|/)rtjvcxsunzoea2wk5S6hbdpqm8"
if __name__=='__main__':
    t0=time.time()
    XL=eksen(-2600,4400,300,[-15500,-9500,-6000,-4200,-3300],[5000,5700,6600,8000,10500,15500])
    YL=eksen(-2800,2000,300,[-15500,-9500,-6500,-5000,-4000,-3300],[2400,3000,3800,5000,7000,10000,15500])
    for lam in (0,.004,.01):
        g=Izgara(XL,YL,[-1/4,-2/3,-3/2,-4],[6,14,22,30,38,46,54,62,70,85,110,140,180,240]).uydur(lam,5)
        print(g.nx,g.ny,'lam',lam,'kıyı %.1f m yük %.1f m'%g.ölç(),'fiyat',g.fiyat(ALF),'%.0f s'%(time.time()-t0),flush=True)
    print('\n'.join(g.metin(ALF)))
