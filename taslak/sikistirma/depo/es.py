# es.py: C ayarini JS'e yazar, boylari karsilastirir
import sys,re,subprocess; sys.path.insert(0,'/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar'); import os; os.chdir('/tmp/claude-0/s/919849602988/scratchpad/sikistirma/ayar')
from deney import son
u,h,hz,ag=son(sys.argv[1]); y=open('../depo/js/sikistir.js').read()
js=lambda b:b.decode('cp1254').replace('\\','\\\\').replace('\n','\\n').replace("'","\\'")
y=re.sub(r"export const YAZIDA = '.*';",lambda m:"export const YAZIDA = '%s';"%js(u),y); y=re.sub(r"export const TÜRLER = '.*';",lambda m:"export const TÜRLER = '        %s';"%js(h),y)
y=re.sub(r"HIZ = \d+, AĞIRLIK = 0x[0-9A-Fa-f]+",'HIZ = %s, AĞIRLIK = 0x%X'%(hz.decode(),int(ag)),y)
open('../depo/js/sikistir.js','w').write(y)
print(subprocess.run(['./ara','yazi.bin','0','0','1',hz,ag,u,h],capture_output=True).stdout.split(b'\t')[0],u.decode('cp1254'))
