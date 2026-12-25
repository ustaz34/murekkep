# Aday harf: en uzun bağlamda en son görülen harf. İsabet oranı?
import sys
b=open(sys.argv[1],'rb').read()
for orders in ([6],[5],[4],[3],[5,3],[6,4,3],[6,5,4,3,2],[6,5,4,3,2,1],[8,6,5,4,3,2,1]):
    T=[{} for _ in orders]; hit=0; var=0
    for i in range(len(b)):
        s=None
        for k,o in enumerate(orders):
            if i>=o:
                s=T[k].get(b[i-o:i])
                if s is not None: break
        if s is not None:
            var+=1; hit+= s==b[i]
        for k,o in enumerate(orders):
            if i>=o: T[k][b[i-o:i]]=b[i]
    n=len(b); d=(1+0.0)*var+8*(n-hit)
    print(orders,'aday var %.3f isabet %.3f (varken %.3f)  karar/harf %.2f'%(var/n,hit/n,hit/var,d/n))
