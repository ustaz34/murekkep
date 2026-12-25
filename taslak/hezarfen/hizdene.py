# hizdene.py: govde'de değişiklik dener, seçilen karelerin komut sayısını yazar. Değişiklikler: DENEMELER sözlüğü
import subprocess, shutil, os, sys
S='/tmp/claude-0/s/919849602988/scratchpad/hezarfen/'
ist=open(S+'yeni/istanbul.kalem',encoding='utf-8').read(); hez=open(S+'yeni/hezarfen.kalem',encoding='utf-8').read()
exec(open(S+'denemeler.py',encoding='utf-8').read())
seç=sys.argv[1] if len(sys.argv)>1 else 'agir,b,donus,d,a,kule,halic,suleymaniye'
for ad,değ in [('şimdiki',[])]+list(DENEMELER.items()):
    a,h=ist,hez
    for e,y in değ:
        if a.count(e)==1: a=a.replace(e,y)
        elif h.count(e)==1: h=h.replace(e,y)
        else: print('BULUNAMADI',ad,e[:50],a.count(e),h.count(e)); break
    os.makedirs(S+'gecici',exist_ok=True)
    open(S+'gecici/istanbul.kalem','w',encoding='utf-8').write(a); open(S+'gecici/hezarfen.kalem','w',encoding='utf-8').write(h)
    r=subprocess.run(['node',S+'kare2.mjs',S+'gecici',S+'gecici/','--yeni',seç],capture_output=True,text=True,cwd=S)
    l=[x.split() for x in r.stdout.split('\n') if x]
    print(f'{ad:24}',' '.join(f'{x[0]}={x[1]}' for x in l[1:-1]),l[-1][1],l[0][1] if r.returncode==0 else r.stderr[:300],flush=True)
