import sys; sys.dont_write_bytecode=True
import numpy as np, uret, pay
S=uret.S; X0,Y0=uret.X0,uret.Y0
su=np.load('su.npy'); Z=np.load('Z.npy')
A8=" .,'`:;~"; A36="-_^!i1l|/)rtjvcxsunzoea2wk5S6hbdpqm8"
def ix(x,y): return np.clip(np.rint((np.asarray(y)-Y0)/S).astype(int),0,su.shape[0]-1),np.clip(np.rint((np.asarray(x)-X0)/S).astype(int),0,su.shape[1]-1)
def coz_kiyi(k): return -8.0 if k==0 else -k/(8-k)
def yeniden(XL,YL,K,H,x,y):
    """K: kıyı işlevi, H: yükseklik düğümleri (j,i); x,y ızgarası üstünde üçgen aradeğerleme"""
    i=np.clip(np.searchsorted(XL,x,'right')-1,0,len(XL)-2); j=np.clip(np.searchsorted(YL,y,'right')-1,0,len(YL)-2)
    XL=np.asarray(XL,float);YL=np.asarray(YL,float)
    u=(x-XL[i])/(XL[i+1]-XL[i]); v=(y-YL[j])/(YL[j+1]-YL[j])
    U,V=np.meshgrid(u,v); I,J=np.meshgrid(i,j)
    def f(F):
        a=F[J,I]; b=F[J,I+1]; d=F[J+1,I]; c=F[J+1,I+1]
        return np.where(U>=V, a+(b-a)*(U-V)+(c-a)*V, a+(d-a)*(V-U)+(c-a)*U)
    return f(K),f(H)
bolge=(-2600,4400,-2800,2000)   # oyunun geçtiği yer
xx=np.arange(bolge[0],bolge[1],20.0); yy=np.arange(bolge[2],bolge[3],20.0)
gsu=su[np.ix_(ix(0,yy)[0],ix(xx,0)[1])]; gz=Z[np.ix_(ix(0,yy)[0],ix(xx,0)[1])]
from scipy import ndimage as nd
kiyi_boyu=20*np.sum(gsu^nd.binary_dilation(gsu))
def ölç(XL,YL,K,H):
    k,h=yeniden(XL,YL,K,H,xx,yy); w=k<=0
    return np.sum(w!=gsu)*400/kiyi_boyu, np.sqrt(np.mean((h-gz)[~gsu&~w]**2))
def eski(XL,YL,kod=uret.kod,coz=uret.coz):
    s=uret.izgara(su,Z) if XL is uret.XL else None
    return s
if __name__=='__main__':
    print('kıyı boyu',kiyi_boyu)
    s=uret.izgara(su,Z)
    K=np.zeros((len(uret.YL),len(uret.XL)));H=K.copy()
    for r,l in enumerate(s):
        j=len(uret.YL)-1-r
        for i,c in enumerate(l):
            k=(A8+A36).index(c)
            if k>7: K[j,i]=1; H[j,i]=uret.coz(k-7)
            else: K[j,i]=coz_kiyi(k)
    print('eski: kıyı hatası %.1f m, yükseklik hatası %.1f m'%ölç(uret.XL,uret.YL,K,H), 'fiyat', pay.pay('Harita = [\n'+',\n'.join('    "'+l+'"' for l in s)+']\n'))
