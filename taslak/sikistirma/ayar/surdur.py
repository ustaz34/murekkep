# surdur.py onceki_log derlem kip saniye tohum yeni_log [ceza]: onceki aramanin en iyisinden devam eder
import sys,subprocess
from deney import son
a=sys.argv; u,h,hz,ag=son(a[1]); e=open(a[6],'wb')
subprocess.run(['./ara',a[2],a[3],a[4],a[5],hz,ag,u,h,a[7] if len(a)>7 else '2'],stdout=e,stderr=e)
