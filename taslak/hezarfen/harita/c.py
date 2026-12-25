from uydur2 import *
karesel=[1.6*(k+1)**2 for k in range(12)]
s=sys.argv[1]
if s=='1':
    dene('karesel lam.006 a1.5',34,16,29,13,300,700,7000,5600,karesel,kare(5),.006,5,1.5)
    dene('karesel lam.010 a1.5',34,16,29,13,300,700,7000,5600,karesel,kare(5),.010,5,1.5)
else:
    dene('karesel lam.01 kıyı4',34,16,29,13,300,700,7000,5600,karesel,kare(4),.010,5,1.5)
    dene('karesel lam.015 a2',34,16,29,13,300,700,7000,5600,karesel,kare(5),.015,5,2)
