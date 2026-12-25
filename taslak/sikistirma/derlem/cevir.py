# JS -> Kalem benzeri metin (yalnızca derlem benzetimi için; derlenmesi gerekmez)
import re, sys
def cevir(s):
    cikti=[]
    for satir in s.split('\n'):
        m=re.match(r'^( *)',satir); g=len(m.group(1)); t=satir.strip()
        # yorumu ayır
        yorum=''
        k=t.find('//')
        if k>=0 and (k==0 or t[k-1]!=':'):
            yorum='# '+t[k+2:].strip(); t=t[:k].rstrip()
        t=re.sub(r'^export ','',t)
        if t.startswith('import '): continue
        t=re.sub(r'\bMath\.imul\(([^,()]+), ([^,()]+)\)',r'\1 * \2',t)
        t=re.sub(r'\bMath\.imul\(([^,()]+), ([^,()]+)\)',r'\1 * \2',t)
        t=re.sub(r'\bMath\.(floor|round|trunc)\(',r'(',t)
        t=re.sub(r'\bMath\.(min)\(',r'küçüğü(',t); t=re.sub(r'\bMath\.(max)\(',r'büyüğü(',t); t=re.sub(r'\bMath\.abs\(',r'mutlak(',t)
        t=re.sub(r'\b(mf|kesir)\(([^,()]+), ([^,()]+)\)',r'\2 *. \3',t)
        t=re.sub(r'\b(mf|kesir)\(([^,()]+), ([^,()]+)\)',r'\2 *. \3',t)
        t=re.sub(r'\bbol\(([^,()]+), ([^,()]+)\)',r'\1 / \2',t)
        t=re.sub(r'\bK\((\d+\.\d+)\)',r'\1',t)
        t=t.replace('===','==').replace('!==','!=').replace('!=='[:2]+'=','!=')
        t=re.sub(r' \| 0\b','',t)
        t=t.replace('&&','ve').replace('||','veya')
        t=re.sub(r'!(?=[\w(])','değil ',t)
        t=re.sub(r'\bthis\.','',t)
        t=re.sub(r'new (Int32|Uint8|Float32|Float64|Int16)Array\(',r'yer(',t)
        t=re.sub(r'\b(const|let|var) ','',t)
        t=re.sub(r'\bfor \((\w+) = ([^;]+); \1 < ([^;]+); \1\+\+\)',r'döngü \1 = \2 .. \3:',t)
        t=re.sub(r'\bfor \((\w+) = ([^;]+); \1 <= ([^;]+); \1\+\+\)',r'döngü \1 = \2 .. \3 + 1:',t)
        t=re.sub(r'\bfor \((\w+) = ([^;]+); \1 < ([^;]+); \1 \+= ([^)]+)\)',r'döngü \1 = \2 .. \3 adım \4:',t)
        t=re.sub(r'\bfor \((\w+) = ([^;]+); \1 >= ([^;]+); \1--\)',r'döngü \1 = \2 .. \3 - 1 adım -1:',t)
        t=re.sub(r'\bfor \((\w+) of ([^)]+)\)',r'döngü \1 = \2:',t)
        t=re.sub(r'\bfor \(','döngü (',t)
        # if (...) -> eğer ...:
        def ayrac(t,ac):
            d=0
            for i in range(ac,len(t)):
                if t[i]=='(':d+=1
                if t[i]==')':
                    d-=1
                    if d==0: return i
            return -1
        for a,b in (('if (','eğer '),('while (','döngü ')):
            while True:
                k=t.find(a)
                if k<0 or (k>0 and (t[k-1].isalnum())): break
                ac=k+len(a)-1; s2=ayrac(t,ac)
                if s2<0: t=t[:k]+b+t[ac+1:]; break
                t=t[:k]+b+t[ac+1:s2]+':'+t[s2+1:]
        t=re.sub(r'\belse eğer','yoksa eğer',t); t=re.sub(r'\} else \{','yoksa',t); t=re.sub(r'\belse\b','yoksa:',t); t=t.replace('} yoksa','yoksa')
        t=re.sub(r'\breturn\b','dön',t); t=re.sub(r'\bbreak\b','çık',t); t=re.sub(r'\bcontinue\b','geç',t)
        t=re.sub(r'\bfunction (\w+)\(',r'iş \1(',t)
        t=re.sub(r'^(\w+) = \(([^)]*)\) => ',r'iş \1(\2): dön ',t)
        t=re.sub(r'^(#?\w+)\(([^)]*)\) \{$',r'iş \1(\2)',t)
        t=re.sub(r'(\w)\+\+',r'\1 += 1',t); t=re.sub(r'(\w)--',r'\1 -= 1',t)
        t=re.sub(r":? ?\{$",'',t); 
        if t in ('}','};','});','})',''): 
            if not yorum:
                if satir.strip()=='' : cikti.append('')
                continue
            t=''
        t=re.sub(r': \{ ',': ',t); t=re.sub(r' \};?$','',t); t=re.sub(r';$','',t)
        t=re.sub(r'\{ ',': ',t)
        t=t.replace("'",'"') if '"' not in t else t
        r=' '*(g*2)+t
        if yorum: r=(r+(' '*max(1,29-len(r)) if t else '')+yorum) if t else ' '*(g*2)+yorum
        cikti.append(r.rstrip())
    s='\n'.join(cikti)
    s=re.sub(r'\n{3,}','\n\n',s)
    return s
if __name__=='__main__':
    for ad in sys.argv[1:]:
        s=open(ad,encoding='utf-8').read()
        o=cevir(s)
        import os
        isim=os.path.basename(ad).rsplit('.',1)[0]
        open('kalemce_'+isim+'.txt','w',encoding='utf-8').write('#: '+isim+'\n'+o+'\n')
        print(isim,len(s),len(o))
