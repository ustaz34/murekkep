import sys, numpy as np, json
FS=22050
def oku32(y): return np.fromfile(y,dtype='<i4').astype(float)
def ltas(x, NF=4096):
    w=np.hanning(NF); P=np.zeros(NF//2+1); n=0
    for i in range(0,len(x)-NF,NF//2): P+=np.abs(np.fft.rfft(x[i:i+NF]*w))**2; n+=1
    return np.fft.rfftfreq(NF,1/FS), P/n
def yumusak(fr,P,f):
    c=np.concatenate([[0],np.cumsum(P)]); lo=np.searchsorted(fr,f*2**(-1/6)); hi=np.maximum(np.searchsorted(fr,f*2**(1/6)),lo+1)
    return 10*np.log10((c[hi]-c[lo])/(hi-lo)+1e-20)
d=json.load(open('/tmp/claude-0/s/919849602988/scratchpad/saz/egri.json')); hz=np.array(d['hz'],float); m=hz>=200
if __name__=='__main__':
    for y,ad in zip(sys.argv[1::2],sys.argv[2::2]):
        x=oku32(y); fr,P=ltas(x); D=yumusak(fr,P,hz[m]); T=np.array(d[ad+'_ltas'])[m]; ham=(D-T).mean(); D+= (T-D).mean()
        S=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; f=np.fft.rfftfreq(len(x),1/FS); b=f<8000
        n=11025; seg=x[:len(x)//n*n].reshape(-1,n); g=20*np.log10(np.sqrt((seg**2).mean(1))+1e-9)
        print(f'{y:28} {ad:6} rms fark {np.sqrt(((T-D)**2).mean()):.2f} dB; ağırlık merkezi {(f*S)[b].sum()/S[b].sum():.0f} Hz; güç {20*np.log10(np.sqrt((x**2).mean())/32768):.1f} dB; perdeden perdeye sapma {g.std():.1f} dB')
        print('  fark  ',' '.join('%d:%.0f'%(h,v) for h,v in zip(hz[m],D-T)))
