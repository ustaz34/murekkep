# Denemeler: kaynağın değişik kopyalarını ölçer.  python3 dal.py 'ad=eski→yeni' …
import sys, subprocess, os, shutil
K='yeni/istanbul.kalem'; s=open(K,encoding='utf-8').read()
kareler='kule,suleymaniye,uskudar,meydan,donus,kemer,b,d,sarayburnu'
def ölç(t,ad):
    d='is/dal_'+ad; os.makedirs(d,exist_ok=True); open(d+'/istanbul.kalem','w',encoding='utf-8').write(t); shutil.copy('yeni/hezarfen.kalem',d)
    o=subprocess.run(['node','kare2.mjs',d,d+'/','--yeni',kareler],capture_output=True,text=True)
    l=[x.split() for x in o.stdout.split('\n') if x]
    print(f'{ad:14}', ' '.join(x[1] for x in l if x[0] in kareler.split(',')), ' ', ' '.join(l[-1]) if o.returncode==0 else o.stderr[:300]); shutil.rmtree(d)
if __name__=='__main__':
    ölç(s,'taban')
    for a in sys.argv[1:]:
        ad,k=a.split('=',1); t=s
        for p in k.split('§§'):
            e,y=p.split('→'); assert e in t,e; t=t.replace(e,y)
        ölç(t,ad)
