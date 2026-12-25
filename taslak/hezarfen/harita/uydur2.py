import sys; sys.dont_write_bytecode=True
import numpy as np, time
from uydur import *
def eksen2(n, orta_, çek, adım, büyü, x0):
    """n düğüm; adım çekirdekte sabit, dışarıda |t| ile büyür"""
    xs=[x0]
    for i in range(n-1): xs.append(xs[-1]+max(adım,(abs(i-orta_)*büyü-çek)))
    return xs
def dene(ad, nx, ox, ny, oy, adım, büyü, çx, çy, kara, suK, lam, tur=5, alfa=1.0, beta=1/225, kx=900, ky=-400):
    X=eksen2(nx,ox,çx,adım,büyü,0); Y=eksen2(ny,oy,çy,adım,büyü,0)
    # çekirdeğin ortasını (kx,ky)'ye getir
    ix_=[X[i] for i in range(nx) if i in(ox,)][0]; iy_=Y[oy]
    X=[x-ix_-adım//2+kx for x in X]; Y=[y-iy_-adım//2+ky for y in Y]
    X=[x//50*50 for x in X]; Y=[y//50*50 for y in Y]
    g=Izgara(X,Y,suK,kara,alfa=alfa,beta=beta).uydur(lam,tur)
    alf=' '+''.join(chr(48-k) for k in range(len(suK),0,-1))[::-1]+''.join(chr(48+k) for k in range(len(kara)))
    f=g.fiyat(alf)
    print(f'{ad:22} {nx}x{ny}={nx*ny:5} x {X[0]}..{X[-1]} y {Y[0]}..{Y[-1]} kıyı %.1f yük %.1f fiyat %d'%(*g.ölç(),f),flush=True)
    return g,alf,X,Y
def kare(n): return [-(k*k)/8 for k in range(1,n+1)]
if __name__=='__main__':
    t0=time.time()
    dogru=[8*(k+1) for k in range(24)]
    karesel=[1.6*(k+1)**2 for k in range(12)]
    sec=sys.argv[1]
    if sec=='a':
        dene('doğru 300 lam.01',34,16,29,13,300,700,7000,5600,dogru,kare(5),.01)
        dene('karesel 300 lam.01',34,16,29,13,300,700,7000,5600,karesel,kare(5),.01)
    if sec=='b':
        dene('karesel 350 lam.01',31,15,27,13,350,700,6300,5600,karesel,kare(5),.01)
        g,alf,X,Y=dene('karesel 300 lam.03',34,16,29,13,300,700,7000,5600,karesel,kare(5),.03)
        print('\n'.join(g.metin(alf)))
