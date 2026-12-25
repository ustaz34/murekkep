# Görevlilerin durumu; bitenlerin son raporunu raporlar/<ad>.json olarak yazar.
# durum.py          tablo
# durum.py bekle    yeni bir rapor çıkınca biter (bilinenler: raporlar/.bilinen)
import glob,json,os,sys,time
B='/root/.claude/projects/-home-user/608f0ca9-dbb6-505f-926f-fc337e3dc9e5/subagents/workflows/'
S='/tmp/claude-0/s/919849602988/scratchpad/raporlar/'
KESİK={'wf_4b80681b-c0e','wf_3d1efa26-f6e','wf_8fcc2714-07a'}          # durdurulan işler
def tara(ayrıntı=True):
    r=[]
    for m in sorted(glob.glob(B+'*/agent-*.meta.json')):
        iş=m.split('/')[-2]; f=m.replace('.meta.json','.jsonl')
        if not os.path.exists(f): continue
        ad=json.load(open(m)).get('description','?').replace(':','-').replace(' ','_'); rapor=None; son=''
        for s in open(f,encoding='utf-8',errors='replace'):
            if '"tool_use"' not in s: continue
            try: j=json.loads(s)
            except: continue
            c=(j.get('message') or {}).get('content')
            if isinstance(c,list):
                for x in c:
                    if x.get('type')=='tool_use':
                        if x.get('name')=='StructuredOutput': rapor=x['input']
                        son=x.get('name','')+' '+str(x['input'].get('description') or x['input'].get('file_path') or '')[:90]
        r.append((ad,iş,os.path.basename(f)[6:16],rapor,time.time()-os.path.getmtime(f),son))
    return r
if len(sys.argv)>1:
    K=S+'.bilinen'; bil=set(open(K).read().split()) if os.path.exists(K) else set()
    while True:
        yeni=[x for x in tara() if x[3] and x[2] not in bil]
        if yeni:
            for x in yeni: json.dump(x[3],open(S+x[0]+'.json','w'),ensure_ascii=False,indent=1); print('bitti:',x[0])
            open(K,'w').write(' '.join(bil|{x[2] for x in yeni})); break
        time.sleep(20)
else:
    for ad,iş,k,rapor,yaş,son in tara():
        if rapor: json.dump(rapor,open(S+ad+'.json','w'),ensure_ascii=False,indent=1)
        elif iş in KESİK or yaş>1800 or iş=='wf_fcb5d501-a71': continue
        print(f'{ad:18}', 'BİTTİ  ' if rapor else 'sürüyor', f'{int(yaş):6} sn |', '' if rapor else son)
