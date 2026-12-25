import json, numpy as np, sys
FS=22050
for c in sys.argv[1:]:
    j=json.load(open(f'p_{c}.json')); x=np.fromfile(f'p_{c}.i32','<i4').astype(float).reshape(-1,j['n'])
    print('çalgı',c)
    for k,s in zip(j['k'],x):
        f0=146.8324*2**((k+6/256)/53); N=2**17
        def tepe(f,a,b):
            y=s[a:b]*np.hanning(b-a); F=np.abs(np.fft.rfft(y,N)); i0=int(f*.97*N/FS); i1=int(f*1.03*N/FS)+1; i=i0+np.argmax(F[i0:i1])
            l=np.log(F[i-1:i+2]+1e-9); d=.5*(l[0]-l[2])/(l[0]-2*l[1]+l[2]); return (i+d)*FS/N, F[i]/(b-a)*4
        r=[]
        for h in (1,2,3,5,8):
            if f0*h>9000: continue
            f,a1=tepe(f0*h,2205,2205+11025); _,a2=tepe(f0*h,2205+22050,2205+22050+11025)
            t60=60/(20*np.log10(a1/a2)) if a1>a2 else 99
            r.append(f'{h}: {1200*np.log2(f/f0/h):+.2f}c {20*np.log10(a1):.0f}dB T60 {t60:.1f}')
        print(f'{k:4} koma {f0:7.2f} Hz ',' | '.join(r))
