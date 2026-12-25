# agaclar.py dosya çıktı.png yaş [tohum…]: aynı programı birkaç tohumla, verilen yaşta dizer
import sys,subprocess,os
dos,cik,yas=sys.argv[1],sys.argv[2],sys.argv[3]
toh=sys.argv[4:] or ['1','2','3','4','5','6']
s=open(dos,encoding='utf8').read()
res=[]
for t in toh:
    q=s.replace('ekilen = Tohum\nYaş = 0\n',f'ekilen = {t}\nYaş = {yas}\n')
    assert q!=s
    open('tmp/agac_t.kalem','w',encoding='utf8').write(q)
    r=subprocess.run(['node','prog.mjs','tmp/agac_t.kalem',f'bekle 3; çek tmp/ag{t}.png 1; bekle 10'],capture_output=True,text=True)
    print(t,r.stdout.strip().split('\n')[-1],r.stderr.strip()[-200:])
    res.append(f'tmp/ag{t}.png')
subprocess.run(['python3','levha.py',cik,'6','1']+res)
