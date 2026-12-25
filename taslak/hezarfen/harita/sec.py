from uydur2 import *
karesel=[1.6*(k+1)**2 for k in range(12)]
g,alf,X,Y=dene('seçilen',34,16,29,13,300,700,7000,5600,karesel,kare(5),float(sys.argv[1]),7,float(sys.argv[2]))
open(sys.argv[3],'w').write('\n'.join(g.metin(alf))+'\n')
print(X,Y)
